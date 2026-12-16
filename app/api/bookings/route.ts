import { json, options, storageError } from "@/lib/http";
import { listBookings } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS() {
  return options();
}

export async function GET() {
  try {
    const bookings = await listBookings(20);
    return json({ timezone: "Europe/Ljubljana", bookings });
  } catch {
    return storageError();
  }
}
