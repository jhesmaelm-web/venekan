import { useEffect, useState } from "react";
import { LINES, STOPS, stopById, type Trip } from "@/lib/transit";

function pointAlong(ids: string[], t: number) {
  const pts = ids.map(stopById);
  const at = (i: number) => pts[i]!;
  const segs = pts.slice(1).map((p, i) => Math.hypot(p.x - at(i).x, p.y - at(i).y));
  const total = segs.reduce((a, b) => a + b, 0);
  let d = t * total;
  for (let i = 0; i < segs.length; i++) {
    const sg = segs[i]!;
    if (d <= sg) {
      const f = d / sg;
      return { x: at(i).x + (at(i + 1).x - at(i).x) * f, y: at(i).y + (at(i + 1).y - at(i).y) * f };
    }
    d -= sg;
  }
  return at(pts.length - 1);
}

export function TransitMap({ trip, focusStop, className = "" }: { trip?: Trip | null; focusStop?: string; className?: string }) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 120);
    return () => clearInterval(id);
  }, []);

  const tripStops = new Set(trip?.legs.flatMap((l) => l.stops));
  const dim = !!trip;

  return (
    <svg viewBox="0 0 100 92" className={`w-full rounded-3xl bg-map-bg ${className}`} role="img" aria-label="Mapa de rutas de Caracas">
      <defs>
        <pattern id="grid" width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M6 0H0V6" fill="none" stroke="var(--map-grid)" strokeWidth="0.25" />
        </pattern>
      </defs>
      <rect width="100" height="92" fill="url(#grid)" />
      <path d="M0 14 C 20 6, 40 18, 60 10 S 90 4, 100 12" fill="none" stroke="var(--map-grid)" strokeWidth="5" opacity=".6" />
      <text x="50" y="9" textAnchor="middle" fontSize="2.4" fill="var(--muted-foreground)">El Ávila</text>

      {LINES.map((line) => {
        const pts = line.stops.map((id) => stopById(id)).map((s) => `${s.x},${s.y}`).join(" ");
        const active = trip?.legs.some((l) => l.line.id === line.id);
        return (
          <polyline key={line.id} points={pts} fill="none" stroke={`var(--${line.color})`}
            strokeWidth={active ? 1.8 : 1.1} strokeLinecap="round" strokeLinejoin="round"
            opacity={dim && !active ? 0.2 : 1} />
        );
      })}

      {trip?.legs.map((leg, i) => (
        <polyline key={i} points={leg.stops.map(stopById).map((s) => `${s.x},${s.y}`).join(" ")}
          fill="none" stroke="var(--primary)" strokeWidth="0.6" strokeDasharray="1.2 1" strokeLinecap="round" />
      ))}

      {now > 0 && LINES.flatMap((line) =>
        [0, 0.5].map((o) => {
          const period = line.every * 4000;
          const raw = ((now / period + o + line.code.charCodeAt(1) / 10) % 1) * 2;
          const t = raw > 1 ? 2 - raw : raw;
          const p = pointAlong(line.stops, t);
          const active = !dim || trip?.legs.some((l) => l.line.id === line.id);
          return (
            <g key={line.id + o} opacity={active ? 1 : 0.15}>
              <rect x={p.x - 1.4} y={p.y - 0.9} width="2.8" height="1.8" rx="0.5" fill="var(--primary)" stroke="var(--map-bg)" strokeWidth="0.3" />
            </g>
          );
        }),
      )}

      {STOPS.map((s) => {
        const on = tripStops.has(s.id) || focusStop === s.id;
        return (
          <g key={s.id} opacity={dim && !on ? 0.35 : 1}>
            {focusStop === s.id && <circle cx={s.x} cy={s.y} r="1.6" fill="var(--primary)" className="pulse-ring" />}
            <circle cx={s.x} cy={s.y} r={on ? 1.3 : 0.9} fill="var(--card)" stroke="var(--map-bg)" strokeWidth="0.35" />
            <text x={s.x} y={s.y + 3.4} textAnchor="middle" fontSize="2" fontWeight={on ? 700 : 500}
              fill={on ? "var(--primary)" : "var(--secondary-foreground)"}>{s.name}</text>
          </g>
        );
      })}
    </svg>
  );
}
