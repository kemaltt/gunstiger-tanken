import { NextRequest, NextResponse } from "next/server";
import { getStations } from "@/lib/tankerkoenig";
import { geocodeAddress } from "@/lib/geocoding";
import { limitReads } from "@/lib/api-guard";

export async function GET(req: NextRequest) {
  const limited = limitReads(req, "stations");
  if (limited) return limited;

  const { searchParams } = new URL(req.url);
  const location = searchParams.get("location");

  let lat = parseFloat(searchParams.get("lat") || "52.5200");
  let lng = parseFloat(searchParams.get("lng") || "13.4050");

  // If a location string is provided, geocode it first
  if (location) {
    const geo = await geocodeAddress(location);
    if (geo) {
      lat = geo.lat;
      lng = geo.lon;
    } else {
      return NextResponse.json(
        { ok: false, message: "Location not found" },
        { status: 404 }
      );
    }
  }

  if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) {
    return NextResponse.json(
      { ok: false, message: "Invalid coordinates" },
      { status: 400 }
    );
  }

  const rad = parseFloat(searchParams.get("rad") || "5");
  const rawType = searchParams.get("type");
  const validTypes = ["e5", "e10", "diesel", "all"];
  const type = (validTypes.includes(rawType as any) ? rawType : "all") as
    | "e5"
    | "e10"
    | "diesel"
    | "all";
  const sort = searchParams.get("sort") === "dist" ? "dist" : "price";

  try {
    const stations = await getStations(lat, lng, type, rad, sort);
    return NextResponse.json({ ok: true, stations, center: { lat, lng } });
  } catch {
    return NextResponse.json(
      { ok: false, message: "İstasyonlar getirilemedi." },
      { status: 200 } // Status 200 to allow Axios to read the data without throwing
    );
  }
}
