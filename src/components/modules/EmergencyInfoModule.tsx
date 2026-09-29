import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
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
} from "lucide-react"

export function EmergencyInfoModule() {
  const { closeModule, activeJob, language, t } = useApp()

  return (
    <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-12">
      {/* Top Header Navigation Bar */}
      <div className="flex items-center justify-between pb-0.5">
        <button
          type="button"
          onClick={closeModule}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-muted/60 hover:bg-muted px-3 py-1.5 rounded-full border border-border/60"
        >
          <ArrowLeft className="size-3.5" />
          <span>{language === "es" ? "Volver" : "Back"}</span>
        </button>

        <Badge variant="destructive" className="bg-rose-600 text-white text-[10px] font-bold px-2.5 py-0.5 animate-pulse">
          911 Emergency • Module 14/14
        </Badge>
      </div>

      {/* Screen Title Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-500/15 via-rose-500/5 to-card p-4 text-foreground shadow-2xs border border-rose-500/30 space-y-2">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-rose-500/15 text-rose-700 dark:text-rose-400 shrink-0 mt-0.5">
            <AlertTriangle className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
                {language === "es" ? "Información de Emergencia en Obra" : "Jobsite Emergency Information"}
              </h2>
              <Badge variant="destructive" className="text-[9.5px] font-bold shrink-0">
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
          className="group block rounded-3xl bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 p-4 text-white shadow-xl shadow-rose-900/30 hover:opacity-95 transition-all transform active:scale-98"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-white/20 text-white backdrop-blur-sm">
                <PhoneCall className="size-6 animate-bounce" />
              </div>
              <div>
                <h3 className="text-lg font-black tracking-tight">CALL 911 EMERGENCY</h3>
                <p className="text-xs text-white/90">Police, Fire & Paramedic Dispatch</p>
              </div>
            </div>
            <Badge className="bg-white text-rose-700 font-bold border-0">
              Immediate
            </Badge>
          </div>
        </a>

        {/* Current Jobsite Exact GPS & Street Address for 911 Dispatch */}
        <Card className="border-rose-500/30 bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
              <MapPin className="size-3.5" />
              Give This Exact Address to 911 Dispatcher:
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 pt-0 text-xs">
            <div className="p-3 rounded-2xl bg-muted/40 border border-border/80">
              <p className="font-bold text-foreground text-sm">{activeJob.name}</p>
              <p className="text-xs font-mono text-primary font-semibold mt-1">
                {activeJob.address}, {activeJob.cityStateZip}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                Access Gate: Gate 3 on Grand Ave (Opposite Construction Trailer)
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Level 1 Trauma Hospital (Designated Emergency Center) */}
        <Card className="border-emerald-500/30 bg-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <ShieldAlert className="size-3.5" />
                Nearest Trauma Hospital (Emergency)
              </CardTitle>
              <Badge variant="outline" className="text-[10px] text-emerald-600 border-emerald-500/30">
                {activeJob.emergencyHospital.distanceMiles} Miles Away
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 pt-0 text-xs">
            <div className="p-3 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-2">
              <div>
                <h4 className="font-bold text-foreground text-sm">
                  {activeJob.emergencyHospital.name}
                </h4>
                <p className="text-muted-foreground text-xs mt-0.5">
                  {activeJob.emergencyHospital.address}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <a
                  href={`tel:${activeJob.emergencyHospital.phone}`}
                  className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <PhoneCall className="size-3.5" />
                  Call Hospital: {activeJob.emergencyHospital.phone}
                </a>

                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(
                    activeJob.emergencyHospital.name + " " + activeJob.emergencyHospital.address
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 rounded-xl bg-muted text-foreground hover:bg-muted/80 border border-border"
                >
                  <Navigation className="size-4 text-primary" />
                </a>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Non-Emergency Occupational Urgent Care (For Minor WC Cuts & Strains) */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
              Occupational Urgent Care (Minor Injuries / Drug Screens)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 pt-0 text-xs">
            <div className="p-3 rounded-2xl bg-muted/30 border border-border/70 space-y-2">
              <div>
                <h4 className="font-bold text-foreground">{activeJob.urgentCare.name}</h4>
                <p className="text-muted-foreground text-xs mt-0.5">
                  {activeJob.urgentCare.address}
                </p>
              </div>
              <a
                href={`tel:${activeJob.urgentCare.phone}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary"
              >
                <PhoneCall className="size-3" />
                {activeJob.urgentCare.phone}
              </a>
            </div>
          </CardContent>
        </Card>

        {/* Evacuation & Primary Muster Station */}
        <div className="rounded-2xl border border-border bg-card p-4 space-y-2 text-xs">
          <h4 className="font-bold text-foreground flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
            <Flame className="size-4" />
            Emergency Muster & Assembly Station:
          </h4>
          <p className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 font-semibold text-amber-950 dark:text-amber-200">
            {activeJob.musterPoint}
          </p>
        </div>

        {/* Site Leadership Contacts */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
              Site Safety & Leadership Hotlines
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 pt-0 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-xl border border-border/60 bg-muted/20">
              <div>
                <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                  Jobsite Superintendent:
                </span>
                <p className="font-bold text-foreground">{activeJob.superintendent}</p>
              </div>
              <a
                href={`tel:${activeJob.superPhone}`}
                className="px-2.5 py-1.5 rounded-xl bg-primary/10 text-primary font-semibold flex items-center gap-1"
              >
                <PhoneCall className="size-3" />
                {activeJob.superPhone}
              </a>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl border border-border/60 bg-muted/20">
              <div>
                <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                  GC Safety Director ({activeJob.gcCompany}):
                </span>
                <p className="font-bold text-foreground">{activeJob.gcContact}</p>
              </div>
              <a
                href={`tel:${activeJob.gcPhone}`}
                className="px-2.5 py-1.5 rounded-xl bg-primary/10 text-primary font-semibold flex items-center gap-1"
              >
                <PhoneCall className="size-3" />
                {activeJob.gcPhone}
              </a>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl border border-border/60 bg-muted/20">
              <div>
                <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                  Utility Emergency Hotline (Gas/Power):
                </span>
                <p className="font-semibold text-foreground">{activeJob.utilityEmergency}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
  )
}
