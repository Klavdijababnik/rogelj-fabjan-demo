"use client";

import { useEffect, useMemo, useState } from "react";
import { DOCTORS, OPEN_DATES, addDays, shortLabel, weekdayName } from "@/lib/clinic";
import {
  buildWeek,
  clearStoredBookings,
  freeTimes,
  readBookings,
  saveBooking,
} from "@/lib/browser";
import type { BookingView } from "@/lib/types";

const SHORT_DAY: Record<string, string> = {
  ponedeljek: "pon",
  torek: "tor",
  sreda: "sre",
  četrtek: "čet",
  petek: "pet",
};

function freeLabel(count: number) {
  if (count === 0) return "ni prostih terminov";
  if (count === 1) return "1 prost termin";
  if (count === 2) return "2 prosta termina";
  if (count === 3 || count === 4) return `${count} prosti termini`;
  return `${count} prostih terminov`;
}

function slotLabel(status: string, time: string, name: string | null) {
  if (status === "booked") return `${time}, rezervirano, ${name ?? ""}`.trim();
  if (status === "taken") return `${time}, zasedeno`;
  if (status === "passed") return `${time}, minilo`;
  return `${time}, prosto`;
}

export function ClinicDemo() {
  const [ready, setReady] = useState(false);
  const [bookings, setBookings] = useState<BookingView[]>([]);
  const [start, setStart] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [doctorId, setDoctorId] = useState<string>(DOCTORS[0].id);
  const [date, setDate] = useState(OPEN_DATES[0] ?? "2026-12-17");
  const [time, setTime] = useState("08:00");
  const [patientName, setPatientName] = useState("");
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    setBookings(readBookings());
    setReady(true);
    const onStorage = (event: StorageEvent) => {
      if (event.key === "rogelj-fabjan-bookings") setBookings(readBookings());
    };
    window.addEventListener("storage", onStorage);
    const id = window.setInterval(() => setTick((value) => value + 1), 30000);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.clearInterval(id);
    };
  }, []);

  const data = useMemo(() => (ready ? buildWeek(start, bookings) : null), [ready, start, bookings, tick]);
  const times = useMemo(() => (ready ? freeTimes(doctorId, date, bookings) : []), [ready, doctorId, date, bookings, tick]);

  useEffect(() => {
    if (!ready) return;
    if (!times.includes(time)) setTime(times[0] ?? "");
  }, [ready, times, time]);

  const days = data?.days.filter((day) => day.closed_reason !== "out_of_range") ?? [];
  const active = selected ?? data?.focus_date ?? days[0]?.date;

  return (
    <>
      <section className="schedule wrap" id="urnik">
        <div className="section-head">
          <div>
            <h2>Urnik</h2>
            <p>
              Od 17. decembra 2026 do 15. januarja 2027. Termini trajajo 30 minut, od 08:00 do
              15:30. Sobote, nedelje in izbrani praznični dnevi so zaprti.
            </p>
          </div>
        </div>

        <div className="legend" aria-label="Legenda urnika">
          <span className="key free">Prosto</span>
          <span className="key taken">Zasedeno</span>
          <span className="key booked">Rezervirano</span>
          <span className="key passed">Minilo</span>
        </div>

        {data ? (
          <div className="toolbar">
            <div className="week-nav">
              <button
                type="button"
                disabled={!data.can_prev}
                onClick={() => {
                  setSelected(null);
                  setStart(addDays(data.week_start, -7));
                }}
              >
                Prejšnji teden
              </button>
              <p className="week-label">{data.week_label}</p>
              <button
                type="button"
                disabled={!data.can_next}
                onClick={() => {
                  setSelected(null);
                  setStart(addDays(data.week_start, 7));
                }}
              >
                Naslednji teden
              </button>
            </div>
          </div>
        ) : (
          <p className="loading">Nalagam urnik.</p>
        )}

        {data ? (
          <>
            <div className="day-switch" role="tablist" aria-label="Dan v tednu">
              {days.map((day) => (
                <button
                  key={day.date}
                  type="button"
                  role="tab"
                  aria-selected={day.date === active}
                  className={day.date === active ? "on" : ""}
                  onClick={() => setSelected(day.date)}
                >
                  <span>{SHORT_DAY[day.weekday] ?? day.weekday}</span>
                  <strong>{day.short_label}</strong>
                </button>
              ))}
            </div>
            <div className="week-grid">
              {days.map((day) => {
                const free = day.doctors.reduce(
                  (sum, doctor) => sum + doctor.slots.filter((slot) => slot.status === "free").length,
                  0,
                );
                return (
                  <article
                    key={day.date}
                    className={`day${day.date === active ? " active" : ""}${day.is_today ? " today" : ""}`}
                  >
                    <header>
                      <p className="weekday">{day.weekday}</p>
                      <p className="day-num">{day.short_label}</p>
                      {day.is_today ? <p className="today-flag">danes</p> : null}
                      {day.open ? <p className="free-count">{freeLabel(free)}</p> : null}
                    </header>
                    {!day.open ? (
                      <p className="closed">
                        Zaprto
                        {day.closed_reason === "holiday" ? <span>praznik</span> : null}
                      </p>
                    ) : (
                      day.doctors.map((doctor) => (
                        <div key={doctor.id} className="doctor-day">
                          <h3>{doctor.name}</h3>
                          <div className="slots">
                            {doctor.slots.map((slot) => (
                              <span
                                key={slot.time}
                                className={`slot ${slot.status}`}
                                aria-label={slotLabel(slot.status, slot.time, slot.patient_name)}
                              >
                                <span className="slot-time">{slot.time}</span>
                                {slot.status === "taken" ? <span className="slot-meta">zasedeno</span> : null}
                                {slot.status === "passed" ? <span className="slot-meta">minilo</span> : null}
                                {slot.status === "booked" ? (
                                  <span className="slot-meta">{slot.patient_name}</span>
                                ) : null}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))
                    )}
                  </article>
                );
              })}
            </div>
            <p className="refresh-note">Časi so v pasu Europe/Ljubljana. Zasedeni termini so vnaprej določeni.</p>
          </>
        ) : null}
      </section>

      <section className="bookings wrap" id="rezervacije">
        <div className="section-head">
          <div>
            <h2>Rezervacija</h2>
            <p>Ime se shrani samo v tem brskalniku. Telefonske številke ne zbiramo.</p>
          </div>
        </div>
        <form
          className="card book-form"
          onSubmit={(event) => {
            event.preventDefault();
            const result = saveBooking(bookings, { doctorId, date, time, patientName, reason });
            if (!result.ok) {
              setNotice(null);
              setFormError(result.message);
              return;
            }
            setBookings(result.bookings);
            setNotice(result.message);
            setFormError(null);
            setPatientName("");
            setReason("");
          }}
        >
          <div className="book-grid">
            <label>
              Zdravnik
              <select value={doctorId} onChange={(event) => setDoctorId(event.target.value)}>
                {DOCTORS.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    {doctor.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Dan
              <select value={date} onChange={(event) => setDate(event.target.value)}>
                {OPEN_DATES.map((value) => (
                  <option key={value} value={value}>
                    {weekdayName(value)}, {shortLabel(value)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Ura
              <select value={time} onChange={(event) => setTime(event.target.value)} disabled={times.length === 0}>
                {times.length === 0 ? <option value="">Ni prostih terminov</option> : null}
                {times.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Ime in priimek
              <input
                value={patientName}
                onChange={(event) => setPatientName(event.target.value)}
                autoComplete="name"
                required
                maxLength={80}
              />
            </label>
          </div>
          <label>
            Razlog, neobvezno
            <input value={reason} onChange={(event) => setReason(event.target.value)} maxLength={240} />
          </label>
          {formError ? (
            <p className="warn" role="alert">
              {formError}
            </p>
          ) : null}
          {notice ? (
            <p className="ok-note" role="status">
              {notice}
            </p>
          ) : null}
          <div className="form-actions">
            <button type="submit" disabled={!ready || times.length === 0}>
              Potrdi termin
            </button>
            <button
              type="button"
              className="quiet"
              onClick={() => {
                clearStoredBookings();
                setBookings([]);
                setNotice("Rezervacije v tem brskalniku so pobrisane.");
                setFormError(null);
              }}
            >
              Počisti rezervacije
            </button>
          </div>
        </form>

        <div className="card booking-panel" aria-live="polite">
          {data && data.recent_bookings.length > 0 ? (
            <ol>
              {data.recent_bookings.map((booking) => (
                <li key={booking.id}>
                  <strong>{booking.patient_name}</strong>
                  <span>{booking.doctor_name}</span>
                  <span>{booking.when_label}</span>
                  {booking.reason ? <em>{booking.reason}</em> : null}
                </li>
              ))}
            </ol>
          ) : (
            <p className="empty">Še ni rezervacij v tem brskalniku.</p>
          )}
        </div>
      </section>
    </>
  );
}
