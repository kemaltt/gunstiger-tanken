import { NextRequest, NextResponse } from "next/server";
import { limitReads } from "@/lib/api-guard";
import { getPriceHistory } from "@/lib/price-history";
import { isStationId } from "@/lib/validation";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const limited = limitReads(req, "history");
  if (limited) return limited;

  const { id } = await params;
  if (!isStationId(id)) {
    return NextResponse.json({ ok: false, message: "Invalid station ID" }, { status: 400 });
  }
  return NextResponse.json({ ok: true, history: await getPriceHistory(id) });
}
