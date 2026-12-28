"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { LocateFixed } from "lucide-react";
import { Map, Marker, LngLat, LngLatBounds, NavigationControl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useAppStore } from "@/stores/app-store";
import { useMembership } from "../membership/use-membership";
import { useClasses } from "../classes/hooks/use-classes";
import { midnight } from "../classes/schedule";
import BranchCard from "./BranchCard";
import { MapLoading } from "./MapLoading";
import { directions, locations, type Mode, type Point } from "./branch-routing";

function locate() {
  return new Promise<Point>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve([coords.longitude, coords.latitude]),
      reject, { timeout: 12000, maximumAge: 30000, enableHighAccuracy: true },
    );
  });
}

export default function BranchMap() {
  const { tr, locale, now } = useClasses();
  const { query } = useMembership();
  const account = query.data;
  const registered = useAppStore(s => s.branchName);
  const visit = account?.visits?.find(v => midnight(v.date) === midnight(now));
  const [choice, select] = useState<string>();
  const [mode, setMode] = useState<Mode>("auto");
  const [shortest, setShortest] = useState(false);
  const gps = useQuery({ queryKey: ["branch-position"], queryFn: locate, retry: false, gcTime: 0, refetchOnWindowFocus: false });
  const origin = gps.data;
  const position = origin && LngLat.convert(origin);
  const nearest = position && locations.slice().sort((a,b) =>
    position.distanceTo(LngLat.convert(a.point)) - position.distanceTo(LngLat.convert(b.point)))[0];
  const branch = locations.find(b => b.name === (choice ?? visit?.branch ?? registered)) ?? nearest ?? locations[0];
  const home = registered === branch.name;
  // Demo entitlement until the account API exposes a multi-branch flag.
  const unlocked = home || (account?.tier === "Elite" && !account.frozenAt && account.start <= now && now < account.end);
  const routing = !!origin && !!now && (!!choice || (!visit && !!account && home));
  const route = useQuery({
    queryKey: ["branch-route", origin, branch.point, mode, shortest],
    enabled: routing, retry: false, staleTime: 60000, gcTime: 0, refetchOnWindowFocus: false,
    queryFn: ({ signal }) => directions(origin!, branch.point, mode, shortest, signal),
  });
  const line = routing ? route.data?.geometry : undefined;
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<Map | null>(null);
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const node = container.current!;
    let view: Map;
    try {
      view = new Map({
        container: node, center: locations[0].point, zoom: 11,
        style: {
          version: 8,
          sources: { osm: { type: "raster", tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
            tileSize: 256, maxzoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' } },
          layers: [{ id: "osm", type: "raster", source: "osm" }],
        },
      });
    } catch {
      queueMicrotask(() => setFailed(true));
      return;
    }
    map.current = view;
    view.once("style.load", () => setReady(true));
    const timeout = window.setTimeout(() => setFailed(true), 20000);
    view.once("load", () => {
      window.clearTimeout(timeout);
      setFailed(false);
      setLoaded(true);
    });
    view.addControl(new NavigationControl({ showCompass: false }));
    const resize = new ResizeObserver(() => view.resize());
    resize.observe(node);
    locations.forEach(b => {
      const pin = document.createElement("button");
      pin.type = "button";
      pin.title = b.name;
      pin.textContent = b.name.replace(" Branch", "");
      pin.className = "cursor-pointer rounded-full border-2 border-white bg-primary px-3 py-1 font-bold text-primary-foreground shadow-lg";
      pin.onclick = () => select(b.name);
      new Marker({ element: pin }).setLngLat(b.point).addTo(view);
    });
    return () => {
      resize.disconnect();
      window.clearTimeout(timeout);
      map.current = null;
      view.remove();
    };
  }, []);

  useEffect(() => {
    if (!map.current || !origin) return;
    const marker = new Marker({ color: "#2563eb" }).setLngLat(origin).addTo(map.current);
    return () => { marker.remove(); };
  }, [origin]);

  useEffect(() => {
    const view = map.current;
    if (!view || !ready) return;
    if (!line) {
      view.jumpTo({ center: choice || visit || !origin ? branch.point : origin, zoom: 12 });
      return;
    }
    view.addSource("route", { type: "geojson", data: { type: "Feature", properties: {}, geometry: line } });
    view.addLayer({ id: "route", type: "line", source: "route", paint: { "line-color": "#2563eb", "line-width": 5 } });
    const bounds = new LngLatBounds();
    line.coordinates.forEach(([lng, lat]) => bounds.extend([lng, lat]));
    view.fitBounds(bounds, { padding: 55, maxZoom: 16, duration: 400 });
    return () => {
      // On unmount Map.remove() already disposed the style and its layers.
      if (map.current !== view) return;
      view.stop();
      if (view.getLayer("route")) view.removeLayer("route");
      if (view.getSource("route")) view.removeSource("route");
    };
  }, [ready, line, branch, origin, choice, visit]);

  const hour = new Date(now + 7 * 3600000).getUTCHours();
  const travel = { auto: "driving", pedestrian: "walking", motor_scooter: "two-wheeler" }[mode];
  return <div className="grid min-h-0 flex-1 grid-rows-[42%_1fr] md:grid-cols-[1fr_380px] md:grid-rows-1">
    <div className="relative min-h-0 bg-muted">
      <div ref={container} className="absolute! inset-0 dark:[&_.maplibregl-canvas]:invert dark:[&_.maplibregl-canvas]:hue-rotate-180" />
      {!loaded && !failed && <MapLoading />}
      {failed && <p role="alert" className="absolute inset-0 z-10 grid place-items-center bg-muted">{tr("Không thể mở bản đồ","Map unavailable","地図を表示できません")}</p>}
      <button className="absolute left-3 top-3 rounded-lg bg-background p-2 shadow" aria-label={tr("Vị trí của tôi","My location","現在地")}
        onClick={() => origin ? map.current?.flyTo({ center: origin, zoom: 15 }) : void gps.refetch()}>
        <LocateFixed size={20} />
      </button>
    </div>
    <aside className="min-h-0 space-y-3 overflow-y-auto p-4 text-sm">
      <div className="flex gap-2">
        {locations.map(b => <button key={b.name} aria-pressed={b === branch} onClick={() => select(b.name)}
          className="flex-1 rounded-lg border p-2 text-xs font-semibold aria-pressed:bg-primary aria-pressed:text-primary-foreground">{b.name}</button>)}
      </div>
      <p className="text-xs text-muted-foreground">{tr("Dữ liệu mẫu","Preview data","サンプル")} · {home ? tr("Đã đăng ký","Registered","登録済み") : !registered && branch === nearest ? tr("Gần nhất","Nearest","最寄り") : "TP.HCM"}
        {visit?.branch === branch.name && " · " + tr("Đã check-in","Checked in","入館済み")}</p>
      <div>
        <h3 className="text-lg font-bold">{branch.name}</h3>
        <p>{branch.address}</p>
        <a className="text-primary-text" href={"tel:" + branch.phone.replaceAll(" ", "")}>{branch.phone}</a>
      </div>
      <div className="flex gap-2">
        <select aria-label={tr("Phương tiện","Travel mode","移動手段")} className="min-w-0 flex-1 rounded-lg border bg-background p-2"
          value={mode} onChange={e => { setMode(e.target.value as Mode); select(branch.name); }}>
          <option value="auto">{tr("Ô tô","Car","車")}</option>
          <option value="motor_scooter">{tr("Xe máy","Motorbike","バイク")}</option>
          <option value="pedestrian">{tr("Đi bộ","Walking","徒歩")}</option>
        </select>
        <select aria-label={tr("Ưu tiên","Preference","優先")} className="min-w-0 flex-1 rounded-lg border bg-background p-2"
          value={Number(shortest)} onChange={e => { setShortest(e.target.value === "1"); select(branch.name); }}>
          <option value="0">{tr("Nhanh nhất","Fastest","最速")}</option>
          <option value="1">{tr("Ngắn nhất","Shortest","最短")}</option>
        </select>
      </div>
      <div role="status" className="text-xs">
        {gps.isError ? tr("Bật định vị để tìm đường.","Enable location for directions.","位置情報を許可してください。")
          : gps.isPending ? tr("Đang định vị…","Locating…","測位中…")
          : !routing ? <button className="underline" onClick={() => select(branch.name)}>{tr("Tìm đường","Directions","経路検索")}</button>
          : route.isError ? <button className="underline" onClick={() => void route.refetch()}>{tr("Không tìm được đường. Thử lại","Route unavailable. Retry","経路を再検索")}</button>
          : route.isFetching ? tr("Đang tìm đường…","Routing…","検索中…")
          : unlocked && route.data && <strong>{route.data.km} km · {route.data.minutes} {tr("phút","min","分")}</strong>}
      </div>
      {unlocked ? <>
        <Image src="/gym1.jpg" alt="" width={400} height={140} className="h-28 w-full rounded-xl object-cover" />
        <div className="flex items-center justify-between text-xs">
          <span>{hour >= 5 && hour < 22 ? tr("Đang mở","Open","営業中") : tr("Đã đóng","Closed","営業時間外")} · 05:00–22:00</span>
          <a className="font-semibold text-primary-text underline" target="_blank" rel="noreferrer"
            href={`https://www.google.com/maps/dir/?api=1&destination=${branch.point[1]},${branch.point[0]}&travelmode=${travel}`}>Google Maps ↗</a>
        </div>
        <div className="h-[410px]"><BranchCard branch={branch.name} /></div>
      </> : !query.isPending && <Link href={`/${locale}/membership`} className="block rounded-xl bg-primary/10 p-4 font-medium text-primary-text">
        {tr("Nâng cấp Elite để xem thông tin liên chi nhánh","Upgrade to Elite for multi-branch details","Elite にアップグレードして全店舗の詳細を見る")} →
      </Link>}
    </aside>
  </div>;
}
