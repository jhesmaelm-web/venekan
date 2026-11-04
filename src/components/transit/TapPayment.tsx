import { useRef, useState } from "react";
import { CheckCircle2, Minus, Plus, Radio, Volume2, VolumeX } from "lucide-react";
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
  const paid = useRef(false);
  const possible = chargeFares(wallet, fare, count);

  if (receipt) return (
    <div role="status" className="space-y-3 rounded-2xl bg-success p-5 text-center text-success-foreground">
      <CheckCircle2 className="mx-auto size-16" />
      <h2 className="text-2xl font-extrabold">¡Pasaje aprobado!</h2>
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
      <p className="text-xs font-semibold text-muted-foreground">DEMO · validación por toque en pantalla</p>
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
      <Button size="lg" className="h-20 w-full rounded-2xl text-lg" onClick={() => {
        if (paid.current) return;
        const approved = onPay(count);
        if (!muted) playTone(approved);
        if (approved) { paid.current = true; setReceipt(new Date()); } else setRejected(true);
      }}><Radio className="size-7" /> Tocar y pagar</Button>
      {(!possible || rejected) && <div role="alert" className="space-y-2 text-sm text-destructive"><p>Saldo y crédito insuficientes. El límite es de {EMERGENCY_FARES} pasajes de emergencia.</p><Button variant="secondary" className="w-full" onClick={onTopUp}>Recargar por Pago Móvil</Button></div>}
    </div>
  );
}