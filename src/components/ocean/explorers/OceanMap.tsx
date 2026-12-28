import type { ReactNode } from "react";
import { MAP_H, MAP_W, continentPaths, spherePath } from "@/data/geoPaths";

/** Natural Earth projection, matching the drawn continents in geoPaths.ts. */
export function project(lat: number, lon: number): [number, number] {
  const p = (lat * Math.PI) / 180,
    l = (lon * Math.PI) / 180;
  const p2 = p * p,
    p4 = p2 * p2;
  const x = l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)));
  const y = p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)));
  const k = 179.13;
  return [MAP_W / 2 + x * k, MAP_H / 2 - y * k];
}

/** The world map from Geography, in sea colors. `view` zooms to part of it. */
export function OceanMap({
  view = [0, 0, MAP_W, MAP_H],
  label,
  children,
  className,
}: {
  view?: readonly number[];
  label: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <svg viewBox={view.join(" ")} role="group" aria-label={label} className={className}>
      <path d={spherePath} fill="#A9DDF0" stroke="var(--ink)" strokeWidth="2" />
      {Object.entries(continentPaths).map(([k, d]) => (
        <path key={k} d={d} fill="#F3E3B3" stroke="#B9985A" strokeWidth=".8" />
      ))}
      {children}
    </svg>
  );
}
