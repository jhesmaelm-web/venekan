import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Phone, UserRound } from "lucide-react";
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
    <div className={`welcome-screen flex min-h-dvh flex-col ${step === 0 ? "px-7 pb-10 pt-[72px]" : "px-6 pb-10 pt-8"} ${step === 0 ? "welcome-dots bg-primary text-primary-foreground" : "bg-background text-foreground"}`}>
      {step === 0 ? <div className="flex flex-1 flex-col justify-between ">
        <div>
          <p className="text-[44px] font-extrabold leading-none tracking-[-0.04em]">venekan<span className="ml-0.5 inline-block size-3 rounded-full bg-accent" /></p>
          <p className="mt-4 inline-block rounded-full bg-primary-foreground/15 px-3 py-1 text-[11px] font-bold">DEMO · rutas, horarios y avisos son de ejemplo</p>
        </div>
        <svg viewBox="0 0 334 220" className="w-full" fill="none" aria-hidden="true">
          <path d="M20 190 C70 190,60 120,120 120 S200 160,230 90 S280 40,314 24" stroke="var(--primary-foreground)" strokeOpacity=".45" strokeWidth="6" strokeLinecap="round" strokeDasharray="2 14" />
          <circle cx="20" cy="190" r="9" fill="var(--primary-foreground)" />
          <circle cx="120" cy="120" r="9" fill="var(--primary-foreground)" />
          <circle cx="314" cy="24" r="13" fill="var(--primary-foreground)" />
          <circle cx="314" cy="24" r="5" fill="var(--primary)" />
          <circle cx="230" cy="90" r="22" fill="var(--accent)" fillOpacity=".3" />
          <circle cx="230" cy="90" r="13" fill="var(--accent)" />
        </svg>
        <div>
          <h1 className="mb-3 text-[44px] font-extrabold leading-[1.02] tracking-[-0.04em]">Tu camioneta, <span className="text-accent">sin adivinar.</span></h1>
          <p className="mb-7 text-base leading-normal">Mira por dónde viene tu ruta y paga sin efectivo.</p>
          <Button className="h-[52px] w-full rounded-2xl bg-accent text-[17px] font-extrabold text-accent-foreground hover:bg-accent/90" onClick={() => setStep(1)}>Empezar</Button>
          <Button variant="ghost" className="mt-3 h-12 w-full font-bold text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" onClick={() => onComplete("Viajero")}>Ya tengo cuenta</Button>
        </div>
      </div> : <>
      <div className="flex items-center justify-between">
        <p className="text-2xl font-extrabold">venekan<span className="text-accent">.</span></p>
        {step < 3 && <Button variant="ghost" size="icon" aria-label="Volver" onClick={() => setStep(step - 1)}><ArrowLeft /></Button>}
      </div>
      <p className="mt-5 rounded-lg bg-accent/25 px-3 py-2 text-center text-[11px] font-bold text-accent-foreground">DEMO · rutas, horarios y avisos son de ejemplo</p>
      {step === 3 ? <div className="flex flex-1 flex-col items-center justify-center text-center">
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
      </>}
    </div>
  );
}