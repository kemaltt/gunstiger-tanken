import { NextRequest, NextResponse } from "next/server";
import { isComplaintType, parseCorrection, type ComplaintData } from "@/lib/complaint";
import { sendComplaint } from "@/lib/tankerkoenig";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { tooManyRequests } from "@/lib/api-guard";
import { isStationId } from "@/lib/validation";

function parseComplaint(body: unknown): ComplaintData | null {
  if (typeof body !== "object" || body === null) return null;
  const { id, type, correction, ts } = body as Record<string, unknown>;

  if (!isStationId(id) || !isComplaintType(type)) return null;
  const parsed = parseCorrection(type, correction);
  if (parsed === null) return null;
  if (ts !== undefined && !Number.isSafeInteger(ts)) return null;

  return { id, type, correction: parsed, ts: ts as number | undefined };
}

export async function POST(req: NextRequest) {
  const allowed = await checkRateLimit(`complaint:${getClientIp(req.headers)}`, {
    max: 5,
    windowSeconds: 60 * 60,
  });
  if (!allowed) return tooManyRequests();

  const complaint = parseComplaint(await req.json().catch(() => null));
  if (!complaint) {
    return NextResponse.json(
      { ok: false, message: "Invalid complaint" },
      { status: 400 }
    );
  }

  if (await sendComplaint(complaint)) {
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json(
    { ok: false, message: "Failed to submit complaint to TankerKoenig" },
    { status: 502 }
  );
}
