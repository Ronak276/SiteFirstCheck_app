import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  ArrowLeft,
  AlertTriangle,
  PhoneCall,
  MapPin,
  Building,
  User,
  ShieldAlert,
  Flame,
  Zap,
  Navigation,
  ExternalLink,
  Copy,
  Check,
  Hospital,
  Stethoscope,
  Radio,
} from "lucide-react"

export function EmergencyInfoModule() {
  const { closeModule, activeJob, language, showToast } = useApp()
  const [copiedAddress, setCopiedAddress] = React.useState(false)

  const handleCopyAddress = () => {
    // const fullText = `${activeJob.name}, ${activeJob.address}, ${activeJob.cityStateZip} (Access: Gate 3 on Grand Ave)`
    const gate = activeJob.accessGateInstructions
const fullText = `${activeJob.name}, ${activeJob.address}, ${activeJob.cityStateZip}${gate ? ` (Access: ${gate})` : ""}`
    navigator.clipboard?.writeText(fullText)
    setCopiedAddress(true)
    showToast("Address Copied", "Jobsite GPS & street address copied to clipboard", "success")
    setTimeout(() => setCopiedAddress(false), 2000)
  }

  return (
    <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-12">
      {/* Top Header Navigation Bar */}
      <div className="flex items-center justify-between pb-0.5">
        <button
          type="button"
          onClick={closeModule}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-muted/60 hover:bg-muted px-3.5 py-1.5 rounded-full border border-border/60"
        >
          <ArrowLeft className="size-3.5" />
          <span>{language === "es" ? "Volver" : "Back"}</span>
        </button>
      </div>

      {/* Screen Title Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-500/15 via-rose-500/5 to-card p-4 text-foreground shadow-2xs border border-rose-500/30 space-y-2">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-rose-500/15 text-rose-700 dark:text-rose-400 shrink-0 mt-0.5">
            <ShieldAlert className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
                {language === "es" ? "Información de Emergencia en Obra" : "Jobsite Emergency Protocols"}
              </h2>
              <Badge className="bg-rose-600 text-white text-[9.5px] font-bold px-2 py-0.5 shadow-2xs shrink-0">
                Live Protocols
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              {language === "es"
                ? "Respuesta a emergencias en 1 toque, rutas hacia el hospital más cercano y contactos de crisis."
                : "1-Tap emergency dialer, direct GPS to nearest trauma center hospital, and crisis contacts."}
            </p>
          </div>
        </div>
      </div>

      {/* 1-Tap 911 Emergency Dial Button */}
      <a
        href="tel:911"
        className="group block rounded-3xl bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 p-4 text-white shadow-lg shadow-rose-950/20 hover:opacity-95 transition-all transform active:scale-98"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-white backdrop-blur-xs">
              <PhoneCall className="size-5.5 animate-pulse" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-black tracking-tight leading-tight">{language === "es" ? "LLAMAR AL 911 EMERGENCIA" : "CALL 911 EMERGENCY"}</h3>
              <p className="text-[11px] text-white/90 truncate mt-0.5">{language === "es" ? "Policía, Bomberos y Paramédicos" : "Police, Fire & Paramedic Dispatch"}</p>
            </div>
          </div>
          <Badge className="bg-white text-rose-700 font-extrabold border-0 text-[10.5px] px-2.5 py-1 shrink-0 shadow-2xs">
            {language === "es" ? "Inmediato" : "Immediate"}
          </Badge>
        </div>
      </a>

      {/* Current Jobsite Exact GPS & Street Address for 911 Dispatch */}
      <div className="rounded-3xl border border-rose-500/25 bg-card p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 min-w-0">
            <MapPin className="size-3.5 text-rose-600 shrink-0" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400 truncate">
              {language === "es" ? "Dirección Exacta para Despacho 911:" : "Exact Address for 911 Dispatch:"}
            </h4>
          </div>
          <Button
            type="button"
            size="xs"
            variant="ghost"
            onClick={handleCopyAddress}
            className="h-6 text-[10.5px] font-bold text-primary hover:bg-primary/10 gap-1 rounded-lg px-2 shrink-0"
          >
            {copiedAddress ? (
              <>
                <Check className="size-3 text-emerald-600" />
                <span className="text-emerald-700 font-bold">{language === "es" ? "Copiado" : "Copied"}</span>
              </>
            ) : (
              <>
                <Copy className="size-3" />
                <span>{language === "es" ? "Copiar" : "Copy"}</span>
              </>
            )}
          </Button>
        </div>

        <div className="p-3.5 rounded-2xl bg-rose-500/5 border border-rose-500/20 space-y-1">
          <p className="font-bold text-foreground text-xs leading-snug">{activeJob.name}</p>
          <p className="text-xs font-mono text-rose-700 dark:text-rose-400 font-bold">
            {activeJob.address}, {activeJob.cityStateZip}
          </p>
          {/* <p className="text-[11px] text-muted-foreground leading-snug pt-0.5">
            <strong className="text-foreground">Access Gate:</strong> Gate 3 on Grand Ave (Opposite Construction Trailer)
          </p> */}
          {activeJob.accessGateInstructions && (
  <p className="text-[11px] text-muted-foreground leading-snug pt-0.5">
    <strong className="text-foreground">Access Gate:</strong> {activeJob.accessGateInstructions}
  </p>
)}
        </div>
      </div>

      {/* Level 1 Trauma Hospital (Designated Emergency Center) */}
      <div className="rounded-3xl border border-emerald-500/30 bg-card p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 min-w-0">
            <Hospital className="size-3.5 text-emerald-600 shrink-0" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 truncate">
              {language === "es" ? "Hospital de Trauma Más Cercano" : "Nearest Trauma Hospital"}
            </h4>
          </div>
          <Badge className="bg-emerald-500/15 text-emerald-800 border-emerald-500/30 text-[10px] font-bold px-2 py-0.5 shrink-0">
            {activeJob.emergencyHospital?.distanceMiles ? `${activeJob.emergencyHospital.distanceMiles} ${language === "es" ? "Millas" : "Miles Away"}` : (language === "es" ? "Centro Más Cercano" : "Nearest Center")}
          </Badge>
        </div>

        <div className="p-3.5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-3">
          <div>
            <h5 className="font-bold text-foreground text-xs leading-snug">
              {activeJob.emergencyHospital?.name || "Good Samaritan Hospital - Level 1 Trauma Center"}
            </h5>
            <p className="text-muted-foreground text-[11px] mt-0.5 leading-snug font-medium">
              {activeJob.emergencyHospital?.address || "1225 Wilshire Blvd, Los Angeles, CA 90017"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={`tel:${activeJob.emergencyHospital.phone}`}
              className="flex-1 h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs active:scale-98 transition-all"
            >
              <PhoneCall className="size-3.5" />
              <span>{language === "es" ? "Llamar:" : "Call:"} {activeJob.emergencyHospital?.phone || "(213) 977-2121"}</span>
            </a>

            <a
              href={`https://maps.google.com/?q=${encodeURIComponent(
                activeJob.emergencyHospital.name + " " + activeJob.emergencyHospital.address
              )}`}
              target="_blank"
              rel="noreferrer"
              className="size-9 rounded-xl bg-background hover:bg-muted text-foreground flex items-center justify-center border border-border shadow-2xs active:scale-95 transition-all shrink-0"
              title="Open in Maps"
            >
              <Navigation className="size-4 text-emerald-600" />
            </a>
          </div>
        </div>
      </div>

      {/* Non-Emergency Occupational Urgent Care */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3">
        <div className="flex items-center gap-1.5">
          <Stethoscope className="size-3.5 text-primary shrink-0" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
            {language === "es" ? "Atención Urgente Ocupacional (Lesiones Menores)" : "Occupational Urgent Care (Minor Injuries)"}
          </h4>
        </div>

        <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/70 space-y-2.5">
          <div>
            <h5 className="font-bold text-foreground text-xs">{activeJob.urgentCare?.name || "Downtown Urgent Care & Occupational Health"}</h5>
            <p className="text-muted-foreground text-[11px] mt-0.5 font-medium leading-snug">
              {activeJob.urgentCare?.address || "835 S Flower St, Los Angeles, CA 90017"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={`tel:${activeJob.urgentCare.phone}`}
              className="flex-1 h-8.5 px-3 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
            >
              <PhoneCall className="size-3.5" />
              <span>{language === "es" ? "Llamar Clínica:" : "Call Clinic:"} {activeJob.urgentCare.phone}</span>
            </a>

            <a
              href={`https://maps.google.com/?q=${encodeURIComponent(
                activeJob.urgentCare.name + " " + activeJob.urgentCare.address
              )}`}
              target="_blank"
              rel="noreferrer"
              className="size-8.5 rounded-xl bg-background hover:bg-muted text-foreground flex items-center justify-center border border-border transition-all shrink-0"
              title="Open in Maps"
            >
              <Navigation className="size-3.5 text-primary" />
            </a>
          </div>
        </div>
      </div>

      {/* Evacuation & Primary Muster Station */}
      <div className="rounded-3xl border border-amber-500/30 bg-amber-500/5 p-4 shadow-xs space-y-2.5">
        <div className="flex items-center gap-1.5 text-amber-800 dark:text-amber-400">
          <Flame className="size-4" />
          <h4 className="text-xs font-bold uppercase tracking-wider">
            {language === "es" ? "Punto de Reunión de Emergencia:" : "Emergency Muster & Assembly Station:"}
          </h4>
        </div>
        <p className="p-3 rounded-2xl bg-card border border-amber-500/25 font-bold text-foreground text-xs leading-snug shadow-2xs">
          {activeJob.musterPoint}
        </p>
      </div>

      {/* Site Leadership Contacts */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3">
        <div className="flex items-center gap-1.5">
          <Radio className="size-3.5 text-primary shrink-0" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
            {language === "es" ? "Líneas de Seguridad y Liderazgo en Obra" : "Site Safety & Leadership Hotlines"}
          </h4>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between p-3 rounded-2xl border border-border/60 bg-muted/30">
            <div>
              <span className="text-[10px] text-muted-foreground uppercase font-bold">
                {language === "es" ? "Superintendente de Obra:" : "Jobsite Superintendent:"}
              </span>
              <p className="font-bold text-foreground text-xs">{activeJob.superintendent}</p>
            </div>
            <a
              href={`tel:${activeJob.superPhone}`}
              className="h-8 px-3 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary font-bold flex items-center gap-1.5 transition-all"
            >
              <PhoneCall className="size-3" />
              <span>{activeJob.superPhone}</span>
            </a>
          </div>

          <div className="flex items-center justify-between p-3 rounded-2xl border border-border/60 bg-muted/30">
            <div>
              <span className="text-[10px] text-muted-foreground uppercase font-bold">
                {language === "es" ? "Director de Seguridad GC" : "GC Safety Director"} ({activeJob.gcCompany}):
              </span>
              <p className="font-bold text-foreground text-xs">{activeJob.gcContact}</p>
            </div>
            <a
              href={`tel:${activeJob.gcPhone}`}
              className="h-8 px-3 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary font-bold flex items-center gap-1.5 transition-all"
            >
              <PhoneCall className="size-3" />
              <span>{activeJob.gcPhone}</span>
            </a>
          </div>

          <div className="flex items-center justify-between p-3 rounded-2xl border border-border/60 bg-muted/30">
            <div>
              <span className="text-[10px] text-muted-foreground uppercase font-bold">
                {language === "es" ? "Emergencia de Servicios (Gas/Luz):" : "Utility Emergency Hotline (Gas/Power):"}
              </span>
              <p className="font-bold text-foreground text-xs">{activeJob.utilityEmergency}</p>
            </div>
            <a
              href={`tel:${activeJob.utilityEmergency}`}
              className="h-8 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 font-bold flex items-center gap-1.5 transition-all"
            >
              <PhoneCall className="size-3" />
              <span>{language === "es" ? "Llamar Línea" : "Call Hotline"}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
