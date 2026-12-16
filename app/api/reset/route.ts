import { json, options, storageError } from "@/lib/http";
import { allowRequest, clientKey } from "@/lib/rate";
import { resetBookings } from "@/lib/store";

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
      message: "Ta naslov sprejme samo POST.",
    },
    405,
  );
}

export async function POST(request: Request) {
  if (!allowRequest(`reset:${clientKey(request)}`, 10, 60_000)) {
    return json(
      {
        ok: false,
        error: "rate_limited",
        message: "Preveč zahtev v kratkem času. Poskusite čez trenutek.",
      },
      429,
    );
  }
  try {
    const removed = await resetBookings();
    return json({
      ok: true,
      removed,
      message: "Rezervacije v predstavitvi so izbrisane. Vnaprej zasedeni termini ostanejo.",
    });
  } catch {
    return storageError();
  }
}
