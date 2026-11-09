import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Bell, Home, Navigation, Route as RouteIcon, Wallet } from "lucide-react";
import { toast } from "sonner";
import { LINES, type Line, type Trip } from "@/lib/transit";
import { LiveScreen } from "@/components/transit/LiveScreen";
import { AlertsScreen, HomeScreen, PayScreen, PlanScreen, type Alert, type Payment } from "@/components/transit/screens";
import { Button } from "@/components/ui/button";
import { PassengerWelcome } from "@/components/transit/PassengerWelcome";
import { DEMO_WELCOME_KEY, isReturningPassenger } from "@/lib/passenger-demo";
import { chargeFares, topUpWallet, type WalletState } from "@/lib/wallet";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Venekan — Transporte público en Caracas" },
      { name: "description", content: "Planifica tus rutas y transbordos en Caracas. Prueba Tap & Go a bordo, saldo digital y recargas por Pago Móvil en la demo de Venekan." },
      { property: "og:title", content: "Venekan — Transporte público en Caracas" },
      { property: "og:description", content: "Demo de rutas, horarios de llegada y pago Tap & Go a bordo de las camionetas de Caracas." },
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
  const line = LINES[Math.floor(Math.random() * LINES.length)] ?? LINES[0];
  const template = TEMPLATES[Math.floor(Math.random() * TEMPLATES.length)];
  if (!line || !template) throw new Error("Faltan datos de ejemplo");
  const t = template(PLACES[Math.floor(Math.random() * PLACES.length)] ?? "Caracas");
  return { id: uid++, time: new Date(), lineId: line.id, ...t };
}

type Tab = "inicio" | "rutas" | "vivo" | "pagar" | "avisos";

function App() {
  const [tab, setTab] = useState<Tab>("inicio");
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [wallet, setWallet] = useState<WalletState>({ balance: 150, emergencyUsed: 0 });
  const walletRef = useRef(wallet);
  const balance = wallet.balance;
  const [history, setHistory] = useState<Payment[]>([]);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [welcomed, setWelcomed] = useState(false);
  const [name, setName] = useState("Viajero");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    try { setWelcomed(isReturningPassenger(localStorage.getItem(DEMO_WELCOME_KEY))); } catch { /* Continúa sin almacenamiento. */ }
    setMounted(true);
    setAlerts([makeAlert(), makeAlert(), makeAlert()].map((a) => ({ ...a, title: `Ejemplo · ${a.title}` })));
  }, []);

  // estado de tráfico por línea = último aviso de esa línea
  const status: Record<string, Alert["level"] | undefined> = {};
  for (const a of [...alerts].reverse()) if (a.lineId) status[a.lineId] = a.level === "info" ? undefined : a.level;

  const nav: Array<[Tab, string, typeof Home]> = [["inicio", "Inicio", Home], ["rutas", "Rutas", RouteIcon], ["vivo", "En vivo", Navigation], ["pagar", "Saldo", Wallet], ["avisos", "Avisos", Bell]];

  // Horarios y saldo dependen de la hora local: se muestran solo en el navegador.
  if (!mounted) return <div className="min-h-screen bg-background" />;

  if (!welcomed) return <div className="mx-auto max-w-[390px]"><PassengerWelcome onComplete={(passengerName) => { setName(passengerName.trim()); setWelcomed(true); try { localStorage.setItem(DEMO_WELCOME_KEY, "yes"); } catch { /* La demo funciona sin almacenamiento. */ } }} /></div>;

  return (
    <div className="mx-auto flex min-h-screen max-w-[390px] flex-col bg-background">
      <header className="flex items-center justify-between px-5 pb-2 pt-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Caracas</p>
          <p className="font-display text-2xl font-extrabold lowercase">venekan<span className="text-accent">.</span></p>
        </div>
        <Button variant="secondary" onClick={() => setTab("pagar")} className="rounded-full bg-secondary px-4 py-2 font-display text-sm font-bold text-secondary-foreground">
          Bs {balance.toFixed(2)}
        </Button>
      </header>
      <Link to="/chofer" className="mx-5 mb-2 text-right text-xs font-semibold text-primary underline">Modo chofer (demo)</Link>

      <p className="mx-5 mb-1 rounded-full bg-accent/25 px-4 py-1.5 text-center text-xs font-bold text-accent-foreground">
        DEMO · rutas, horarios y avisos son de ejemplo
      </p>

      <main className="flex-1 px-5 pb-28 pt-2">
        {tab === "inicio" && <HomeScreen status={status} name={name} balance={balance} onWallet={() => setTab("pagar")} onPlan={() => setTab("rutas")} />}
        {tab === "rutas" && <PlanScreen onTrack={(t) => { setTrip(t); setTab("vivo"); }} />}
        {(tab === "vivo" || trip) && (
          <div hidden={tab !== "vivo"}>
          <LiveScreen key={trip ? JSON.stringify(trip.legs.map((l) => l.from + l.to)) : "none"} trip={trip} wallet={wallet}
            onPlan={() => setTab("rutas")} onTopUp={() => setTab("pagar")}
            onDone={() => { setTrip(null); setTab("inicio"); }}
            onPay={(l: Line, count: number) => {
              const next = chargeFares(walletRef.current, l.fare, count);
              if (!next) return false;
              walletRef.current = next;
              setWallet(next);
              setHistory((h) => [{ id: uid++, label: `${count} ${count === 1 ? "pasaje" : "pasajes"} · Ruta ${l.code}`, amount: -l.fare * count, time: new Date() }, ...h]);
              return true;
            }} />
          </div>
        )}
        {tab === "pagar" && (
          <PayScreen balance={balance} emergencyUsed={wallet.emergencyUsed} emergencyEnabled={wallet.emergencyEnabled !== false} history={history}
            onEmergency={(v) => { const next = { ...walletRef.current, emergencyEnabled: v }; walletRef.current = next; setWallet(next); }}
            onTopUp={(n, ref) => {
              const next = topUpWallet(walletRef.current, n);
              walletRef.current = next;
              setWallet(next);
              setHistory((h) => [{ id: uid++, label: `Recarga Pago Móvil · Ref ${ref}`, amount: n, time: new Date() }, ...h]);
              toast.success("Recarga confirmada", { description: `Se sumaron Bs ${n.toFixed(2)} a tu saldo` });
            }} />
        )}
        {tab === "avisos" && <AlertsScreen alerts={alerts} />}
      </main>

      <footer className="px-5 pb-28 text-center">
        <Button variant="ghost" className="text-xs text-muted-foreground underline" onClick={() => setWelcomed(false)}>Ver bienvenida</Button>
      </footer>

      <nav className="fixed inset-x-0 bottom-0 z-10 mx-auto max-w-[390px] px-4 pb-[max(16px,env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-5 rounded-3xl bg-secondary p-2 shadow-card">
          {nav.map(([id, label, Icon]) => (
            <Button variant="ghost" key={id} onClick={() => setTab(id)}
              className={`relative flex h-14 flex-col items-center gap-0.5 rounded-xl px-0 py-2 text-xs font-semibold transition-colors ${tab === id ? "bg-primary text-primary-foreground" : "text-secondary-foreground/70"}`}>
              <Icon className="size-5" />
              {label}
            </Button>
          ))}
        </div>
      </nav>
    </div>
  );
}
