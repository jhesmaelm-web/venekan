import { useMemo, useState } from "react";
import { ArrowDownUp, Bus, Clock, MapPin, Repeat, Smartphone, Wallet, QrCode, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LINES, STOPS, nextArrival, planTrip, stopById, type Line } from "@/lib/transit";
import { TransitMap } from "./TransitMap";
import { FakeQr } from "./FakeQr";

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
export function HomeScreen({ status, onPlan }: { status: Record<string, Alert["level"] | undefined>; onPlan: () => void }) {
  const [stop, setStop] = useState("chacaito");
  const now = new Date();
  const lines = LINES.filter((l) => l.stops.includes(stop));
  return (
    <div className="space-y-5">
      <TransitMap focusStop={stop} />
      <button onClick={onPlan} className="flex w-full items-center gap-3 rounded-2xl bg-card p-4 text-left shadow-card">
        <MapPin className="text-accent" />
        <span className="flex-1 font-semibold">¿A dónde vas hoy?</span>
        <span className="text-sm text-muted-foreground">Planificar</span>
      </button>
      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <h2 className="text-xl font-bold">Próximas camionetas</h2>
          <div className="w-44"><StopSelect value={stop} onChange={setStop} label="Parada" /></div>
        </div>
        {lines.map((l) => {
          const m = nextArrival(l, stop, now);
          const st = status[l.id];
          return (
            <div key={l.id} className="flex items-center gap-3 rounded-2xl bg-card p-4 shadow-card">
              <LineBadge line={l} />
              <div className="flex-1">
                <p className="font-semibold leading-tight">{l.name}</p>
                <p className={`text-xs ${st === "alto" ? "text-destructive" : st === "medio" ? "text-warning" : "text-success"}`}>
                  {st === "alto" ? "Tráfico pesado · posible retraso" : st === "medio" ? "Tráfico moderado" : "Tráfico fluido"}
                </p>
              </div>
              <div className="text-right">
                <p className="font-display text-2xl font-extrabold leading-none">{m}<span className="text-sm font-semibold"> min</span></p>
                <p className="text-xs text-muted-foreground">{fmtTime(new Date(now.getTime() + m * 60000))}</p>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}

/* ---------- Rutas ---------- */
export function PlanScreen({ onPay }: { onPay: (line: Line) => void }) {
  const [from, setFrom] = useState("petare");
  const [to, setTo] = useState("silencio");
  const trip = useMemo(() => planTrip(from, to), [from, to]);
  const now = new Date();
  let clock = now.getTime();

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-extrabold">¿Cómo llego?</h1>
      <div className="relative space-y-2 rounded-3xl bg-secondary p-4">
        <Label className="text-secondary-foreground/70">Desde</Label>
        <StopSelect value={from} onChange={setFrom} label="Origen" />
        <Label className="text-secondary-foreground/70">Hasta</Label>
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
          <TransitMap trip={trip} />
          <ol className="space-y-3">
            {trip.legs.map((leg, i) => {
              const wait = nextArrival(leg.line, leg.from, new Date(clock));
              const depart = new Date(clock + wait * 60000);
              clock = depart.getTime() + leg.minutes * 60000;
              return (
                <li key={i} className="space-y-2">
                  {i > 0 && (
                    <div className="flex items-center gap-2 px-2 text-sm font-semibold text-accent">
                      <Repeat className="size-4" /> Transborda en {stopById(leg.from).name}
                    </div>
                  )}
                  <div className="rounded-2xl bg-card p-4 shadow-card">
                    <div className="flex items-center gap-3">
                      <LineBadge line={leg.line} />
                      <div className="flex-1">
                        <p className="font-semibold">Agarra la camioneta {leg.line.code}</p>
                        <p className="text-xs text-muted-foreground">Dirección {stopById(leg.to).name}</p>
                      </div>
                      <Button size="sm" onClick={() => onPay(leg.line)}><QrCode /> Pagar</Button>
                    </div>
                    <div className="mt-3 flex items-center gap-4 text-sm">
                      <span className="flex items-center gap-1"><Clock className="size-4 text-muted-foreground" /> Pasa {fmtTime(depart)} ({wait} min)</span>
                      <span className="text-muted-foreground">{leg.stops.length - 1} paradas · {leg.minutes} min</span>
                    </div>
                    <p className="mt-2 text-sm">
                      <b>{stopById(leg.from).name}</b> → <b>{stopById(leg.to).name}</b>
                    </p>
                  </div>
                </li>
              );
            })}
            <li className="flex items-center gap-2 px-2 font-semibold text-success">
              <CheckCircle2 className="size-5" /> Llegas a {stopById(to).name} a las {fmtTime(new Date(clock))}
            </li>
          </ol>
        </>
      )}
    </div>
  );
}

/* ---------- Pagar ---------- */
export function PayScreen({ balance, history, payLine, onPaid, onTopUp, setPayLine }: {
  balance: number; history: Payment[]; payLine: Line; setPayLine: (l: Line) => void;
  onPaid: (l: Line) => void; onTopUp: (amount: number, ref: string) => void;
}) {
  const [mode, setMode] = useState<"qr" | "recarga">("qr");
  const [amount, setAmount] = useState("200");
  const [phone, setPhone] = useState("");
  const [ref, setRef] = useState("");
  const [bank, setBank] = useState("0102");
  const code = `VAMONOS-${payLine.code}-${Math.floor(Date.now() / 30000)}`;

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-secondary p-5 text-secondary-foreground shadow-card">
        <p className="flex items-center gap-2 text-sm opacity-70"><Wallet className="size-4" /> Saldo disponible</p>
        <p className="mt-1 font-display text-4xl font-extrabold">{fmtBs(balance)}</p>
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-muted p-1">
        {(["qr", "recarga"] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)}
            className={`rounded-xl py-2 text-sm font-semibold ${mode === m ? "bg-card shadow-card" : "text-muted-foreground"}`}>
            {m === "qr" ? "Pagar con QR" : "Recargar (Pago Móvil)"}
          </button>
        ))}
      </div>

      {mode === "qr" ? (
        <div className="space-y-4 rounded-3xl bg-card p-5 text-center shadow-card">
          <Select value={payLine.id} onValueChange={(v) => setPayLine(LINES.find((l) => l.id === v)!)}>
            <SelectTrigger className="h-12 rounded-2xl"><SelectValue /></SelectTrigger>
            <SelectContent>{LINES.map((l) => <SelectItem key={l.id} value={l.id}>{l.code} · {l.name} — {fmtBs(l.fare)}</SelectItem>)}</SelectContent>
          </Select>
          <div className="flex justify-center"><FakeQr value={code} size={210} /></div>
          <p className="text-sm text-muted-foreground">Muéstrale este código al chofer al subir. Se renueva cada 30 s.</p>
          <Button size="lg" className="w-full rounded-2xl" disabled={balance < payLine.fare} onClick={() => onPaid(payLine)}>
            <Bus /> Simular escaneo · {fmtBs(payLine.fare)}
          </Button>
          {balance < payLine.fare && <p className="text-sm text-destructive">Saldo insuficiente, recarga con Pago Móvil.</p>}
        </div>
      ) : (
        <form className="space-y-3 rounded-3xl bg-card p-5 shadow-card"
          onSubmit={(e) => {
            e.preventDefault();
            const n = Number(amount);
            if (!n || n <= 0) { toast.error("Monto inválido"); return; }
            if (!/^04\d{9}$/.test(phone)) { toast.error("Teléfono inválido (ej. 04141234567)"); return; }
            if (ref.length < 4) { toast.error("Coloca la referencia del pago"); return; }
            onTopUp(n, ref);
            setRef("");
          }}>
          <div className="rounded-2xl bg-muted p-3 text-sm">
            <p className="flex items-center gap-2 font-semibold"><Smartphone className="size-4" /> Paga a Vámonos C.A.</p>
            <p className="text-muted-foreground">Banco de Venezuela (0102) · J-12345678-9 · 0414-000-0000</p>
          </div>
          <div className="space-y-1"><Label>Tu banco</Label>
            <Select value={bank} onValueChange={setBank}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {([["0102", "Banco de Venezuela"], ["0134", "Banesco"], ["0105", "Mercantil"], ["0108", "Provincial"], ["0191", "BNC"]] as const).map(([c, n]) => <SelectItem key={c} value={c}>{c} · {n}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1"><Label htmlFor="phone">Teléfono emisor</Label><Input id="phone" inputMode="numeric" placeholder="04141234567" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1"><Label htmlFor="amt">Monto (Bs)</Label><Input id="amt" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
            <div className="space-y-1"><Label htmlFor="ref">Referencia</Label><Input id="ref" inputMode="numeric" placeholder="123456" value={ref} onChange={(e) => setRef(e.target.value)} /></div>
          </div>
          <Button type="submit" size="lg" className="w-full rounded-2xl">Confirmar recarga</Button>
        </form>
      )}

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
