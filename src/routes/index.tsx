import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Bell, Home, Navigation, Route as RouteIcon, Wallet } from "lucide-react";
import { toast } from "sonner";
import { LINES, type Line, type Trip } from "@/lib/transit";
import { LiveScreen } from "@/components/transit/LiveScreen";
import { AlertsScreen, HomeScreen, PayScreen, PlanScreen, type Alert, type Payment } from "@/components/transit/screens";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vámonos — Camionetas de Caracas en tu móvil" },
      { name: "description", content: "Pregunta cómo llegar, qué camioneta agarrar y dónde transbordar. Paga con QR o Pago Móvil y recibe avisos de tráfico en vivo." },
      { property: "og:title", content: "Vámonos — Camionetas de Caracas en tu móvil" },
      { property: "og:description", content: "Rutas, horarios de llegada, pago con QR y tráfico en vivo en Caracas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: App,
});

const PLACES = ["la Av. Francisco de Miranda", "la Autopista Francisco Fajardo", "la Av. Urdaneta", "la Av. Libertador", "el Distribuidor La Araña", "la Av. Sucre de Catia", "la Av. Intercomunal de El Valle", "la redoma de Petare"];
const TEMPLATES: Array<(p: string) => Pick<Alert, "level" | "title" | "body">> = [
  (p) => ({ level: "alto", title: "Tráfico pesado", body: `Cola fuerte en ${p}. Calcula unos 15 min de retraso.` }),
  (p) => ({ level: "medio", title: "Tráfico moderado", body: `Circulación lenta en ${p}.` }),
  (p) => ({ level: "alto", title: "Choque reportado", body: `Accidente en ${p}. Las camionetas se están desviando.` }),
  (p) => ({ level: "info", title: "Vía despejada", body: `Ya fluye el tráfico en ${p}.` }),
  (p) => ({ level: "medio", title: "Lluvia en la zona", body: `Está lloviendo cerca de ${p}, maneja la paciencia.` }),
];

let uid = 1;
function makeAlert(): Alert {
  const line = LINES[Math.floor(Math.random() * LINES.length)]!;
  const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]!;
  const t = pick(TEMPLATES)(pick(PLACES));
  return { id: uid++, time: new Date(), lineId: line.id, ...t };
}

type Tab = "inicio" | "rutas" | "vivo" | "pagar" | "avisos";

function App() {
  const [tab, setTab] = useState<Tab>("inicio");
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [unread, setUnread] = useState(0);
  const [balance, setBalance] = useState(150);
  const [history, setHistory] = useState<Payment[]>([]);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [mounted, setMounted] = useState(false);
  const tabRef = useRef(tab);
  tabRef.current = tab;

  useEffect(() => {
    setMounted(true);
    setAlerts([makeAlert(), makeAlert(), makeAlert()]);
    const id = setInterval(() => {
      const a = makeAlert();
      setAlerts((prev) => [a, ...prev].slice(0, 30));
      if (tabRef.current !== "avisos") setUnread((u) => u + 1);
      const line = LINES.find((l) => l.id === a.lineId);
      const msg = `${line ? `Ruta ${line.code} · ` : ""}${a.title}`;
      if (a.level === "alto") toast.error(msg, { description: a.body });
      else if (a.level === "medio") toast.warning(msg, { description: a.body });
      else toast.info(msg, { description: a.body });
    }, 20000);
    return () => clearInterval(id);
  }, []);

  // estado de tráfico por línea = último aviso de esa línea
  const status: Record<string, Alert["level"] | undefined> = {};
  for (const a of [...alerts].reverse()) if (a.lineId) status[a.lineId] = a.level === "info" ? undefined : a.level;

  const nav: Array<[Tab, string, typeof Home]> = [["inicio", "Inicio", Home], ["rutas", "Rutas", RouteIcon], ["vivo", "En vivo", Navigation], ["pagar", "Saldo", Wallet], ["avisos", "Avisos", Bell]];

  // Horarios y saldo dependen de la hora local: se muestran solo en el navegador.
  if (!mounted) return <div className="min-h-screen bg-background" />;

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-background">
      <header className="flex items-center justify-between px-5 pb-2 pt-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Caracas</p>
          <p className="font-display text-2xl font-extrabold">Vámonos<span className="text-primary">.</span></p>
        </div>
        <button onClick={() => setTab("pagar")} className="rounded-full bg-secondary px-4 py-2 font-display text-sm font-bold text-secondary-foreground">
          Bs {balance.toFixed(2)}
        </button>
      </header>

      <main className="flex-1 px-5 pb-28 pt-2">
        {tab === "inicio" && <HomeScreen status={status} onPlan={() => setTab("rutas")} />}
        {tab === "rutas" && <PlanScreen onTrack={(t) => { setTrip(t); setTab("vivo"); }} />}
        {tab === "vivo" && (
          <LiveScreen key={trip ? JSON.stringify(trip.legs.map((l) => l.from + l.to)) : "none"} trip={trip} balance={balance}
            onPlan={() => setTab("rutas")} onTopUp={() => setTab("pagar")}
            onDone={() => { setTrip(null); setTab("inicio"); }}
            onPay={(l: Line) => {
              setBalance((b) => b - l.fare);
              setHistory((h) => [{ id: uid++, label: `Pasaje ruta ${l.code}`, amount: -l.fare, time: new Date() }, ...h]);
              toast.success(`¡Pasaje pagado! Ruta ${l.code}`, { description: "Buen viaje 🚌" });
            }} />
        )}
        {tab === "pagar" && (
          <PayScreen balance={balance} history={history}
            onTopUp={(n, ref) => {
              setBalance((b) => b + n);
              setHistory((h) => [{ id: uid++, label: `Recarga Pago Móvil · Ref ${ref}`, amount: n, time: new Date() }, ...h]);
              toast.success("Recarga confirmada", { description: `Se sumaron Bs ${n.toFixed(2)} a tu saldo` });
            }} />
        )}
        {tab === "avisos" && <AlertsScreen alerts={alerts} />}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-10 mx-auto max-w-md px-4 pb-4">
        <div className="grid grid-cols-5 rounded-3xl bg-secondary p-2 shadow-card">
          {nav.map(([id, label, Icon]) => (
            <button key={id} onClick={() => { setTab(id); if (id === "avisos") setUnread(0); }}
              className={`relative flex flex-col items-center gap-0.5 rounded-2xl py-2 text-xs font-semibold transition-colors ${tab === id ? "bg-primary text-primary-foreground" : "text-secondary-foreground/70"}`}>
              <Icon className="size-5" />
              {label}
              {id === "avisos" && unread > 0 && (
                <span className="absolute right-2 top-1 flex size-5 items-center justify-center rounded-full bg-accent text-[10px] text-accent-foreground">{unread}</span>
              )}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
