export type SlotStatus = "free" | "taken" | "booked" | "passed";

export type SlotView = {
  time: string;
  status: SlotStatus;
  patient_name: string | null;
};

export type DayDoctorView = {
  id: string;
  name: string;
  slots: SlotView[];
};

export type DayView = {
  date: string;
  weekday: string;
  short_label: string;
  open: boolean;
  closed_reason: "holiday" | "weekend" | "out_of_range" | null;
  is_today: boolean;
  doctors: DayDoctorView[];
};

export type BookingView = {
  id: string;
  doctor_id: string;
  doctor_name: string;
  date: string;
  time: string;
  patient_name: string;
  reason: string | null;
  when_label: string;
  created_at: string;
};

export type WeekPayload = {
  timezone: "Europe/Ljubljana";
  range: { from: string; to: string };
  week_start: string;
  week_end: string;
  week_label: string;
  focus_date: string;
  can_prev: boolean;
  can_next: boolean;
  today: string;
  days: DayView[];
  recent_bookings: BookingView[];
};

export type SlotJson = {
  doctor_id: string;
  doctor_name: string;
  date: string;
  time: string;
};
