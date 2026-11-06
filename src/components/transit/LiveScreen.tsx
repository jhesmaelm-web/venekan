import { useEffect, useState } from "react";
import { Bus, CheckCircle2, MapPin, Navigation, Repeat, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { nextArrival, stopById, type Line, type Trip } from "@/lib/transit";
import { TransitMap, pointAlong } from "./TransitMap";
import { TapPayment } from "./TapPayment";
import type { WalletState } from "@/lib/wallet";

// 1 segundo real = 10 segundos simulados, para que la demo no tarde minutos reales.
const SPEED = 10;
const DRIVERS = ["José Rodríguez", "Carmen Pérez", "Luis Hernández", "Yusmary González", "Pedro Blanco"];

type Phase = "esperando" | "llego" | "pagar" | "abordo" | "fin";

const fmtBs = (n: number) => `Bs ${n.toFixed(2).replace(".", ",")}`;

function approachPath(line: Line, from: string) {
  const i = line.stops.indexOf(from);
  const j = i > 0 ? i - 1 : i + 1;
  return [line.stops[j] ?? from, from];
}

export function LiveScreen({ trip, wallet, onPay, onTopUp, onPlan, onDone }: {
  trip: Trip | null; wallet: WalletState; onPay: (l: Line, count: number) => boolean; onTopUp: () => void; onPlan: () => void; onDone: () => void;
}) {
  const [legIdx, setLegIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>("esperando");
  const [total, setTotal] = useState(60);
  const [elapsed, setElapsed] = useState(0);

  const leg = trip?.legs[legIdx];

  // Al empezar cada tramo, calcula cuánto falta para que llegue la camioneta.
  useEffect(() => {
    if (!leg) return;
    setPhase("esperando");
    setElapsed(0);
    setTotal(nextArrival(leg.line, leg.from, new Date()) * 60);
  }, [trip, legIdx]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (phase !== "esperando" && phase !== "abordo") return;
    const id = setInterval(() => setElapsed((e) => e + SPEED), 1000);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase === "esperando" && elapsed >= total) setPhase("llego");
    if (phase === "abordo" && leg && elapsed >= leg.minutes * 60) {
      if (trip && legIdx < trip.legs.length - 1) setLegIdx((i) => i + 1);
      else setPhase("fin");
    }
  }, [elapsed]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!trip || !leg) {
    return (
      <div className="flex flex-col items-center gap-4 pt-16 text-center">
        <div className="rounded-full bg-primary p-5 text-primary-foreground"><Navigation className="size-8" /></div>
        <h1 className="text-2xl font-extrabold">No tienes un viaje activo</h1>
        <p className="max-w-xs text-muted-foreground">Busca tu ruta y toca "Seguir en vivo" para ver tu camioneta acercándose.</p>
        <Button size="lg" className="rounded-2xl" onClick={onPlan}>Buscar ruta</Button>
      </div>
    );
  }

  const driver = DRIVERS[(leg.line.code.charCodeAt(0) + legIdx) % DRIVERS.length] ?? DRIVERS[0];
  const plate = `AB${leg.line.code}CD`;
  let vehicle = null;
  if (phase === "esperando") vehicle = pointAlong(approachPath(leg.line, leg.from), Math.min(1, elapsed / total));
  else if (phase === "llego" || phase === "pagar") vehicle = stopById(leg.from);
  else if (phase === "abordo") vehicle = pointAlong(leg.stops, Math.min(1, elapsed / (leg.minutes * 60)));
  else vehicle = stopById(leg.to);

  const remaining = Math.max(0, Math.ceil((total - elapsed) / 60));
  const rideLeft = Math.max(0, Math.ceil((leg.minutes * 60 - elapsed) / 60));
  const finalStop = trip.legs.at(-1)?.to ?? leg.to;
  const progress = Math.min(1, elapsed / (leg.minutes * 60));
  const nextStopId = phase === "abordo" ? leg.stops[Math.min(leg.stops.length - 1, Math.floor(progress * (leg.stops.length - 1)) + 1)] ?? leg.to : leg.from;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between"><h1 className="text-2xl font-extrabold">Tu viaje en vivo</h1><span className="text-xs font-bold text-primary">DEMO</span></div>
      <TransitMap className="rounded-b-none" trip={trip} vehicle={vehicle} focusStop={phase === "esperando" ? leg.from : undefined} />

      <div className="relative space-y-4 rounded-b-lg border-x border-b bg-card p-4">
        <div className="mx-auto h-1 w-9 rounded-full bg-border" />
        {phase !== "fin" && <div className="flex items-center justify-between gap-3 border-b pb-3"><div className="min-w-0"><p className="text-xs font-bold text-primary">LÍNEA {leg.line.code}</p><p className="mt-1 text-sm font-semibold">Próxima parada: {stopById(nextStopId).name}</p></div><span className="shrink-0 rounded-full bg-primary px-3 py-2 text-sm font-bold text-primary-foreground">{phase === "abordo" ? rideLeft : remaining} min</span></div>}
        {trip.legs.length > 1 && (
          <p className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <Repeat className="size-4" /> Tramo {legIdx + 1} de {trip.legs.length}
          </p>
        )}

        {phase === "esperando" && (
          <>
            <div>
              <p className="text-sm text-muted-foreground">Tu camioneta llega en</p>
              <p className="font-display text-5xl font-extrabold">{remaining} <span className="text-xl">min</span></p>
              <p className="mt-1 flex items-center gap-1 text-sm"><MapPin className="size-4 text-accent" /> Espérala en <b>{stopById(leg.from).name}</b></p>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary transition-all duration-1000" style={{ width: `${Math.min(100, (elapsed / total) * 100)}%` }} />
            </div>
          </>
        )}

        {phase === "llego" && (
          <div>
            <p className="font-display text-3xl font-extrabold">¡Llegó tu camioneta!</p>
            <p className="text-muted-foreground">Está en {stopById(leg.from).name}. Súbete y paga a bordo.</p>
          </div>
        )}

        {phase === "abordo" && (
          <div>
            <p className="text-sm text-muted-foreground">Vas a bordo · llegas en</p>
            <p className="font-display text-5xl font-extrabold">{rideLeft} <span className="text-xl">min</span></p>
            <p className="mt-1 text-sm">
              Bájate en <b>{stopById(leg.to).name}</b>
               {legIdx < trip.legs.length - 1 && <> y transborda a la <b>{trip.legs[legIdx + 1]?.line.code}</b></>}
            </p>
          </div>
        )}

        {phase === "fin" && (
          <div className="flex items-center gap-3">
            <CheckCircle2 className="size-10 text-success" />
            <div>
              <p className="font-display text-2xl font-extrabold">Llegaste a {stopById(finalStop).name}</p>
              <p className="text-muted-foreground">¡Buen viaje!</p>
            </div>
          </div>
        )}

        {phase !== "fin" && (
          <div className="flex items-center gap-3 rounded-2xl bg-muted p-3">
            <div className="flex size-12 items-center justify-center rounded-xl text-accent-foreground" style={{ background: `var(--${leg.line.color})` }}>
              <Bus />
            </div>
            <div className="flex-1">
              <p className="font-semibold">Ruta {leg.line.code} · {leg.line.name}</p>
              <p className="flex items-center gap-1 text-xs text-muted-foreground">{driver} · <Star className="size-3 fill-current text-primary" /> 4.8 · Placa {plate}</p>
            </div>
          </div>
        )}

        {phase === "llego" && (
          <Button size="lg" className="w-full rounded-2xl" onClick={() => setPhase("pagar")}>Ya me monté · pagar pasaje</Button>
        )}

        {phase === "pagar" && (
          <TapPayment key={legIdx} wallet={wallet} fare={leg.line.fare} code={leg.line.code}
            onPay={(count) => onPay(leg.line, count)} onTopUp={onTopUp}
            onContinue={() => { setElapsed(0); setPhase("abordo"); }} />
        )}

        {phase === "fin" ? (
          <Button size="lg" className="w-full rounded-2xl" onClick={onDone}>Terminar viaje</Button>
        ) : (
          <Button variant="link" onClick={onDone} className="w-full text-sm text-muted-foreground">Cancelar viaje</Button>
        )}
      </div>
    </div>
  );
}
