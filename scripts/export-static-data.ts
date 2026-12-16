import { mkdirSync, writeFileSync } from "node:fs";
import {
  DOCTORS,
  RANGE_END,
  RANGE_START,
  SLOT_TIMES,
  TIMEZONE,
  closure,
  doctorsDocument,
  eachDate,
  seededTaken,
} from "../lib/clinic.ts";

const days = eachDate(RANGE_START, RANGE_END).map((date) => {
  const kind = closure(date);
  const open = kind === "ok";
  const slots = open
    ? DOCTORS.flatMap((doctor) => {
        const taken = seededTaken(doctor.id, date);
        return SLOT_TIMES.map((time) => ({
          doctor_id: doctor.id,
          doctor_name: doctor.name,
          time,
          taken: taken.get(time) === true,
        }));
      })
    : [];
  return {
    date,
    open,
    closed_reason: open ? null : kind,
    slots,
  };
});

mkdirSync("public/data", { recursive: true });
writeFileSync("public/data/doctors.json", `${JSON.stringify(doctorsDocument(), null, 2)}\n`);
writeFileSync(
  "public/data/schedule.json",
  `${JSON.stringify(
    {
      timezone: TIMEZONE,
      note: "Deterministic seeded occupancy for the demo. Bookings made in the browser stay in localStorage and are not included.",
      range: { from: RANGE_START, to: RANGE_END },
      days,
    },
    null,
    2,
  )}\n`,
);
