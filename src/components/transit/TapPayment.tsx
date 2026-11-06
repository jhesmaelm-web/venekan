import { useRef, useState } from "react";
import { CheckCircle2, Minus, Plus, Smartphone, Volume2, VolumeX, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { chargeFares, EMERGENCY_FARES, type WalletState } from "@/lib/wallet";

const fmtBs = (n: number) => `Bs ${n.toFixed(2).replace(".", ",")}`;

function playTone(approved: boolean) {
  try {
    const context = new AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = approved ? 1046 : 180;
    gain.gain.setValueAtTime(0.12, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.2);
    oscillator.connect(gain);
    gain.connect(context.destination);
    void context.resume();
    oscillator.start();
    oscillator.stop(context.currentTime + 0.22);
    oscillator.onended = () => { void context.close(); };
  } catch { /* La confirmación visual sigue disponible sin audio. */ }
}

export function TapPayment({ wallet, fare, code, onPay, onContinue, onTopUp }: {
  wallet: WalletState; fare: number; code: string; onPay: (count: number) => boolean;
  onContinue: () => void; onTopUp: () => void;
}) {
  const [count, setCount] = useState(1);
  const [muted, setMuted] = useState(false);
  const [receipt, setReceipt] = useState<Date | null>(null);
  const [rejected, setRejected] = useState(false);
  const [preview, setPreview] = useState<"approved" | "rejected" | null>(null);
  const paid = useRef(false);
  const possible = chargeFares(wallet, fare, count);

  if (receipt) return (
    <div role="status" className="space-y-3 rounded-2xl bg-success p-5 text-center text-success-foreground">
      <CheckCircle2 className="mx-auto size-16" />
      <h2 className="text-2xl font-extrabold">Aprobado</h2>
      <p className="text-sm">Monto descontado de tu saldo de ejemplo</p>
      <p className="font-bold">{count} {count === 1 ? "pasaje" : "pasajes"} · {fmtBs(fare * count)}</p>
      <p className="text-sm">Ruta {code} · {receipt.toLocaleTimeString("es-VE")}</p>
      <Button size="lg" variant="secondary" className="w-full rounded-xl" onClick={onContinue}>Continuar viaje</Button>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold">Tap & Go</h2>
        <Button size="icon" variant="ghost" aria-label={muted ? "Activar sonido" : "Silenciar sonido"} title={muted ? "Activar sonido" : "Silenciar sonido"} onClick={() => setMuted(!muted)}>{muted ? <VolumeX /> : <Volume2 />}</Button>
      </div>
      <p className="text-xs font-semibold text-muted-foreground">DEMO · toque en pantalla, sin NFC ni pago bancario real</p>
      <div className="flex flex-col items-center py-5 text-center">
        <Button aria-label="Tocar validador de ejemplo" className="validator-pulse mb-6 size-28 rounded-full bg-accent text-accent-foreground hover:bg-accent/90 [&_svg]:size-12" onClick={() => {
          if (paid.current) return;
          const approved = onPay(count);
          if (!muted) playTone(approved);
          setPreview(null);
          if (approved) { paid.current = true; setReceipt(new Date()); } else setRejected(true);
        }}><Smartphone /></Button>
        <h3 className="max-w-64 text-xl font-extrabold">Acerca tu celular al validador</h3>
        <p className="mt-2 text-sm text-muted-foreground">O usa tu TAG</p>
      </div>
      <div className="flex items-center justify-between gap-3">
        <div><p className="font-semibold">Pasajes</p><p className="text-xs text-muted-foreground">Tú y tus acompañantes</p></div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" aria-label="Quitar pasaje" disabled={count === 1} onClick={() => { setCount(count - 1); setRejected(false); }}><Minus /></Button>
          <output aria-label="Cantidad de pasajes" className="w-6 text-center text-xl font-bold">{count}</output>
          <Button variant="outline" size="icon" aria-label="Agregar pasaje" onClick={() => { setCount(count + 1); setRejected(false); }}><Plus /></Button>
        </div>
      </div>
      <div className="flex items-center justify-between border-t pt-3"><span>Total</span><b className="text-xl">{fmtBs(fare * count)}</b></div>
      {possible && possible.balance < 0 && <p className="text-sm text-warning">Usarás crédito de emergencia. Deuda al pagar: {fmtBs(-possible.balance)}.</p>}
      <Button size="lg" className="h-14 w-full rounded-lg text-base" onClick={() => {
        if (paid.current) return;
        const approved = onPay(count);
        if (!muted) playTone(approved);
        if (approved) { paid.current = true; setReceipt(new Date()); } else setRejected(true);
      }}><Smartphone /> Tocar y pagar</Button>
      {(!possible || rejected) && <div role="alert" className="space-y-2 rounded-lg bg-destructive/10 p-4 text-sm text-destructive"><XCircle /><h3 className="font-bold">Saldo insuficiente</h3><p>Saldo y crédito insuficientes. El límite es de {EMERGENCY_FARES} pasajes de emergencia.</p><Button variant="secondary" className="w-full" onClick={onTopUp}>Recargar</Button></div>}
      <div className="space-y-2 border-t pt-3">
        <p className="text-center text-xs font-semibold text-muted-foreground">Estados de ejemplo · sin descontar saldo</p>
        <div className="grid grid-cols-2 gap-2"><Button variant={preview === "approved" ? "default" : "outline"} aria-pressed={preview === "approved"} onClick={() => setPreview("approved")}>Aprobado</Button><Button variant={preview === "rejected" ? "default" : "outline"} className="whitespace-normal text-xs" aria-pressed={preview === "rejected"} onClick={() => setPreview("rejected")}>Saldo insuficiente</Button></div>
        {preview === "approved" && <div role="status" className="success-pop space-y-2 rounded-lg bg-success p-4 text-center text-success-foreground"><CheckCircle2 className="mx-auto size-8" /><p className="text-xl font-extrabold">Aprobado</p><p className="text-sm">Monto descontado: {fmtBs(fare * count)}</p><p className="text-xs">Vista de ejemplo · tu saldo no cambió</p></div>}
        {preview === "rejected" && <div role="alert" className="space-y-2 rounded-lg bg-destructive/10 p-4 text-center text-destructive"><XCircle className="mx-auto size-8" /><p className="text-xl font-extrabold">Saldo insuficiente</p><p className="text-xs">Vista de ejemplo · tu saldo no cambió</p><Button variant="secondary" className="w-full" onClick={onTopUp}>Recargar</Button></div>}
      </div>
    </div>
  );
}