export const TIMEZONE = "Europe/Ljubljana" as const;
export const RANGE_START = "2026-12-17";
export const RANGE_END = "2027-01-15";
export const SLOT_MINUTES = 30;
export const DAY_START = "08:00";
export const DAY_END = "16:00";

export const HOLIDAYS = [
  "2026-12-24",
  "2026-12-25",
  "2026-12-26",
  "2026-12-31",
  "2027-01-01",
  "2027-01-02",
] as const;

const HOLIDAY_SET = new Set<string>(HOLIDAYS);

export const DOCTORS = [
  {
    id: "nika-jurisevic",
    name: "dr. Nika Juriševič",
    title: "specialistka dermatovenerologije",
    focus: "Pregledi kože in madežev.",
  },
  {
    id: "andrej-zupan",
    name: "dr. Andrej Zupan",
    title: "specialist dermatovenerologije",
    focus: "Akne, luskavica in kontrolni pregledi.",
  },
] as const;

export type Doctor = (typeof DOCTORS)[number];

const WEEKDAYS = [
  "nedelja",
  "ponedeljek",
  "torek",
  "sreda",
  "četrtek",
  "petek",
  "sobota",
] as const;

const MONTHS_GEN = [
  "januarja",
  "februarja",
  "marca",
  "aprila",
  "maja",
  "junija",
  "julija",
  "avgusta",
  "septembra",
  "oktobra",
  "novembra",
  "decembra",
] as const;

export type Closure = "ok" | "out_of_range" | "weekend" | "holiday";

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

export function utcWeekday(iso: string): number {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function eachDate(from: string, to: string): string[] {
  const dates: string[] = [];
  for (let cursor = from; cursor <= to; cursor = addDays(cursor, 1)) dates.push(cursor);
  return dates;
}

export function normalizeTime(value: string): string | null {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return `${String(hour).padStart(2, "0")}:${match[2]}`;
}

function minutes(time: string): number {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
}

export const SLOT_TIMES: string[] = (() => {
  const times: string[] = [];
  for (let cursor = minutes(DAY_START); cursor + SLOT_MINUTES <= minutes(DAY_END); cursor += SLOT_MINUTES) {
    const hour = Math.floor(cursor / 60);
    const minute = cursor % 60;
    times.push(`${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`);
  }
  return times;
})();

const SLOT_SET = new Set(SLOT_TIMES);

export function isSlotTime(time: string): boolean {
  return SLOT_SET.has(time);
}

export function closure(iso: string): Closure {
  if (!isIsoDate(iso) || iso < RANGE_START || iso > RANGE_END) return "out_of_range";
  if (HOLIDAY_SET.has(iso)) return "holiday";
  const weekday = utcWeekday(iso);
  if (weekday === 0 || weekday === 6) return "weekend";
  return "ok";
}

export function closureMessage(kind: Exclude<Closure, "ok">): string {
  if (kind === "holiday") return "Ta dan je praznik in ambulanta ne ordinira.";
  if (kind === "weekend") return "Ob sobotah in nedeljah ambulanta ne ordinira.";
  return "Ta datum je zunaj urnika. Urnik teče od 17. decembra 2026 do 15. januarja 2027.";
}

export const OPEN_DATES = eachDate(RANGE_START, RANGE_END).filter((date) => closure(date) === "ok");

export function ljubljanaNowParts(now = new Date()): { date: string; time: string } {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const bag: Record<string, string> = {};
  for (const part of formatter.formatToParts(now)) {
    if (part.type !== "literal") bag[part.type] = part.value;
  }
  const hour = bag.hour === "24" ? "00" : bag.hour;
  return {
    date: `${bag.year}-${bag.month}-${bag.day}`,
    time: `${hour}:${bag.minute}`,
  };
}

export function startOfLjubljanaDay(now = new Date()): string {
  const { date } = ljubljanaNowParts(now);
  const [year, month, day] = date.split("-").map(Number);
  let utc = Date.UTC(year, month - 1, day, 0, 0, 0);
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const parts = ljubljanaNowParts(new Date(utc));
    const [partYear, partMonth, partDay] = parts.date.split("-").map(Number);
    const [partHour, partMinute] = parts.time.split(":").map(Number);
    const asUtc = Date.UTC(partYear, partMonth - 1, partDay, partHour, partMinute, 0);
    const desired = Date.UTC(year, month - 1, day, 0, 0, 0);
    const next = utc + (desired - asUtc);
    if (next === utc) break;
    utc = next;
  }
  return new Date(utc).toISOString();
}

export function isPastSlot(date: string, time: string, now = new Date()): boolean {
  const current = ljubljanaNowParts(now);
  if (date < current.date) return true;
  if (date > current.date) return false;
  return time <= current.time;
}

function hash(value: string): number {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
}

export function seededTaken(doctorId: string, date: string): Map<string, boolean> {
  const flags = SLOT_TIMES.map((time) => ({
    time,
    taken: hash(`${doctorId}|${date}|${time}`) % 100 < 40,
  }));
  let free = flags.filter((slot) => !slot.taken).length;
  if (free < 4) {
    const ordered = flags
      .filter((slot) => slot.taken)
      .sort((left, right) => hash(`${doctorId}|${left.time}`) - hash(`${doctorId}|${right.time}`));
    for (const slot of ordered) {
      if (free >= 4) break;
      slot.taken = false;
      free += 1;
    }
  }
  return new Map(flags.map((slot) => [slot.time, slot.taken]));
}

export function normalizeKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/\./g, "")
    .replace(/\s+/g, " ");
}

export function findDoctor(input: string): Doctor | undefined {
  const key = normalizeKey(input).replace(/^dr\s+/, "");
  const direct = DOCTORS.find((doctor) => {
    const name = normalizeKey(doctor.name).replace(/^dr\s+/, "");
    return key === doctor.id || key === name;
  });
  if (direct) return direct;
  const byLastName = DOCTORS.filter((doctor) => normalizeKey(doctor.name).split(" ").pop() === key);
  return byLastName.length === 1 ? byLastName[0] : undefined;
}

export function weekdayName(iso: string): string {
  return WEEKDAYS[utcWeekday(iso)];
}

export function shortLabel(iso: string): string {
  return `${Number(iso.slice(8, 10))}. ${iso.slice(5, 7)}.`;
}

export function whenLabel(date: string, time: string): string {
  const day = Number(date.slice(8, 10));
  const month = MONTHS_GEN[Number(date.slice(5, 7)) - 1];
  return `${weekdayName(date)}, ${day}. ${month} ${date.slice(0, 4)}, ob ${time}`;
}

export function confirmationMessage(
  doctorName: string,
  date: string,
  time: string,
  patientName: string,
  reason: string | null,
): string {
  const base = `Termin je potrjen: ${doctorName}, ${whenLabel(date, time)}. Ime: ${patientName}.`;
  return reason ? `${base} Razlog: ${reason}.` : base;
}

export function mondayOnOrBefore(iso: string): string {
  const weekday = utcWeekday(iso);
  const delta = weekday === 0 ? -6 : 1 - weekday;
  return addDays(iso, delta);
}

export const FIRST_WEEK = mondayOnOrBefore(RANGE_START);
export const LAST_WEEK = mondayOnOrBefore(RANGE_END);

export function clampWeek(iso: string): string {
  const monday = mondayOnOrBefore(iso);
  if (monday < FIRST_WEEK) return FIRST_WEEK;
  if (monday > LAST_WEEK) return LAST_WEEK;
  return monday;
}

export function suggestedWeekStart(now = new Date()): string {
  const today = ljubljanaNowParts(now).date;
  if (today < RANGE_START) return FIRST_WEEK;
  if (today > RANGE_END) return LAST_WEEK;
  return clampWeek(today);
}

export function weekLabel(monday: string, friday: string): string {
  if (monday.slice(0, 7) === friday.slice(0, 7)) {
    const from = Number(monday.slice(8, 10));
    const to = Number(friday.slice(8, 10));
    const month = MONTHS_GEN[Number(monday.slice(5, 7)) - 1];
    return `${from}. do ${to}. ${month} ${monday.slice(0, 4)}`;
  }
  const long = (iso: string) => {
    const day = Number(iso.slice(8, 10));
    const month = MONTHS_GEN[Number(iso.slice(5, 7)) - 1];
    return `${day}. ${month} ${iso.slice(0, 4)}`;
  };
  return `${long(monday)} do ${long(friday)}`;
}

export function doctorsDocument() {
  return {
    timezone: TIMEZONE,
    slot_minutes: SLOT_MINUTES,
    hours: { start: DAY_START, end: DAY_END },
    hours_label: "ponedeljek do petek, od 08:00 do 16:00",
    slot_times: SLOT_TIMES,
    range: { from: RANGE_START, to: RANGE_END },
    closed_dates: [...HOLIDAYS],
    closed_label:
      "Sobote, nedelje, 24., 25. in 26. december 2026, 31. december 2026 ter 1. in 2. januar 2027.",
    weekends: "closed",
    open_dates: OPEN_DATES,
    doctors: DOCTORS.map((doctor) => ({
      id: doctor.id,
      name: doctor.name,
      title: doctor.title,
      focus: doctor.focus,
      working_days: ["mon", "tue", "wed", "thu", "fri"],
      hours: { start: DAY_START, end: DAY_END },
      hours_label: "ponedeljek do petek, od 08:00 do 16:00",
    })),
  };
}

export function seededFreeSlots(date: string, doctorId?: string, from?: string | null) {
  const doctors = doctorId ? DOCTORS.filter((doctor) => doctor.id === doctorId) : [...DOCTORS];
  const slots: { doctor_id: string; doctor_name: string; date: string; time: string }[] = [];
  for (const doctor of doctors) {
    const taken = seededTaken(doctor.id, date);
    for (const time of SLOT_TIMES) {
      if (from && time < from) continue;
      if (taken.get(time)) continue;
      slots.push({
        doctor_id: doctor.id,
        doctor_name: doctor.name,
        date,
        time,
      });
    }
  }
  slots.sort(
    (left, right) => left.time.localeCompare(right.time) || left.doctor_name.localeCompare(right.doctor_name, "sl"),
  );
  return slots;
}

export function cleanPatientName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.replace(/[\u0000-\u001F\u007F]/g, "").replace(/\s+/g, " ").trim();
  if (!/^[\p{L}\p{M}][\p{L}\p{M} .'-]{1,79}$/u.test(name)) return null;
  if (/[<>]/.test(name)) return null;
  return name;
}

export function cleanReason(value: unknown): string | null | "invalid" {
  if (value == null || value === "") return null;
  if (typeof value !== "string") return "invalid";
  const reason = value.replace(/[\u0000-\u001F\u007F]/g, "").trim();
  if (!reason) return null;
  if (reason.length > 240 || /[<>]/.test(reason)) return "invalid";
  return reason;
}
