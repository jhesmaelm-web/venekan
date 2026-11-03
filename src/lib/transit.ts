// Datos de ejemplo de Caracas y planificador de rutas con transbordos.
export type Stop = { id: string; name: string; x: number; y: number };
export type Line = {
  id: string;
  code: string;
  name: string;
  color: string; // token css var name
  fare: number; // Bs
  every: number; // minutos entre camionetas
  stops: string[];
  minutes: number[]; // minutos entre paradas consecutivas
};

export const STOPS: Stop[] = [
  { id: "propatria", name: "Propatria", x: 6, y: 30 },
  { id: "catia", name: "Catia", x: 14, y: 36 },
  { id: "gatonegro", name: "Gato Negro", x: 22, y: 42 },
  { id: "silencio", name: "El Silencio", x: 34, y: 50 },
  { id: "hoyada", name: "La Hoyada", x: 40, y: 47 },
  { id: "candelaria", name: "La Candelaria", x: 46, y: 44 },
  { id: "bellasartes", name: "Bellas Artes", x: 52, y: 46 },
  { id: "plazavzla", name: "Plaza Venezuela", x: 58, y: 50 },
  { id: "sabanagrande", name: "Sabana Grande", x: 64, y: 49 },
  { id: "chacaito", name: "Chacaíto", x: 70, y: 48 },
  { id: "chacao", name: "Chacao", x: 76, y: 45 },
  { id: "altamira", name: "Altamira", x: 82, y: 42 },
  { id: "doscaminos", name: "Los Dos Caminos", x: 88, y: 46 },
  { id: "petare", name: "Petare", x: 95, y: 52 },
  { id: "antimano", name: "Antímano", x: 8, y: 72 },
  { id: "lapaz", name: "La Paz", x: 18, y: 66 },
  { id: "paraiso", name: "El Paraíso", x: 28, y: 60 },
  { id: "elvalle", name: "El Valle", x: 50, y: 82 },
  { id: "simbolos", name: "Los Símbolos", x: 54, y: 66 },
  { id: "bellomonte", name: "Bello Monte", x: 66, y: 60 },
  { id: "mercedes", name: "Las Mercedes", x: 72, y: 62 },
];

export const LINES: Line[] = [
  { id: "l1", code: "101", name: "Petare – Chacaíto", color: "line-1", fare: 40, every: 6,
    stops: ["petare", "doscaminos", "altamira", "chacao", "chacaito"], minutes: [9, 7, 5, 6] },
  { id: "l2", code: "202", name: "Chacaíto – El Silencio", color: "line-2", fare: 35, every: 5,
    stops: ["chacaito", "sabanagrande", "plazavzla", "bellasartes", "candelaria", "hoyada", "silencio"], minutes: [4, 5, 4, 4, 3, 4] },
  { id: "l3", code: "303", name: "Propatria – El Silencio", color: "line-3", fare: 35, every: 8,
    stops: ["propatria", "catia", "gatonegro", "silencio"], minutes: [7, 6, 9] },
  { id: "l4", code: "404", name: "El Valle – Plaza Venezuela", color: "line-4", fare: 30, every: 7,
    stops: ["elvalle", "simbolos", "plazavzla"], minutes: [10, 8] },
  { id: "l5", code: "505", name: "Bello Monte – Altamira", color: "line-5", fare: 35, every: 10,
    stops: ["bellomonte", "mercedes", "chacao", "altamira"], minutes: [5, 9, 5] },
  { id: "l6", code: "606", name: "Antímano – La Hoyada", color: "line-6", fare: 30, every: 9,
    stops: ["antimano", "lapaz", "paraiso", "silencio", "hoyada"], minutes: [8, 7, 9, 4] },
];

export const TRANSFER_MINUTES = 8;

export const stopById = (id: string) => STOPS.find((s) => s.id === id)!;
export const lineById = (id: string) => LINES.find((l) => l.id === id)!;

export type Leg = { line: Line; from: string; to: string; stops: string[]; minutes: number };
export type Trip = { legs: Leg[]; minutes: number; fare: number; transfers: number };

/** Dijkstra sobre estados (parada, línea). Cambiar de línea cuesta TRANSFER_MINUTES. */
export function planTrip(from: string, to: string): Trip | null {
  if (from === to) return null;
  type State = { stop: string; line: string | null; cost: number; prev: State | null };
  const best = new Map<string, number>();
  const queue: State[] = [{ stop: from, line: null, cost: 0, prev: null }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift()!;
    const key = `${cur.stop}|${cur.line}`;
    if ((best.get(key) ?? Infinity) < cur.cost) continue;
    if (cur.stop === to) return buildTrip(cur);
    for (const line of LINES) {
      const i = line.stops.indexOf(cur.stop);
      if (i < 0) continue;
      const penalty = cur.line && cur.line !== line.id ? TRANSFER_MINUTES : 0;
      for (const dir of [1, -1]) {
        const j = i + dir;
        if (j < 0 || j >= line.stops.length) continue;
        const seg = line.minutes[dir === 1 ? i : j];
        const next: State = { stop: line.stops[j], line: line.id, cost: cur.cost + seg + penalty, prev: cur };
        const k = `${next.stop}|${next.line}`;
        if (next.cost < (best.get(k) ?? Infinity)) {
          best.set(k, next.cost);
          queue.push(next);
        }
      }
    }
  }
  return null;

  function buildTrip(end: State): Trip {
    const path: State[] = [];
    for (let s: State | null = end; s; s = s.prev) path.unshift(s);
    const legs: Leg[] = [];
    for (let i = 1; i < path.length; i++) {
      const s = path[i];
      const last = legs[legs.length - 1];
      const segMin = s.cost - path[i - 1].cost - (path[i - 1].line && path[i - 1].line !== s.line ? TRANSFER_MINUTES : 0);
      if (last && last.line.id === s.line) {
        last.stops.push(s.stop);
        last.to = s.stop;
        last.minutes += segMin;
      } else {
        legs.push({ line: lineById(s.line!), from: path[i - 1].stop, to: s.stop, stops: [path[i - 1].stop, s.stop], minutes: segMin });
      }
    }
    return {
      legs,
      minutes: end.cost,
      fare: legs.reduce((a, l) => a + l.line.fare, 0),
      transfers: legs.length - 1,
    };
  }
}

/** Minutos hasta la próxima camioneta de una línea en una parada (simulado, determinista). */
export function nextArrival(line: Line, stopId: string, now: Date) {
  const idx = Math.max(0, line.stops.indexOf(stopId));
  const mins = now.getHours() * 60 + now.getMinutes();
  const offset = (idx * 3 + line.code.charCodeAt(0)) % line.every;
  return (line.every - ((mins + offset) % line.every)) % line.every || line.every;
}
