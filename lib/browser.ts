import {
  DOCTORS,
  FIRST_WEEK,
  LAST_WEEK,
  RANGE_END,
  RANGE_START,
  SLOT_TIMES,
  TIMEZONE,
  addDays,
  clampWeek,
  cleanPatientName,
  cleanReason,
  closure,
  closureMessage,
  confirmationMessage,
  findDoctor,
  isPastSlot,
  isSlotTime,
  ljubljanaNowParts,
  seededTaken,
  shortLabel,
  suggestedWeekStart,
  weekdayName,
  weekLabel,
  whenLabel,
} from "@/lib/clinic";
import type { BookingView, DayView, WeekPayload } from "@/lib/types";

export const BOOKING_KEY = "rogelj-fabjan-bookings";

function isBooking(value: unknown): value is BookingView {
  if (!value || typeof value !== "object") return false;
  const row = value as BookingView;
  return (
    typeof row.id === "string" &&
    typeof row.doctor_id === "string" &&
    typeof row.date === "string" &&
    typeof row.time === "string" &&
    typeof row.patient_name === "string"
  );
}

export function readBookings(): BookingView[] {
  try {
    const raw = localStorage.getItem(BOOKING_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isBooking);
  } catch {
    return [];
  }
}

export function writeBookings(bookings: BookingView[]): void {
  localStorage.setItem(BOOKING_KEY, JSON.stringify(bookings));
}

export function clearStoredBookings(): void {
  localStorage.removeItem(BOOKING_KEY);
}

export function freeTimes(doctorId: string, date: string, bookings: BookingView[], now = new Date()): string[] {
  if (closure(date) !== "ok") return [];
  const taken = seededTaken(doctorId, date);
  const booked = new Set(
    bookings.filter((booking) => booking.doctor_id === doctorId && booking.date === date).map((booking) => booking.time),
  );
  return SLOT_TIMES.filter((time) => !taken.get(time) && !booked.has(time) && !isPastSlot(date, time, now));
}

export function buildWeek(start: string | null, bookings: BookingView[], now = new Date()): WeekPayload {
  const weekStart = start ? clampWeek(start) : suggestedWeekStart(now);
  const dates = [0, 1, 2, 3, 4].map((offset) => addDays(weekStart, offset));
  const visibleDates = dates.filter((date) => closure(date) !== "out_of_range");
  const labelStart = visibleDates[0] ?? dates[0]!;
  const labelEnd = visibleDates[visibleDates.length - 1] ?? dates[4]!;
  const booked = new Map(bookings.map((row) => [`${row.doctor_id}|${row.date}|${row.time}`, row]));
  const today = ljubljanaNowParts(now);

  const days: DayView[] = dates.map((date) => {
    const kind = closure(date);
    const open = kind === "ok";
    return {
      date,
      weekday: weekdayName(date),
      short_label: shortLabel(date),
      open,
      closed_reason: open ? null : kind,
      is_today: date === today.date,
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
                else if (isPastSlot(date, time, now)) status = "passed";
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
  const focus = openDays.find((day) => day.date >= today.date)?.date ?? openDays[0]?.date ?? days[0]!.date;
  const recent = [...bookings].sort((left, right) => right.created_at.localeCompare(left.created_at)).slice(0, 20);

  return {
    timezone: TIMEZONE,
    range: { from: RANGE_START, to: RANGE_END },
    week_start: weekStart,
    week_end: dates[4]!,
    week_label: weekLabel(labelStart, labelEnd),
    focus_date: focus,
    can_prev: weekStart > FIRST_WEEK,
    can_next: weekStart < LAST_WEEK,
    today: today.date,
    days,
    recent_bookings: recent,
  };
}

export type SaveResult =
  | { ok: true; bookings: BookingView[]; message: string }
  | { ok: false; message: string };

export function saveBooking(
  existing: BookingView[],
  input: { doctorId: string; date: string; time: string; patientName: string; reason: string },
  now = new Date(),
): SaveResult {
  const doctor = findDoctor(input.doctorId);
  if (!doctor) {
    return { ok: false, message: "Tega zdravnika ni v urniku. Na voljo sta dr. Nika Juriševič in dr. Andrej Zupan." };
  }
  const kind = closure(input.date);
  if (kind !== "ok") return { ok: false, message: closureMessage(kind) };
  const time = input.time.trim();
  if (!isSlotTime(time)) {
    return { ok: false, message: "Ta ura ni v ordinacijskem času. Termini so od 08:00 do 15:30, vsak traja 30 minut." };
  }
  if (isPastSlot(input.date, time, now)) return { ok: false, message: "Ta termin je že minil." };
  if (seededTaken(doctor.id, input.date).get(time)) return { ok: false, message: "Ta termin je že zaseden." };
  if (existing.some((booking) => booking.doctor_id === doctor.id && booking.date === input.date && booking.time === time)) {
    return { ok: false, message: "Ta termin je že zaseden." };
  }
  const patientName = cleanPatientName(input.patientName);
  if (!patientName) return { ok: false, message: "Vpišite ime in priimek." };
  const reason = cleanReason(input.reason);
  if (reason === "invalid") return { ok: false, message: "Razlog je predolg." };
  const booking: BookingView = {
    id: crypto.randomUUID(),
    doctor_id: doctor.id,
    doctor_name: doctor.name,
    date: input.date,
    time,
    patient_name: patientName,
    reason,
    when_label: whenLabel(input.date, time),
    created_at: now.toISOString(),
  };
  const bookings = [booking, ...existing].slice(0, 300);
  writeBookings(bookings);
  return {
    ok: true,
    bookings,
    message: confirmationMessage(doctor.name, input.date, time, patientName, reason),
  };
}
