import { branches } from "../classes/schedule";

export type Point = [number, number];
export type Mode = "auto" | "motor_scooter" | "pedestrian";
export const locations = [
  { name: branches[0], point: [106.7183, 10.7286] as Point, address: "101 Tôn Dật Tiên, Quận 7, TP.HCM", phone: "028 0000 0007" },
  { name: branches[1], point: [106.7012, 10.7781] as Point, address: "72 Lê Thánh Tôn, Quận 1, TP.HCM", phone: "028 0000 0001" },
];

export async function directions(from: Point, to: Point, mode: Mode, shortest: boolean, signal: AbortSignal) {
  const profile = mode === "auto" ? "car" : "foot";
  const options = {
    locations: [from, to].map(([lon, lat]) => ({ lon, lat })),
    costing: mode, costing_options: { [mode]: { shortest } },
    format: "osrm", shape_format: "geojson",
  };
  const url = shortest || mode === "motor_scooter"
    ? "https://valhalla1.openstreetmap.de/route?json=" + encodeURIComponent(JSON.stringify(options))
    : `https://routing.openstreetmap.de/routed-${profile}/route/v1/driving/${from};${to}?overview=full&geometries=geojson`;
  const response = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]) });
  if (!response.ok) throw new Error("Routing unavailable");
  const route = (await response.json()).routes?.[0];
  if (route?.geometry?.type !== "LineString" || !route.geometry.coordinates?.length ||
      !Number.isFinite(route.distance) || !Number.isFinite(route.duration)) throw new Error("No route");
  return {
    geometry: route.geometry as GeoJSON.LineString,
    km: (route.distance / 1000).toFixed(1),
    minutes: Math.ceil(route.duration / 60),
  };
}
