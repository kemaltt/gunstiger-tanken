import { TankerKoenigStation } from "./tankerkoenig";

const BRANDS = [
  "Aral",
  "Shell",
  "Esso",
  "TotalEnergies",
  "JET",
  "Star",
  "HEM",
  "Avia",
];
const STREETS = [
  "Hauptstraße",
  "Bahnhofstraße",
  "Dorfstraße",
  "Schulstraße",
  "Gartenstraße",
  "Bergstraße",
];
const PLACES = [
  "Berlin",
  "München",
  "Hamburg",
  "Köln",
  "Frankfurt",
  "Stuttgart",
  "Düsseldorf",
  "Leipzig",
];

// Simple seeded random number generator
function seededRandom(seed: number) {
  const x = Math.sin(seed++) * 10000;
  return x - Math.floor(x);
}

export async function getMockStations(
  lat: number,
  lng: number,
  radius: number
): Promise<TankerKoenigStation[]> {
  // Simulate network delay
  await new Promise((resolve) => setTimeout(resolve, 500));

  // Create a seed from the coordinates to ensure deterministic results for the same location
  let seed = lat + lng + radius;

  // Generate station count proportional to radius (min 5, max 40)
  // Higher base count + multiplier based on radius
  const baseCount = 5;
  const radiusMultiplier = radius * 1.5;
  const count = Math.min(
    40,
    Math.floor(baseCount + radiusMultiplier * (0.5 + seededRandom(seed) * 0.5))
  );

  const stations: TankerKoenigStation[] = [];

  for (let i = 0; i < count; i++) {
    seed += 1;
    // Random offset from center, scaled by radius (roughly 0.01 degree per km)
    const offsetRange = (radius / 111) * 0.8;
    const latOffset = (seededRandom(seed) - 0.5) * offsetRange;
    seed += 1;
    const lngOffset = (seededRandom(seed) - 0.5) * offsetRange;

    seed += 1;
    const brandIndex = Math.floor(seededRandom(seed) * BRANDS.length);
    seed += 1;
    const streetIndex = Math.floor(seededRandom(seed) * STREETS.length);
    seed += 1;
    const placeIndex = Math.floor(seededRandom(seed) * PLACES.length);

    // Generate a stable ID based on the "random" properties
    const id = `mock-${Math.floor(lat * 100)}-${Math.floor(lng * 100)}-${i}`;

    stations.push({
      id: id,
      name: `${BRANDS[brandIndex]} Station`,
      brand: BRANDS[brandIndex],
      street: STREETS[streetIndex],
      houseNumber: `${Math.floor(seededRandom(seed + 1) * 100) + 1}`,
      postCode: `${Math.floor(seededRandom(seed + 2) * 90000) + 10000}`,
      place: PLACES[placeIndex],
      lat: lat + latOffset,
      lng: lng + lngOffset,
      dist: seededRandom(seed + 3) * radius,
      diesel: 1.6 + seededRandom(seed + 4) * 0.3,
      e5: 1.7 + seededRandom(seed + 5) * 0.3,
      e10: 1.65 + seededRandom(seed + 6) * 0.3,
      price: 1.6 + seededRandom(seed + 4) * 0.3, // Price between 1.60 and 1.90
      isOpen: true,
    });
  }

  return stations.sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
}
