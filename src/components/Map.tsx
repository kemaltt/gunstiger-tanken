"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useLocale } from "next-intl";
import { useEffect, useMemo } from "react";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import { formatPrice } from "@/lib/format";

export interface MapStation {
  id: string;
  name: string;
  brand: string;
  lat: number;
  lng: number;
  price: number | null;
  isOpen: boolean;
}

interface MapProps {
  stations: MapStation[];
  center: [number, number] | null;
  cheapest: number | null;
  selectedId: string | undefined;
  onSelect: (id: string) => void;
}

const GERMANY: [number, number] = [51.1657, 10.4515];

const CENTER_ICON = L.divIcon({
  className: "",
  iconSize: [0, 0],
  html: '<span class="pin-center"></span>',
});

function StationPin({
  station,
  best,
  selected,
  onSelect,
}: {
  station: MapStation;
  best: boolean;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const locale = useLocale();
  const price = station.price === null ? null : formatPrice(station.price, locale);

  const icon = useMemo(() => {
    const classes = ["pin", best && "pin-best", selected && "pin-selected", !station.isOpen && "pin-closed"];
    return L.divIcon({
      className: "pin-marker",
      iconSize: [0, 0],
      // Contains formatted numbers only, never text from the API.
      html: `<span class="${classes.filter(Boolean).join(" ")}">${
        price ? `${price.slice(0, -1)}<sup>${price.slice(-1)}</sup>` : "–"
      }</span>`,
    });
  }, [price, best, selected, station.isOpen]);

  return (
    <Marker
      position={[station.lat, station.lng]}
      icon={icon}
      title={`${station.brand || station.name}${price ? `, ${price} €` : ""}`}
      zIndexOffset={selected ? 20_000 : best ? 10_000 : 0}
      eventHandlers={{ click: () => onSelect(station.id) }}
    />
  );
}

/** Shows all stations, also after the map was hidden or resized. */
function FitStations({ stations, center }: Pick<MapProps, "stations" | "center">) {
  const map = useMap();
  const key = `${center}|${stations.map((s) => s.id).sort().join()}`;

  useEffect(() => {
    let fitted = false;
    const fit = () => {
      map.invalidateSize();
      const size = map.getSize();
      if (fitted || size.x === 0) return;
      fitted = true;
      const points: [number, number][] = stations.map((s) => [s.lat, s.lng]);
      if (center) points.push(center);
      if (points.length === 0) return;
      map.fitBounds(points, {
        // Room for the pins above their positions and for the station card below.
        paddingTopLeft: [36, 70],
        paddingBottomRight: [36, size.y <= 500 ? 30 : size.x < 640 ? 260 : 170],
        maxZoom: 15,
        animate: false,
      });
    };
    const observer = new ResizeObserver(fit);
    observer.observe(map.getContainer());
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the key stands for stations and center
  }, [map, key]);

  return null;
}

function ShowSelected({ station }: { station: MapStation | undefined }) {
  const map = useMap();
  const lat = station?.lat;
  const lng = station?.lng;

  useEffect(() => {
    if (lat === undefined || lng === undefined || map.getSize().x === 0) return;
    map.panInside([lat, lng], { paddingTopLeft: [60, 80], paddingBottomRight: [60, 180] });
  }, [map, lat, lng]);

  return null;
}

export default function Map({ stations, center, cheapest, selectedId, onSelect }: MapProps) {
  return (
    <MapContainer center={center ?? GERMANY} zoom={center ? 13 : 6} zoomSnap={0.5} className="absolute inset-0">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {center && <Marker position={center} icon={CENTER_ICON} interactive={false} keyboard={false} />}
      {stations.map((station) => (
        <StationPin
          key={station.id}
          station={station}
          best={station.isOpen && station.price !== null && station.price === cheapest}
          selected={station.id === selectedId}
          onSelect={onSelect}
        />
      ))}
      <FitStations stations={stations} center={center} />
      <ShowSelected station={stations.find((s) => s.id === selectedId)} />
    </MapContainer>
  );
}
