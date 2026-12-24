"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getPrices, getStationDetail, type StationPrices } from "@/lib/tankerkoenig";
import { FUELS, type Fuel } from "@/lib/search";
import { isStationId, parsePrice } from "@/lib/validation";

export async function toggleFavorite(stationId: string) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return { success: false, error: "Unauthorized" };
    }

    // Check if already favorited
    const existing = await prisma.favorite.findUnique({
      where: {
        userId_stationId: {
          userId: session.user.id,
          stationId: stationId,
        },
      },
    });

    if (existing) {
      // Remove from favorites - no station data needed
      await prisma.favorite.delete({
        where: {
          id: existing.id,
        },
      });
      return { success: true, isFavorite: false };
    } else {
      // Station rows are shared by all users, so their data must come from
      // TankerKoenig and never from the client.
      if (!isStationId(stationId)) {
        return { success: false, error: "Invalid station" };
      }

      const station = await getStationDetail(stationId).catch(() => null);
      if (station) {
        const data = {
          name: station.name,
          brand: station.brand,
          street: station.street,
          houseNumber: station.houseNumber ? String(station.houseNumber) : null,
          postCode: String(station.postCode),
          place: station.place,
          lat: station.lat,
          lng: station.lng,
          isOpen: station.isOpen ?? true,
        };
        await prisma.station.upsert({
          where: { id: stationId },
          create: { id: stationId, ...data },
          update: data,
        });
      } else if (!(await prisma.station.findUnique({ where: { id: stationId } }))) {
        return { success: false, error: "Station unavailable" };
      }

      // Create favorite relation
      await prisma.favorite.create({
        data: {
          userId: session.user.id,
          stationId: stationId,
        },
      });
      return { success: true, isFavorite: true };
    }
  } catch (error) {
    console.error("Error toggling favorite:", error);
    return { success: false, error: "Failed to toggle favorite" };
  }
}

export async function isFavorite(stationId: string) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return false;
    }

    const favorite = await prisma.favorite.findUnique({
      where: {
        userId_stationId: {
          userId: session.user.id,
          stationId: stationId,
        },
      },
    });

    return !!favorite;
  } catch (error) {
    console.error("Error checking favorite:", error);
    return false;
  }
}

export async function getFavorites() {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return [];
    }

    const favorites = await prisma.favorite.findMany({
      where: {
        userId: session.user.id,
      },
      include: {
        station: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return favorites;
  } catch (error) {
    console.error("Error getting favorites:", error);
    return [];
  }
}

async function fetchPrices(stationIds: string[]): Promise<Record<string, StationPrices>> {
  const ids = stationIds.filter(isStationId).slice(0, 50); // at most five upstream requests
  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += 10) chunks.push(ids.slice(i, i + 10));

  const results = await Promise.all(
    chunks.map((chunk) => getPrices(chunk).catch(() => ({})))
  );
  return Object.assign({}, ...results);
}

/** Current prices of the user's favorites, keyed by station id. */
export async function getFavoritePrices(): Promise<Record<string, StationPrices>> {
  const session = await auth();
  if (!session?.user?.id) return {};

  const favorites = await prisma.favorite.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    select: { stationId: true },
  });
  return fetchPrices(favorites.map((f) => f.stationId));
}

/** Sets or, with null, removes the target price of a favorite. */
export async function setTargetPrice(
  stationId: string,
  target: { fuel: Fuel; price: number } | null
): Promise<boolean> {
  const session = await auth();
  if (!session?.user?.id || typeof stationId !== "string") return false;

  let data: { targetFuel: string | null; targetPrice: number | null } = {
    targetFuel: null,
    targetPrice: null,
  };
  if (target) {
    const price = parsePrice(target.price);
    if (price === null || !Object.hasOwn(FUELS, target.fuel)) return false;
    data = { targetFuel: target.fuel, targetPrice: price };
  }

  const { count } = await prisma.favorite.updateMany({
    where: { userId: session.user.id, stationId },
    data,
  });
  return count === 1;
}

/** Open favorites whose current price is at or below the target. */
export async function getReachedTargets() {
  const session = await auth();
  if (!session?.user?.id) return [];

  const favorites = await prisma.favorite.findMany({
    where: { userId: session.user.id, targetFuel: { not: null }, targetPrice: { not: null } },
    include: { station: true },
  });
  const prices = await fetchPrices(favorites.map((f) => f.stationId));

  return favorites.flatMap(({ stationId, station, targetFuel, targetPrice }) => {
    const fuel = targetFuel as Fuel;
    const current = prices[stationId];
    const price = current?.status === "open" ? current[fuel] : undefined;
    return price && price <= targetPrice!
      ? [{ name: `${station.brand || station.name}, ${station.place}`, fuel, price }]
      : [];
  });
}
