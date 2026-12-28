"use client";

import { Navigation } from "lucide-react";
import maplibregl, { type Map as MapLibreMap, type Marker } from "maplibre-gl";
import { useEffect, useRef } from "react";
import styles from "./landing.module.css";

export type BranchMapItem = { name: string; coordinates: [number, number] };

type BranchMapProps = {
  branches: BranchMapItem[];
  selectedBranch: number | null;
  onSelect: (index: number) => void;
  label: string;
};

export function BranchMap({ branches, selectedBranch, onSelect, label }: BranchMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: "https://tiles.openfreemap.org/styles/liberty",
      center: [106.68, 10.78],
      zoom: 10.8,
      attributionControl: false,
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    mapRef.current = map;

    markersRef.current = branches.map((branch, index) => {
      const element = document.createElement("button");
      element.type = "button";
      element.className = styles.maplibreMarker;
      element.setAttribute("aria-label", branch.name);
      element.innerHTML = `<span class="${styles.maplibreMarkerDot}" aria-hidden="true"></span><span class="${styles.maplibreMarkerLabel}">${branch.name}</span>`;
      element.addEventListener("click", () => onSelectRef.current(index));
      return new maplibregl.Marker({ element, anchor: "bottom" }).setLngLat(branch.coordinates).addTo(map);
    });

    return () => {
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, [branches]);

  useEffect(() => {
    markersRef.current.forEach((marker, index) => {
      marker.getElement().classList.toggle(styles.maplibreMarkerActive, index === selectedBranch);
    });
    const branch = selectedBranch === null ? null : branches[selectedBranch];
    if (branch && mapRef.current) mapRef.current.flyTo({ center: branch.coordinates, zoom: 12, duration: 650 });
  }, [branches, selectedBranch]);

  return (
    <div className={styles.maplibreMap} role="region" aria-label={label}>
      <div ref={containerRef} className={styles.mapCanvas} />
      <div className={styles.mapLegend}><Navigation size={14} aria-hidden="true" />{label}</div>
    </div>
  );
}
