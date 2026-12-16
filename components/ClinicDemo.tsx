"use client";

import { useCallback, useEffect, useState } from "react";
import { addDays } from "@/lib/clinic";
import type { WeekPayload } from "@/lib/types";

function clock(now = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Ljubljana",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const bag: Record<string, string> = {};
  for (const part of formatter.formatToParts(now)) {
    if (part.type !== "literal") bag[part.type] = part.value;
  }
  const hour = bag.hour === "24" ? "00" : bag.hour;
  return `${hour}:${bag.minute}`;
}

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

export function ClinicDemo({ initial }: { initial: WeekPayload | null }) {
  const [data, setData] = useState<WeekPayload | null>(initial);
  const [start, setStart] = useState<string | null>(initial?.week_start ?? null);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [pending, setPending] = useState(false);
  const [refreshed, setRefreshed] = useState("");

  const load = useCallback(async (week: string | null, quiet: boolean) => {
    if (!quiet) setPending(true);
    try {
      const query = week ? `?start=${encodeURIComponent(week)}` : "";
      const response = await fetch(`/api/schedule${query}`, { cache: "no-store" });
      if (!response.ok) throw new Error("schedule");
      const payload = (await response.json()) as WeekPayload;
      setData(payload);
      setError(false);
      setRefreshed(clock());
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    const first = data !== null;
    void (async () => {
      if (!alive) return;
      await load(start, first);
    })();
    const id = window.setInterval(() => {
      if (alive) void load(start, true);
    }, 5000);
    const onVisible = () => {
      if (document.visibilityState === "visible" && alive) void load(start, true);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load, start]);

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
                disabled={!data.can_prev || pending}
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
                disabled={!data.can_next || pending}
                onClick={() => {
                  setSelected(null);
                  setStart(addDays(data.week_start, 7));
                }}
              >
                Naslednji teden
              </button>
            </div>
            <button type="button" className="quiet" onClick={() => void load(start, false)}>
              Osvežite
            </button>
          </div>
        ) : null}

        {error ? (
          <p className="warn" role="alert">
            Urnika ni bilo mogoče naložiti. Poskusite znova.
          </p>
        ) : null}

        {!data && !error ? <p className="loading">Nalagam urnik.</p> : null}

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
                        {day.closed_reason === "out_of_range" ? "Zunaj obdobja urnika." : "Zaprto"}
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
            <p className="refresh-note">
              Urnik se osveži sam, vsakih nekaj sekund.
              {refreshed ? ` Osveženo ob ${refreshed}.` : ""} Časi so v pasu Europe/Ljubljana.
            </p>
          </>
        ) : null}
        <noscript>
          <p>Za osveževanje urnika potrebujete JavaScript. Podatki so na voljo tudi prek API.</p>
        </noscript>
      </section>

      <section className="bookings wrap" id="rezervacije">
        <div className="section-head">
          <div>
            <h2>Zadnje rezervacije</h2>
            <p>Izpišejo se samo imena, vnesena v tej predstavitvi.</p>
          </div>
        </div>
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
            <p className="empty">Še ni novih rezervacij. Ko Maja potrdi termin, se bo izpisal tukaj.</p>
          )}
        </div>
      </section>
    </>
  );
}
