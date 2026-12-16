# Dermatološka ambulanta Rogelj Fabjan

Demonstracijska spletna stran z izmišljenim urnikom in glasovno asistentko Majo. Na strani ni pravih pacientov. Podatki so izmišljeni in niso zdravstveni nasvet.

The page is in Slovenian. This file documents the JSON API so it can be wired as ElevenLabs webhook tools. There is no authentication. CORS is open. All times use the timezone Europe/Ljubljana.

## Run locally

```bash
npm install
npm run dev
```

The API base is the site origin. Locally that is `http://127.0.0.1:3000`. On the published app it is the public origin, with no extra path prefix.

Production build:

```bash
npm run build
npm start
```

## Schedule

Two fictional dermatologists:

| id | name | title |
| --- | --- | --- |
| `nika-jurisevic` | dr. Nika Juriševič | specialistka dermatovenerologije |
| `andrej-zupan` | dr. Andrej Zupan | specialist dermatovenerologije |

Both work Monday to Friday, 08:00 to 16:00. Each appointment is 30 minutes. Bookable start times are 08:00, 08:30, 09:00, 09:30, 10:00, 10:30, 11:00, 11:30, 12:00, 12:30, 13:00, 13:30, 14:00, 14:30, 15:00 and 15:30. The last slot ends at 16:00.

The schedule runs from 2026-12-17 through 2027-01-15. Weekends are closed. These dates are also closed: 2026-12-24, 2026-12-25, 2026-12-26, 2026-12-31, 2027-01-01, 2027-01-02.

Some slots are already taken. That occupancy is deterministic, so it is the same after a restart. Reservations made through `POST /api/book` are stored separately. They are deleted automatically at the start of the next day in Europe/Ljubljana. `POST /api/reset` deletes them immediately and leaves the prefilled slots in place.

`doctor` and `doctor_id` accept the id or the name, for example `nika-jurisevic`, `dr. Nika Juriševič`, or `Juriševič`.

## Voice widget

The page embeds this snippet exactly. The agent is Maja, public, with no authentication:

```html
<elevenlabs-convai agent-id="agent_0401m9zf5bwkfn7sm18644y37ds9"></elevenlabs-convai>
<script src="https://unpkg.com/@elevenlabs/convai-widget-embed" async type="text/javascript"></script>
```

The id lives in `lib/config.ts` as `ELEVENLABS_AGENT_ID`. If the ElevenLabs agent has a domain allowlist, add the published host there.

## Webhook tools

Use these three tools. Send no auth header. Dates are `YYYY-MM-DD`. Times are `HH:MM` in 24-hour form.

1. List doctors: `GET {origin}/api/doctors`
2. Free slots: `GET {origin}/api/slots?date=YYYY-MM-DD&doctor={id}&from=HH:MM`
3. Book: `POST {origin}/api/book` with a JSON body

`doctor` and `from` are optional on the slots call. The response lists only free slots.

The same reference, with live examples of the doctor list and a slots query, is on the page at `/api`.

## GET /api/doctors

Request:

```http
GET /api/doctors
```

Response `200`:

```json
{
  "timezone": "Europe/Ljubljana",
  "slot_minutes": 30,
  "hours": {
    "start": "08:00",
    "end": "16:00"
  },
  "hours_label": "ponedeljek do petek, od 08:00 do 16:00",
  "slot_times": [
    "08:00",
    "08:30",
    "09:00",
    "09:30",
    "10:00",
    "10:30",
    "11:00",
    "11:30",
    "12:00",
    "12:30",
    "13:00",
    "13:30",
    "14:00",
    "14:30",
    "15:00",
    "15:30"
  ],
  "range": {
    "from": "2026-12-17",
    "to": "2027-01-15"
  },
  "closed_dates": [
    "2026-12-24",
    "2026-12-25",
    "2026-12-26",
    "2026-12-31",
    "2027-01-01",
    "2027-01-02"
  ],
  "closed_label": "Sobote, nedelje, 24., 25. in 26. december 2026, 31. december 2026 ter 1. in 2. januar 2027.",
  "weekends": "closed",
  "open_dates": [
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
    "2027-01-15"
  ],
  "doctors": [
    {
      "id": "nika-jurisevic",
      "name": "dr. Nika Juriševič",
      "title": "specialistka dermatovenerologije",
      "focus": "Pregledi kože in madežev.",
      "working_days": ["mon", "tue", "wed", "thu", "fri"],
      "hours": { "start": "08:00", "end": "16:00" },
      "hours_label": "ponedeljek do petek, od 08:00 do 16:00"
    },
    {
      "id": "andrej-zupan",
      "name": "dr. Andrej Zupan",
      "title": "specialist dermatovenerologije",
      "focus": "Akne, luskavica in kontrolni pregledi.",
      "working_days": ["mon", "tue", "wed", "thu", "fri"],
      "hours": { "start": "08:00", "end": "16:00" },
      "hours_label": "ponedeljek do petek, od 08:00 do 16:00"
    }
  ]
}
```

## GET /api/slots

Query:

| param | required | format |
| --- | --- | --- |
| `date` | yes | `YYYY-MM-DD` |
| `doctor` | no | id or name |
| `from` | no | `HH:MM`, slots at or after this time |

Request:

```http
GET /api/slots?date=2026-12-17&doctor=nika-jurisevic&from=14:00
```

Response `200` when the day is open. Only free slots are included. On a fresh demo these are the afternoon slots for dr. Nika Juriševič on 17 December 2026:

```json
{
  "timezone": "Europe/Ljubljana",
  "date": "2026-12-17",
  "doctor_id": "nika-jurisevic",
  "from": "14:00",
  "open": true,
  "message": null,
  "slots": [
    {
      "doctor_id": "nika-jurisevic",
      "doctor_name": "dr. Nika Juriševič",
      "date": "2026-12-17",
      "time": "14:00"
    },
    {
      "doctor_id": "nika-jurisevic",
      "doctor_name": "dr. Nika Juriševič",
      "date": "2026-12-17",
      "time": "14:30"
    },
    {
      "doctor_id": "nika-jurisevic",
      "doctor_name": "dr. Nika Juriševič",
      "date": "2026-12-17",
      "time": "15:00"
    }
  ]
}
```

A closed day still returns `200` and an empty list. Christmas Day:

```json
{
  "timezone": "Europe/Ljubljana",
  "date": "2026-12-25",
  "doctor_id": null,
  "from": null,
  "open": false,
  "message": "Ta dan je praznik in ambulanta ne ordinira.",
  "slots": []
}
```

Unknown doctor returns `404`:

```json
{
  "ok": false,
  "error": "unknown_doctor",
  "message": "Tega zdravnika ni v urniku. Na voljo sta dr. Nika Juriševič in dr. Andrej Zupan.",
  "doctors": [
    { "id": "nika-jurisevic", "name": "dr. Nika Juriševič" },
    { "id": "andrej-zupan", "name": "dr. Andrej Zupan" }
  ]
}
```

## POST /api/book

`phone` may be sent and is ignored. It is not stored and is not returned.

Request:

```http
POST /api/book
Content-Type: application/json
```

```json
{
  "doctor_id": "nika-jurisevic",
  "date": "2026-12-21",
  "time": "08:00",
  "patient_name": "Eva Golob",
  "reason": "pregled madeža"
}
```

Response `200`:

```json
{
  "ok": true,
  "message": "Termin je potrjen: dr. Nika Juriševič, ponedeljek, 21. decembra 2026, ob 08:00. Ime: Eva Golob. Razlog: pregled madeža.",
  "booking": {
    "id": "fee3c882-6f90-4e50-a1f1-bee1802cd90f",
    "doctor_id": "nika-jurisevic",
    "doctor_name": "dr. Nika Juriševič",
    "date": "2026-12-21",
    "time": "08:00",
    "patient_name": "Eva Golob",
    "reason": "pregled madeža",
    "when_label": "ponedeljek, 21. decembra 2026, ob 08:00",
    "created_at": "2026-12-16T13:39:00.706Z"
  }
}
```

`id` and `created_at` change on every successful call. `reason` is `null` when it was omitted.

Booking the same slot again returns `409`:

```json
{
  "ok": false,
  "error": "slot_taken",
  "message": "Ta termin je že zaseden."
}
```

Other error codes: `invalid_json`, `invalid_body`, `invalid_date`, `invalid_time`, `invalid_name`, `invalid_reason`, `unknown_doctor`, `date_out_of_range`, `date_closed`, `slot_past`, `demo_full`, `rate_limited`, `storage`. Each body is `{ "ok": false, "error": "...", "message": "..." }` with a Slovenian `message`.

## POST /api/reset

```http
POST /api/reset
```

```json
{
  "ok": true,
  "removed": 1,
  "message": "Rezervacije v predstavitvi so izbrisane. Vnaprej zasedeni termini ostanejo."
}
```

## Other reads

`GET /api/bookings` returns the latest demo reservations for the current Ljubljana day. Names, doctor, date, time and reason are included. Phone numbers are not.

`GET /api/schedule?start=YYYY-MM-DD` returns the Monday to Friday grid used by the page, including taken, booked and passed slots.
