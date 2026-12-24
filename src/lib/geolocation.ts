export interface Position {
  lat: number;
  lng: number;
}

/** Asks the browser for the position, which shows a prompt unless already decided. */
export function locate(): Promise<Position> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported"));
      return;
    }
    // Rounded to about 100 m: enough for the search, and better for privacy and caching.
    const round = (value: number) => Math.round(value * 1000) / 1000;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: round(coords.latitude), lng: round(coords.longitude) }),
      reject,
      { timeout: 10_000, maximumAge: 60_000 }
    );
  });
}

/** Whether locate() works without a prompt. */
export async function mayLocate(): Promise<boolean> {
  const status = await navigator.permissions?.query({ name: "geolocation" }).catch(() => null);
  return status?.state === "granted";
}
