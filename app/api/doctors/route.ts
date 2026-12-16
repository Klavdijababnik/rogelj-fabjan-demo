import { doctorsDocument } from "@/lib/clinic";
import { json, options } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS() {
  return options();
}

export function GET() {
  return json(doctorsDocument());
}
