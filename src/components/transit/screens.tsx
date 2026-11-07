import { useMemo, useState } from "react";
import { CreditCard, Plus, ArrowDownUp, Clock, MapPin, Repeat, Smartphone, Wallet, Navigation, AlertTriangle, CheckCircle2, Info, Bus, Footprints, Search, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LINES, STOPS, TRANSFER_MINUTES, nextArrival, planTrip, stopById, type Line, type Trip } from "@/lib/transit";
import { EMERGENCY_FARES } from "@/lib/wallet";

export type Alert = { id: number; level: "alto" | "medio" | "info"; title: string; body: string; time: Date; lineId?: string };
export type Payment = { id: number; label: string; amount: number; time: Date };

const fmtBs = (n: number) => `Bs ${n.toLocaleString("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtTime = (d: Date) => d.toLocaleTimeString("es-VE", { hour: "2-digit", minute: "2-digit" });

function LineBadge({ line }: { line: Line }) {
  return (
    <span className="inline-flex min-w-11 items-center justify-center rounded-lg px-2 py-1 font-display text-sm font-bold text-accent-foreground"
      style={{ background: `var(--${line.color})` }}>{line.code}</span>
  );
}

function StopSelect({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="h-12 rounded-2xl bg-card"><SelectValue placeholder={label} /></SelectTrigger>
      <SelectContent>
        {[...STOPS].sort((a, b) => a.name.localeCompare(b.name)).map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

/* ---------- Inicio ---------- */
export function HomeScreen({ status, onPlan, name, balance, onWallet }: { status: Record<string, Alert["level"] | undefined>; onPlan: () => void; name: string; balance: number; onWallet: () => void }) {
  const line = LINES.find((item) => item.id === "l1");
  if (!line) return null;
  return (
    <div className="space-y-6">
      <section className="pt-3">
        <p className="text-sm text-muted-foreground">Qué bueno verte por aquí</p>
        <h1 className="mt-1 break-words text-3xl font-extrabold">Hola, {name.split(" ")[0]} <span className="text-primary">✦</span></h1>
        <Button variant="outline" className="mt-6 h-16 w-full justify-start gap-3 bg-card px-4 text-base font-semibold shadow-card" onClick={onPlan}><Search className="text-primary" /> ¿A dónde vas hoy? <ArrowRight className="ml-auto" /></Button>
      </section>
      <section>
        <div className="mb-3 flex items-center justify-between"><h2 className="text-base font-bold">Tu camioneta más cercana</h2><MapPin className="size-4 text-primary" /></div>
        <article className="overflow-hidden rounded-lg border bg-card shadow-card">
          <div className="flex items-center gap-3 p-4"><div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground"><Bus /></div><div className="min-w-0 flex-1"><p className="text-xs font-bold text-muted-foreground">LÍNEA {line.code}</p><h3 className="mt-1 font-extrabold">Hacia Chacaíto</h3></div><span className="rounded-full bg-primary px-3 py-2 text-sm font-extrabold text-primary-foreground">4 min</span></div>
          <div className="flex items-center gap-2 border-t px-4 py-3 text-xs text-muted-foreground"><MapPin className="size-4 shrink-0" /> Parada de Petare <span className="ml-auto">{status[line.id] === "alto" ? "Posible retraso" : "Llegada de ejemplo"}</span></div>
          <Button variant="ghost" className="h-12 w-full justify-between rounded-none border-t px-4 text-primary" onClick={onPlan}>Ver ruta <ArrowRight /></Button>
        </article>
      </section>
      <Button variant="secondary" className="h-auto min-h-24 w-full justify-between whitespace-normal rounded-lg p-4 text-left shadow-card" onClick={onWallet}>
        <span><span className="flex items-center gap-2 text-xs font-medium text-secondary-foreground/70"><Wallet className="size-4" /> Tu saldo</span><span className="mt-2 block text-2xl font-extrabold">{fmtBs(balance)}</span></span><span className="flex items-center gap-1 text-xs font-bold text-accent">Recargar <ArrowRight /></span>
      </Button>
      <div className="flex items-center gap-3 border-t pt-4"><span className="flex size-10 items-center justify-center rounded-full bg-accent/25"><Navigation className="size-5" /></span><div><p className="text-sm font-bold">Caracas se mueve contigo.</p><p className="text-xs text-muted-foreground">Tu próxima parada está más cerca.</p></div></div>
    </div>
  );
}

/* ---------- Rutas ---------- */
export function PlanScreen({ onTrack }: { onTrack: (trip: Trip) => void }) {
  const [from, setFrom] = useState("petare");
  const [to, setTo] = useState("silencio");
  const trip = useMemo(() => planTrip(from, to), [from, to]);
  const now = new Date();
  let clock = now.getTime();

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-extrabold">¿Cómo llego?</h1>
      <div className="relative space-y-2 border-b pb-5">
        <Label className="text-muted-foreground">Desde</Label>
        <StopSelect value={from} onChange={setFrom} label="Origen" />
        <Label className="text-muted-foreground">Hasta</Label>
        <StopSelect value={to} onChange={setTo} label="Destino" />
        <Button size="icon" variant="default" aria-label="Invertir" className="absolute right-6 top-[42%] rounded-full shadow-card"
          onClick={() => { setFrom(to); setTo(from); }}><ArrowDownUp /></Button>
      </div>

      {!trip ? (
        <p className="rounded-2xl bg-muted p-4 text-center text-muted-foreground">Elige un origen y destino distintos.</p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[[`${trip.minutes} min`, "Duración"], [String(trip.transfers), trip.transfers === 1 ? "Transbordo" : "Transbordos"], [fmtBs(trip.fare), "Pasaje"]].map(([v, k]) => (
              <div key={k} className="rounded-2xl bg-card p-3 shadow-card">
                <p className="font-display text-lg font-extrabold">{v}</p>
                <p className="text-xs text-muted-foreground">{k}</p>
              </div>
            ))}
          </div>
          <Button size="lg" className="h-14 w-full rounded-2xl text-base" onClick={() => onTrack(trip)}>
            <Navigation /> Seguir en vivo
          </Button>
          <ol className="trip-timeline">
            <li className="flex gap-3"><span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted"><Footprints className="size-5" /></span><div className="pt-1"><p className="font-bold">Camina a la parada</p><p className="text-sm text-muted-foreground">{stopById(from).name} · 3 min de ejemplo</p></div></li>
            {trip.legs.map((leg, i) => {
              const wait = nextArrival(leg.line, leg.from, new Date(clock));
              clock += (wait + leg.minutes + (i > 0 ? TRANSFER_MINUTES : 0)) * 60000;
              return <div key={i} className="contents">
                {i > 0 && <li className="flex gap-3"><span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent/25"><Repeat className="size-5" /></span><div className="pt-1"><p className="font-bold">Transbordo en {stopById(leg.from).name}</p><p className="text-sm text-muted-foreground">Cambio a línea {leg.line.code} · {TRANSFER_MINUTES} min</p></div></li>}
                <li className="flex gap-3"><span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted"><MapPin className="size-5" /></span><div className="pt-1"><p className="font-bold">Espera en {stopById(leg.from).name}</p><p className="text-sm text-muted-foreground">Próxima camioneta · {wait} min</p></div></li>
                <li className="flex gap-3"><span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"><Bus className="size-5" /></span><div className="min-w-0 flex-1 rounded-lg border bg-card p-3"><p className="font-bold">Camioneta {leg.line.code}</p><p className="mt-1 text-sm">{stopById(leg.from).name} → {stopById(leg.to).name}</p><p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><Clock className="size-4" /> {leg.minutes} min · {leg.stops.length - 1} paradas · {fmtBs(leg.line.fare)}</p></div></li>
              </div>;
            })}
            <li className="flex gap-3"><span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-success text-success-foreground"><CheckCircle2 className="size-5" /></span><div className="pt-1"><p className="font-bold">Llegas a {stopById(to).name}</p><p className="text-sm text-muted-foreground">Llegada estimada · {fmtTime(new Date(clock))}</p></div></li>
          </ol>
        </>
      )}
    </div>
  );
}

/* ---------- Pagar ---------- */
export function PayScreen({ balance, emergencyUsed, emergencyEnabled, onEmergency, history, onTopUp }: {
  balance: number; emergencyUsed: number; emergencyEnabled: boolean; onEmergency: (v: boolean) => void; history: Payment[]; onTopUp: (amount: number, ref: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("200");
  const [phone, setPhone] = useState("");
  const [ref, setRef] = useState("");
  const [bank, setBank] = useState("0102");
  const [auto, setAuto] = useState(false);

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-secondary p-5 text-secondary-foreground shadow-card">
        <p className="flex items-center gap-2 text-sm opacity-70"><Wallet className="size-4" /> {balance < 0 ? "Saldo en negativo" : "Saldo disponible"}</p>
        <p className="mt-1 font-display text-4xl font-extrabold">{fmtBs(balance)}</p>
        <Button className="mt-4 h-12 w-full rounded-2xl" onClick={() => setOpen((o) => !o)}><Plus /> Recargar</Button>
      </div>

      {open && (
        <form className="space-y-3 rounded-3xl bg-card p-5 shadow-card"
          onSubmit={(e) => {
            e.preventDefault();
            const n = Number(amount.replace(",", "."));
            if (!Number.isFinite(n) || n <= 0) { toast.error("Monto inválido"); return; }
            if (!/^04\d{9}$/.test(phone)) { toast.error("Teléfono inválido (ej. 04141234567)"); return; }
            if (!/^\d{4,}$/.test(ref)) { toast.error("La referencia debe tener 4 o más dígitos"); return; }
            onTopUp(n, ref);
            setRef(""); setOpen(false);
          }}>
          <h2 className="font-bold">Recarga por Pago Móvil</h2>
          <div className="rounded-2xl bg-muted p-3 text-sm">
            <p className="flex items-center gap-2 font-semibold"><Smartphone className="size-4" /> Paga a Venekan C.A.</p>
            <p className="text-muted-foreground">Datos de ejemplo · Banco de Venezuela (0102) · J-12345678-9 · 0414-000-0000</p>
          </div>
          <div className="space-y-1"><Label>Tu banco</Label>
            <Select value={bank} onValueChange={setBank}>
              <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
              <SelectContent>
                {([["0102", "Banco de Venezuela"], ["0134", "Banesco"], ["0105", "Mercantil"], ["0108", "Provincial"], ["0191", "BNC"]] as const).map(([c, n]) => <SelectItem key={c} value={c}>{c} · {n}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1"><Label htmlFor="phone">Teléfono emisor</Label><Input id="phone" inputMode="numeric" placeholder="04141234567" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1"><Label htmlFor="amt">Monto (Bs)</Label><Input id="amt" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
            <div className="space-y-1"><Label htmlFor="ref">Referencia</Label><Input id="ref" inputMode="numeric" placeholder="123456" value={ref} onChange={(e) => setRef(e.target.value.replace(/\D/g, ""))} /></div>
          </div>
          <Button type="submit" size="lg" className="w-full rounded-2xl">Confirmar recarga</Button>
        </form>
      )}

      <section className="space-y-3 rounded-3xl bg-card p-5 shadow-card">
        <div className="flex items-center justify-between gap-3">
          <div><h2 className="font-bold">Crédito de emergencia</h2><p className="text-sm text-muted-foreground">Quedar en negativo hasta {EMERGENCY_FARES} pasajes</p></div>
          <Switch aria-label="Crédito de emergencia" checked={emergencyEnabled} onCheckedChange={onEmergency} />
        </div>
        {emergencyEnabled && <p className="text-sm">{Math.max(0, EMERGENCY_FARES - emergencyUsed).toLocaleString("es-VE", { maximumFractionDigits: 2 })} de {EMERGENCY_FARES} pasajes disponibles</p>}
        {balance < 0 && <p className="text-sm text-destructive">Deuda pendiente: {fmtBs(-balance)}. Tu próxima recarga cancela primero esta deuda.</p>}
      </section>

      <section className="space-y-3 rounded-3xl bg-card p-5 shadow-card">
        <div className="flex items-center justify-between gap-3">
          <div><h2 className="font-bold">Recarga automática</h2><p className="text-sm text-muted-foreground">Recarga Bs 200 cuando bajes de Bs 50</p></div>
          <Switch aria-label="Recarga automática" checked={auto} onCheckedChange={setAuto} />
        </div>
        {auto && <div className="flex items-center gap-3 rounded-2xl bg-muted p-3 text-sm"><CreditCard className="size-5 text-primary" /><div><p className="font-semibold">Tarjeta de respaldo •••• 4821</p><p className="text-xs text-muted-foreground">Ejemplo · no se hará ningún cobro real</p></div></div>}
      </section>

      <section>
        <h2 className="mb-2 text-lg font-bold">Movimientos</h2>
        <ul className="divide-y rounded-2xl bg-card shadow-card">
          {history.length === 0 && <li className="p-4 text-sm text-muted-foreground">Aún no hay movimientos.</li>}
          {history.map((p) => (
            <li key={p.id} className="flex items-center justify-between p-4 text-sm">
              <div><p className="font-semibold">{p.label}</p><p className="text-xs text-muted-foreground">{fmtTime(p.time)}</p></div>
              <span className={`font-display font-bold ${p.amount > 0 ? "text-success" : ""}`}>{p.amount > 0 ? "+" : ""}{fmtBs(p.amount)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/* ---------- Avisos ---------- */
export function AlertsScreen({ alerts }: { alerts: Alert[] }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold">Tráfico en vivo</h1>
        <span className="flex items-center gap-2 rounded-full bg-card px-3 py-1 text-xs font-semibold shadow-card">
          <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-success" /><span className="relative inline-flex size-2 rounded-full bg-success" /></span>
          En vivo
        </span>
      </div>
      {alerts.map((a) => {
        const Icon = a.level === "info" ? Info : AlertTriangle;
        const line = a.lineId ? LINES.find((l) => l.id === a.lineId) : undefined;
        return (
          <article key={a.id} className="flex gap-3 rounded-2xl bg-card p-4 shadow-card">
            <Icon className={`mt-0.5 size-5 shrink-0 ${a.level === "alto" ? "text-destructive" : a.level === "medio" ? "text-warning" : "text-line-2"}`} />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                {line && <LineBadge line={line} />}
                <p className="font-semibold">{a.title}</p>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{a.body}</p>
              <p className="mt-1 text-xs text-muted-foreground">{fmtTime(a.time)}</p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
