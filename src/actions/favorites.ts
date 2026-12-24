"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getPrices, getStationDetail, type StationPrices } from "@/lib/tankerkoenig";
import { isStationId } from "@/lib/validation";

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

/** Current prices of the user's favorites, keyed by station id. */
export async function getFavoritePrices(): Promise<Record<string, StationPrices>> {
  const session = await auth();
  if (!session?.user?.id) return {};

  const favorites = await prisma.favorite.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    select: { stationId: true },
    take: 50, // at most five upstream requests
  });
  const ids = favorites.map((f) => f.stationId).filter(isStationId);

  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += 10) chunks.push(ids.slice(i, i + 10));

  const results = await Promise.all(
    chunks.map((chunk) => getPrices(chunk).catch(() => ({})))
  );
  return Object.assign({}, ...results);
}
