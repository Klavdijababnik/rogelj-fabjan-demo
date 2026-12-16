import "server-only";
import { sql } from "@/lib/db";
import {
  DOCTORS,
  FIRST_WEEK,
  LAST_WEEK,
  TIMEZONE,
  addDays,
  closure,
  closureMessage,
  confirmationMessage,
  findDoctor,
  isPastSlot,
  isSlotTime,
  ljubljanaNowParts,
  seededTaken,
  shortLabel,
  SLOT_TIMES,
  startOfLjubljanaDay,
  suggestedWeekStart,
  weekdayName,
  weekLabel,
  whenLabel,
  clampWeek,
  RANGE_END,
  RANGE_START,
} from "@/lib/clinic";
import type { BookingView, DayView, SlotJson, WeekPayload } from "@/lib/types";

const MAX_BOOKINGS = 300;

type BookingRow = {
  id: string;
  doctor_id: string;
  slot_date: string;
  slot_time: string;
  patient_name: string;
  reason: string | null;
  created_at: string | Date;
};

function asIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toISOString();
}

function doctorName(id: string): string {
  return DOCTORS.find((doctor) => doctor.id === id)?.name ?? id;
}

function toBooking(row: BookingRow): BookingView {
  return {
    id: row.id,
    doctor_id: row.doctor_id,
    doctor_name: doctorName(row.doctor_id),
    date: row.slot_date,
    time: row.slot_time,
    patient_name: row.patient_name,
    reason: row.reason,
    when_label: whenLabel(row.slot_date, row.slot_time),
    created_at: asIso(row.created_at),
  };
}

export async function purgeOldBookings(): Promise<void> {
  await sql("delete from bookings where created_at < $1", [startOfLjubljanaDay()]);
}

export async function listBookings(limit = 20): Promise<BookingView[]> {
  await purgeOldBookings();
  const rows = await sql<BookingRow>(
    `select id, doctor_id, slot_date, slot_time, patient_name, reason, created_at
     from bookings
     order by created_at desc
     limit $1`,
    [limit],
  );
  return rows.map(toBooking);
}

export async function resetBookings(): Promise<number> {
  const rows = await sql<{ id: string }>("delete from bookings returning id");
  return rows.length;
}

export async function freeSlots(input: {
  date: string;
  doctorId?: string;
  from?: string | null;
}): Promise<{ slots: SlotJson[]; message: string | null }> {
  await purgeOldBookings();
  const doctors = input.doctorId
    ? DOCTORS.filter((doctor) => doctor.id === input.doctorId)
    : [...DOCTORS];
  const rows = await sql<{ doctor_id: string; slot_time: string }>(
    "select doctor_id, slot_time from bookings where slot_date = $1",
    [input.date],
  );
  const booked = new Set(rows.map((row) => `${row.doctor_id}|${row.slot_time}`));
  const slots: SlotJson[] = [];
  for (const doctor of doctors) {
    const taken = seededTaken(doctor.id, input.date);
    for (const time of SLOT_TIMES) {
      if (input.from && time < input.from) continue;
      if (taken.get(time)) continue;
      if (booked.has(`${doctor.id}|${time}`)) continue;
      if (isPastSlot(input.date, time)) continue;
      slots.push({
        doctor_id: doctor.id,
        doctor_name: doctor.name,
        date: input.date,
        time,
      });
    }
  }
  slots.sort(
    (left, right) =>
      left.time.localeCompare(right.time) || left.doctor_name.localeCompare(right.doctor_name, "sl"),
  );
  return {
    slots,
    message: slots.length === 0 ? "Ni prostih terminov." : null,
  };
}

export type BookResult =
  | { ok: true; status: 200; booking: BookingView; message: string }
  | { ok: false; status: number; error: string; message: string };

export async function createBooking(input: {
  doctorId: string;
  date: string;
  time: string;
  patientName: string;
  reason: string | null;
}): Promise<BookResult> {
  const doctor = findDoctor(input.doctorId);
  if (!doctor) {
    return {
      ok: false,
      status: 404,
      error: "unknown_doctor",
      message: "Tega zdravnika ni v urniku. Na voljo sta dr. Nika Juriševič in dr. Andrej Zupan.",
    };
  }
  const kind = closure(input.date);
  if (kind === "out_of_range") {
    return { ok: false, status: 400, error: "date_out_of_range", message: closureMessage(kind) };
  }
  if (kind !== "ok") {
    return { ok: false, status: 400, error: "date_closed", message: closureMessage(kind) };
  }
  if (!isSlotTime(input.time)) {
    return {
      ok: false,
      status: 400,
      error: "invalid_time",
      message: "Ta ura ni v ordinacijskem času. Termini so od 08:00 do 15:30, vsak traja 30 minut.",
    };
  }
  if (isPastSlot(input.date, input.time)) {
    return { ok: false, status: 400, error: "slot_past", message: "Ta termin je že minil." };
  }
  if (seededTaken(doctor.id, input.date).get(input.time)) {
    return { ok: false, status: 409, error: "slot_taken", message: "Ta termin je že zaseden." };
  }

  await purgeOldBookings();
  const countRows = await sql<{ n: string | number }>("select count(*) as n from bookings");
  if (Number(countRows[0]?.n ?? 0) >= MAX_BOOKINGS) {
    return {
      ok: false,
      status: 429,
      error: "demo_full",
      message: "Predstavitev je polna rezervacij. Ponastavite jo z zahtevo POST /api/reset.",
    };
  }

  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const inserted = await sql<{ id: string }>(
    `insert into bookings (id, doctor_id, slot_date, slot_time, patient_name, reason, created_at)
     values ($1, $2, $3, $4, $5, $6, $7)
     on conflict (doctor_id, slot_date, slot_time) do nothing
     returning id`,
    [id, doctor.id, input.date, input.time, input.patientName, input.reason, createdAt],
  );
  if (inserted.length === 0) {
    return { ok: false, status: 409, error: "slot_taken", message: "Ta termin je že zaseden." };
  }

  const booking: BookingView = {
    id,
    doctor_id: doctor.id,
    doctor_name: doctor.name,
    date: input.date,
    time: input.time,
    patient_name: input.patientName,
    reason: input.reason,
    when_label: whenLabel(input.date, input.time),
    created_at: createdAt,
  };
  return {
    ok: true,
    status: 200,
    booking,
    message: confirmationMessage(doctor.name, input.date, input.time, input.patientName, input.reason),
  };
}

export async function weekSchedule(start: string | null): Promise<WeekPayload> {
  await purgeOldBookings();
  const weekStart = start ? clampWeek(start) : suggestedWeekStart();
  const dates = [0, 1, 2, 3, 4].map((offset) => addDays(weekStart, offset));
  const visibleDates = dates.filter((date) => closure(date) !== "out_of_range");
  const labelStart = visibleDates[0] ?? dates[0]!;
  const labelEnd = visibleDates[visibleDates.length - 1] ?? dates[4]!;
  const rows = await sql<BookingRow>(
    `select id, doctor_id, slot_date, slot_time, patient_name, reason, created_at
     from bookings
     where slot_date >= $1 and slot_date <= $2`,
    [dates[0], dates[4]],
  );
  const booked = new Map(rows.map((row) => [`${row.doctor_id}|${row.slot_date}|${row.slot_time}`, row]));
  const now = ljubljanaNowParts();

  const days: DayView[] = dates.map((date) => {
    const kind = closure(date);
    const open = kind === "ok";
    return {
      date,
      weekday: weekdayName(date),
      short_label: shortLabel(date),
      open,
      closed_reason: open ? null : kind,
      is_today: date === now.date,
      doctors: open
        ? DOCTORS.map((doctor) => {
            const taken = seededTaken(doctor.id, date);
            return {
              id: doctor.id,
              name: doctor.name,
              slots: SLOT_TIMES.map((time) => {
                const booking = booked.get(`${doctor.id}|${date}|${time}`);
                let status: DayView["doctors"][number]["slots"][number]["status"] = "free";
                if (booking) status = "booked";
                else if (taken.get(time)) status = "taken";
                else if (isPastSlot(date, time)) status = "passed";
                return {
                  time,
                  status,
                  patient_name: booking?.patient_name ?? null,
                };
              }),
            };
          })
        : [],
    };
  });

  const openDays = days.filter((day) => day.open);
  const focus = openDays.find((day) => day.date >= now.date)?.date ?? openDays[0]?.date ?? days[0]!.date;

  return {
    timezone: TIMEZONE,
    range: { from: RANGE_START, to: RANGE_END },
    week_start: weekStart,
    week_end: dates[4]!,
    week_label: weekLabel(labelStart, labelEnd),
    focus_date: focus,
    can_prev: weekStart > FIRST_WEEK,
    can_next: weekStart < LAST_WEEK,
    today: now.date,
    days,
    recent_bookings: await listBookings(20),
  };
}
