import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Bus, Radio, Ticket, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/chofer")({
  head: () => ({
    meta: [
      { title: "Modo chofer — Venekan" },
      { name: "description", content: "Tablero manos libres de ejemplo para choferes de camionetas en Caracas: pasajes validados, monto acumulado y cierre de jornada." },
      { property: "og:title", content: "Modo chofer — Venekan" },
      { property: "og:description", content: "Demo del tablero del chofer con liquidación al cierre de jornada." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Driver,
});

const FARE = 40; // Línea 101, ejemplo
const RATE = 40; // Bs por dólar, tasa de ejemplo
const fmtBs = (n: number) => `Bs ${n.toLocaleString("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtUsd = (n: number) => `$ ${n.toLocaleString("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function Driver() {
  const [count, setCount] = useState(23);
  const [closed, setClosed] = useState(false);
  const total = count * FARE;
  const fee = Math.round(total * 0.05 * 100) / 100;

  return (
    <div className="mx-auto min-h-screen max-w-[390px] bg-primary px-5 pb-8 pt-5 text-primary-foreground">
      <p className="mb-3 rounded-full bg-accent/25 px-4 py-1.5 text-center text-xs font-bold">DEMO · datos de ejemplo, sin conexión real</p>
      <div className="flex items-center justify-between">
        <Link to="/" aria-label="Volver" className="flex size-11 items-center justify-center rounded-full bg-primary-foreground/15"><ArrowLeft /></Link>
        <p className="font-display text-xl font-extrabold lowercase">venekan<span className="text-accent">.</span> chofer</p>
      </div>
      <section className="mt-5">
        <p className="text-sm opacity-80">Ruta activa</p>
        <h1 className="mt-1 flex items-center gap-2 text-2xl font-extrabold"><Bus /> 101 · Petare – Chacaíto</h1>
      </section>

      {!closed ? (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 text-foreground">
            <div className="rounded-2xl bg-background p-4"><p className="flex items-center gap-2 text-sm font-bold"><span className="size-2.5 rounded-full bg-success" /> GPS activo</p><p className="mt-1 text-xs text-muted-foreground">Ubicación simulada</p></div>
            <div className="rounded-2xl bg-background p-4"><p className="flex items-center gap-2 text-sm font-bold"><Radio className="size-4 text-primary" /> Validador</p><p className="mt-1 text-xs text-muted-foreground">Conectado (ejemplo)</p></div>
            <div className="rounded-2xl bg-background p-4"><p className="flex items-center gap-2 text-xs text-muted-foreground"><Ticket className="size-4" /> Pasajes en esta vuelta</p><p className="mt-1 text-xl font-extrabold">{count}</p></div>
            <div className="rounded-2xl bg-background p-4"><p className="flex items-center gap-2 text-xs text-muted-foreground"><Wallet className="size-4" /> Acumulado</p><p className="mt-1 font-extrabold">{fmtBs(total)}</p><p className="text-xs text-muted-foreground">{fmtUsd(total / RATE)}</p></div>
          </div>
          <Button variant="outline" className="mt-3 h-12 w-full rounded-2xl border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" onClick={() => setCount((c) => c + 1)}>Simular un pasaje validado</Button>
          <Button variant="secondary" className="mt-6 h-16 w-full rounded-2xl text-lg font-extrabold" onClick={() => setClosed(true)}>Cerrar jornada</Button>
        </>
      ) : (
        <section className="mt-5 space-y-3 rounded-3xl bg-background p-5 text-foreground">
          <h2 className="text-lg font-extrabold">Liquidación al cierre</h2>
          {[["Pasajes cobrados", String(count)], ["Pasaje", fmtBs(FARE)], ["Total cobrado", fmtBs(total)], ["Comisión Venekan (5%)", `-${fmtBs(fee)}`], ["A liquidar", fmtBs(total - fee)], ["En divisas", fmtUsd((total - fee) / RATE)]].map(([k, v]) => (
            <div key={k} className="flex justify-between border-b pb-2 text-sm last:border-0"><span className="text-muted-foreground">{k}</span><span className="font-bold">{v}</span></div>
          ))}
          <p className="text-xs text-muted-foreground">Ejemplo · tasa Bs {RATE} por dólar y comisión inventadas. No se transfiere dinero.</p>
          <Button className="h-12 w-full rounded-2xl" onClick={() => { setCount(0); setClosed(false); }}>Iniciar nueva jornada</Button>
        </section>
      )}
    </div>
  );
}
