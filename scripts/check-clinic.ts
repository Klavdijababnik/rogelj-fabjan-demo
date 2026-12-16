import {
  DOCTORS,
  OPEN_DATES,
  SLOT_TIMES,
  closure,
  findDoctor,
  seededTaken,
  startOfLjubljanaDay,
} from "../lib/clinic.ts";

const expected = [
  "2026-12-17",
  "2026-12-18",
  "2026-12-21",
  "2026-12-22",
  "2026-12-23",
  "2026-12-28",
  "2026-12-29",
  "2026-12-30",
  "2027-01-04",
  "2027-01-05",
  "2027-01-06",
  "2027-01-07",
  "2027-01-08",
  "2027-01-11",
  "2027-01-12",
  "2027-01-13",
  "2027-01-14",
  "2027-01-15",
];

function assert(condition: unknown, message: string) {
  if (!condition) {
    console.error(message);
    process.exit(1);
  }
}

assert(JSON.stringify(OPEN_DATES) === JSON.stringify(expected), `open dates: ${OPEN_DATES.join(",")}`);
assert(SLOT_TIMES.length === 16, "slot count");
assert(SLOT_TIMES[0] === "08:00" && SLOT_TIMES.at(-1) === "15:30", "slot bounds");
assert(closure("2026-12-24") === "holiday", "christmas eve");
assert(closure("2026-12-25") === "holiday", "christmas");
assert(closure("2026-12-26") === "holiday", "boxing");
assert(closure("2026-12-31") === "holiday", "new year eve");
assert(closure("2027-01-01") === "holiday", "new year");
assert(closure("2027-01-02") === "holiday", "2 jan");
assert(closure("2026-12-19") === "weekend", "saturday");
assert(closure("2026-12-20") === "weekend", "sunday");
assert(closure("2026-12-16") === "out_of_range", "before");
assert(closure("2027-01-16") === "out_of_range", "after");
assert(findDoctor("nika-jurisevic")?.name === "dr. Nika Juriševič", "id nika");
assert(findDoctor("dr. Nika Juriševič")?.id === "nika-jurisevic", "name nika");
assert(findDoctor("Juriševič")?.id === "nika-jurisevic", "last nika");
assert(findDoctor("andrej-zupan")?.name === "dr. Andrej Zupan", "id andrej");
assert(findDoctor("dr. Andrej Zupan")?.id === "andrej-zupan", "name andrej");
assert(findDoctor("Zupan")?.id === "andrej-zupan", "last andrej");
assert(findDoctor("neznan-zdravnik") === undefined, "unknown doctor");
assert(DOCTORS.length === 2, "two doctors");

for (const date of OPEN_DATES) {
  for (const doctor of DOCTORS) {
    const free = [...seededTaken(doctor.id, date).values()].filter((taken) => !taken).length;
    assert(free >= 4, `free slots ${doctor.id} ${date}`);
  }
}

assert(
  startOfLjubljanaDay(new Date("2026-12-16T14:20:00Z")) === "2026-12-15T23:00:00.000Z",
  "winter midnight",
);
assert(
  startOfLjubljanaDay(new Date("2026-07-15T12:00:00Z")) === "2026-07-14T22:00:00.000Z",
  "summer midnight",
);

console.log("clinic checks ok");
