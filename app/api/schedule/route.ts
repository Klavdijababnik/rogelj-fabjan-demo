import { isIsoDate } from "@/lib/clinic";
import { json, options, storageError } from "@/lib/http";
import { weekSchedule } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS() {
  return options();
}

export async function GET(request: Request) {
  const start = new URL(request.url).searchParams.get("start")?.trim() ?? "";
  try {
    const payload = await weekSchedule(start && isIsoDate(start) ? start : null);
    return json(payload);
  } catch {
    return storageError();
  }
}
