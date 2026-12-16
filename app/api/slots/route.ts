import { closure, closureMessage, findDoctor, isIsoDate, normalizeTime } from "@/lib/clinic";
import { json, options, storageError } from "@/lib/http";
import { freeSlots } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS() {
  return options();
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const date = url.searchParams.get("date")?.trim() ?? "";
  const doctorQuery = url.searchParams.get("doctor")?.trim() ?? "";
  const fromQuery = url.searchParams.get("from")?.trim() ?? "";

  if (!date) {
    return json(
      { ok: false, error: "invalid_date", message: "Manjka datum. Uporabite obliko YYYY-MM-DD." },
      400,
    );
  }
  if (!isIsoDate(date)) {
    return json(
      { ok: false, error: "invalid_date", message: "Datum mora biti v obliki YYYY-MM-DD." },
      400,
    );
  }

  let from: string | null = null;
  if (fromQuery) {
    from = normalizeTime(fromQuery);
    if (!from) {
      return json(
        { ok: false, error: "invalid_time", message: "Parameter from mora biti v obliki HH:MM." },
        400,
      );
    }
  }

  let doctorId: string | undefined;
  if (doctorQuery) {
    const doctor = findDoctor(doctorQuery);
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
    doctorId = doctor.id;
  }

  const kind = closure(date);
  if (kind !== "ok") {
    return json({
      timezone: "Europe/Ljubljana",
      date,
      doctor_id: doctorId ?? null,
      from,
      open: false,
      message: closureMessage(kind),
      slots: [],
    });
  }

  try {
    const result = await freeSlots({ date, doctorId, from });
    return json({
      timezone: "Europe/Ljubljana",
      date,
      doctor_id: doctorId ?? null,
      from,
      open: true,
      message: result.message,
      slots: result.slots,
    });
  } catch {
    return storageError();
  }
}
