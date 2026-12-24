import { NextRequest, NextResponse } from "next/server";
import { getStationDetail } from "@/lib/tankerkoenig";
import { limitReads } from "@/lib/api-guard";
import { isStationId } from "@/lib/validation";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const limited = limitReads(req, "station");
  if (limited) return limited;

  const { id } = await params;

  if (!isStationId(id)) {
    return NextResponse.json(
      { ok: false, message: "Invalid station ID" },
      { status: 400 }
    );
  }

  try {
    const station = await getStationDetail(id);
    return NextResponse.json({ ok: true, station });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        message: "İstasyon detayları alınamadı.",
      },
      { status: 200 }
    );
  }
}
