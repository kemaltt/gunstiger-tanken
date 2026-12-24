import { NextRequest, NextResponse } from "next/server";
import { getPrices } from "@/lib/tankerkoenig";
import { limitReads } from "@/lib/api-guard";
import { isStationId } from "@/lib/validation";

// Prevent Vercel from caching this route too aggressively since prices change often
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const limited = limitReads(req, "prices");
  if (limited) return limited;

  try {
    const { searchParams } = new URL(req.url);
    const ids = searchParams.get("ids");

    if (!ids) {
      return NextResponse.json(
        { ok: false, message: "Missing 'ids' parameter" },
        { status: 400 }
      );
    }

    const idList = ids
      .split(",")
      .map((id) => id.trim())
      .filter(isStationId);

    if (idList.length === 0) {
      return NextResponse.json({ ok: true, prices: {} });
    }

    const prices = await getPrices(idList);

    return NextResponse.json({ ok: true, prices });
  } catch (error) {
    console.error("Prices API Error:", error);
    return NextResponse.json(
      { ok: false, message: "Failed to fetch prices" },
      { status: 500 }
    );
  }
}
