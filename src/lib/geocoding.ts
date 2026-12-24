export interface GeocodeResult {
  lat: number;
  lon: number;
  display_name: string;
}

export async function geocodeAddress(query: string): Promise<GeocodeResult | null> {
  if (query.length > 200) return null;

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1&countrycodes=de`,
      {
        headers: {
          "User-Agent": "CleverTankenClone/1.0",
        },
        // Places do not move, and every click in the results needs the position again.
        next: { revalidate: 24 * 60 * 60 },
      }
    );

    if (!response.ok) {
      throw new Error("Geocoding failed");
    }

    const data = await response.json();

    if (data && data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lon: parseFloat(data[0].lon),
        display_name: data[0].display_name,
      };
    }

    return null;
  } catch (error) {
    console.error("Geocoding error:", error);
    return null;
  }
}
