import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, MapPin, Phone, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isDemoCodeValid } from "@/lib/passenger-demo";

export function PassengerWelcome({ onComplete }: { onComplete: (name: string) => void }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  return (
    <div className={`welcome-screen flex min-h-dvh flex-col px-6 pb-10 pt-8 ${step === 0 ? "welcome-dots bg-primary text-primary-foreground" : "bg-background text-foreground"}`}>
      <div className="flex items-center justify-between">
        <p className={`font-extrabold ${step === 0 ? "text-5xl" : "text-2xl"}`}>venekan<span className="text-accent">.</span></p>
        {step > 0 && step < 3 && <Button variant="ghost" size="icon" aria-label="Volver" onClick={() => setStep(step - 1)}><ArrowLeft /></Button>}
      </div>
      <p className={`mt-5 rounded-lg px-3 py-2 text-center text-[11px] font-bold ${step === 0 ? "bg-primary-foreground/10" : "bg-accent/25 text-accent-foreground"}`}>DEMO · rutas, horarios y avisos son de ejemplo</p>
      {step === 0 ? <>
        <div className="flex flex-1 flex-col justify-center py-8">
          <div className="mb-8 flex items-center gap-2 text-sm font-semibold"><MapPin className="size-4" /> Caracas, a tu ritmo</div>
          <h1 className="max-w-xs text-4xl font-extrabold leading-tight">Tu camioneta,<br />sin adivinar.</h1>
          <svg viewBox="0 0 320 170" role="img" aria-label="Camioneta Venekan" className="my-8 w-full text-accent">
            <path d="M20 146H300" stroke="var(--primary-foreground)" strokeWidth="2" strokeDasharray="7 8" opacity=".5" />
            <path d="M55 40Q55 22 74 22H228Q245 22 252 42L279 104V133H42V69Q42 55 55 55Z" fill="var(--accent)" />
            <path d="M70 39H119V80H70ZM132 39H181V80H132ZM194 39H225L244 80H194Z" fill="var(--secondary)" />
            <path d="M55 95H267" stroke="var(--primary)" strokeWidth="8" />
            <path d="M139 94H176V132H139Z" fill="var(--secondary)" />
            <circle cx="91" cy="133" r="20" fill="var(--secondary)" /><circle cx="91" cy="133" r="8" fill="var(--primary-foreground)" />
            <circle cx="233" cy="133" r="20" fill="var(--secondary)" /><circle cx="233" cy="133" r="8" fill="var(--primary-foreground)" />
            <rect x="261" y="108" width="12" height="8" rx="2" fill="var(--primary-foreground)" />
          </svg>
        </div>
        <Button className="h-14 w-full bg-accent text-base font-bold text-accent-foreground hover:bg-accent/90" onClick={() => setStep(1)}>Empezar <ArrowRight /></Button>
      </> : step === 3 ? <div className="flex flex-1 flex-col items-center justify-center text-center">
        <div className="success-pop mb-6 flex size-24 items-center justify-center rounded-full bg-success text-success-foreground"><Check className="size-12" /></div>
        <h1 className="text-3xl font-extrabold">¡Tu cuenta está lista!</h1>
        <p className="mt-3 text-muted-foreground">¡Qué bueno tenerte aquí, {name.split(" ")[0]}!</p>
        <p className="mt-2 text-xs text-muted-foreground">Cuenta de ejemplo · sin registro real</p>
        <Button className="mt-10 h-14 w-full text-base font-bold" onClick={() => onComplete(name)}>Ir al inicio <ArrowRight /></Button>
      </div> : <form className="flex flex-1 flex-col pt-12" onSubmit={(event) => { event.preventDefault(); if (step === 1 && name.trim() && phone.length >= 7) setStep(2); else if (step === 2 && isDemoCodeValid(code)) setStep(3); }}>
        <div className="mb-6 flex size-14 items-center justify-center rounded-full bg-accent/25 text-foreground">{step === 1 ? <UserRound /> : <Phone />}</div>
        <p className="mb-2 text-xs font-bold text-primary">{step === 1 ? "01 · TU PERFIL" : "02 · VERIFICACIÓN"}</p>
        <h1 className="text-3xl font-extrabold">{step === 1 ? "Vamos a conocernos" : "Verifica tu número"}</h1>
        <p className="mb-8 mt-3 text-sm text-muted-foreground">{step === 1 ? "Tu nombre y tu teléfono, y seguimos." : "DEMO · no enviamos SMS. Cualquier código de 6 dígitos sirve."}</p>
        {step === 1 ? <div className="space-y-5">
          <div className="space-y-2"><Label htmlFor="passenger-name">Nombre</Label><Input id="passenger-name" autoComplete="given-name" placeholder="Tu nombre" value={name} maxLength={40} required onChange={(e) => setName(e.target.value)} className="h-14 bg-card" /></div>
          <div className="space-y-2"><Label htmlFor="passenger-phone">Número de teléfono</Label><Input id="passenger-phone" type="tel" autoComplete="tel" placeholder="0414 123 4567" value={phone} required minLength={7} maxLength={15} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} className="h-14 bg-card" /></div>
        </div> : <div className="space-y-2"><Label htmlFor="passenger-code">Código de 6 dígitos</Label><Input id="passenger-code" inputMode="numeric" autoComplete="one-time-code" placeholder="000000" value={code} maxLength={6} required pattern="[0-9]{6}" onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="h-16 bg-card text-center text-3xl font-bold" /></div>}
        <Button type="submit" className="mb-2 mt-auto h-14 w-full text-base font-bold" disabled={step === 1 ? !name.trim() || phone.length < 7 : !isDemoCodeValid(code)}>{step === 1 ? "Continuar" : "Verificar"} <ArrowRight /></Button>
      </form>}
    </div>
  );
}