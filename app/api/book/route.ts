import { cleanPatientName, cleanReason, findDoctor, isIsoDate, normalizeTime } from "@/lib/clinic";
import { json, options, storageError } from "@/lib/http";
import { allowRequest, clientKey } from "@/lib/rate";
import { createBooking } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS() {
  return options();
}

export function GET() {
  return json(
    {
      ok: false,
      error: "method_not_allowed",
      message: "Ta naslov sprejme samo POST s telesom JSON.",
    },
    405,
  );
}

export async function POST(request: Request) {
  if (!allowRequest(`book:${clientKey(request)}`, 30, 60_000)) {
    return json(
      {
        ok: false,
        error: "rate_limited",
        message: "Preveč zahtev v kratkem času. Poskusite čez trenutek.",
      },
      429,
    );
  }

  const length = Number(request.headers.get("content-length") || 0);
  if (length > 8000) {
    return json(
      { ok: false, error: "body_too_large", message: "Telo zahteve je predolgo." },
      413,
    );
  }

  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 8000) {
      return json(
        { ok: false, error: "body_too_large", message: "Telo zahteve je predolgo." },
        413,
      );
    }
    const parsed = text ? JSON.parse(text) : {};
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return json(
        { ok: false, error: "invalid_body", message: "Telo zahteve mora biti JSON objekt." },
        400,
      );
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return json(
      { ok: false, error: "invalid_json", message: "Telo zahteve ni veljaven JSON." },
      400,
    );
  }

  const doctorRaw = typeof body.doctor_id === "string" ? body.doctor_id.trim() : "";
  const dateRaw = typeof body.date === "string" ? body.date.trim() : "";
  const timeRaw = typeof body.time === "string" ? body.time.trim() : "";
  if (!doctorRaw || !dateRaw || !timeRaw || body.patient_name == null || body.patient_name === "") {
    return json(
      {
        ok: false,
        error: "invalid_body",
        message: "Manjkajo podatki. Potrebni so doctor_id, date, time in patient_name.",
      },
      400,
    );
  }

  const doctor = findDoctor(doctorRaw);
  if (!doctor) {
    return json(
      {
        ok: false,
        error: "unknown_doctor",
        message: "Tega zdravnika ni v urniku. Na voljo sta dr. Nika Juriševič in dr. Andrej Zupan.",
        doctors: [
          { id: "nika-jurisevic", name: "dr. Nika Juriševič" },
          { id: "andrej-zupan", name: "dr. Andrej Zupan" },
        ],
      },
      404,
    );
  }
  if (!isIsoDate(dateRaw)) {
    return json(
      { ok: false, error: "invalid_date", message: "Datum mora biti v obliki YYYY-MM-DD." },
      400,
    );
  }
  const time = normalizeTime(timeRaw);
  if (!time) {
    return json(
      { ok: false, error: "invalid_time", message: "Ura mora biti v obliki HH:MM." },
      400,
    );
  }
  const patientName = cleanPatientName(body.patient_name);
  if (!patientName) {
    return json(
      {
        ok: false,
        error: "invalid_name",
        message: "Ime naj vsebuje od 2 do 80 črk, presledke, vezaje ali pike.",
      },
      400,
    );
  }
  const reason = cleanReason(body.reason);
  if (reason === "invalid") {
    return json(
      {
        ok: false,
        error: "invalid_reason",
        message: "Razlog je predolg ali vsebuje nedovoljene znake.",
      },
      400,
    );
  }

  try {
    const result = await createBooking({
      doctorId: doctor.id,
      date: dateRaw,
      time,
      patientName,
      reason,
    });
    if (!result.ok) {
      return json({ ok: false, error: result.error, message: result.message }, result.status);
    }
    return json({ ok: true, message: result.message, booking: result.booking });
  } catch {
    return storageError();
  }
}
