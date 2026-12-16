create table if not exists bookings (
  id text primary key,
  doctor_id text not null,
  slot_date text not null,
  slot_time text not null,
  patient_name text not null,
  reason text,
  created_at timestamptz not null default now(),
  unique (doctor_id, slot_date, slot_time)
);
