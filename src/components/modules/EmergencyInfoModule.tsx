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
    <div className="flex flex-col min-h-full bg-background animate-in fade-in duration-200">
      <div className="sticky top-0 z-20 flex items-center justify-between border-b border-border/80 bg-background/95 px-4 py-3 backdrop-blur-md">
        <button
          type="button"
          onClick={closeModule}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-4" />
          {language === "es" ? "Volver" : "Back"}
        </button>

        <div className="text-center">
          <h2 className="text-sm font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5 justify-center">
            <AlertTriangle className="size-4 animate-pulse" />
            {language === "es" ? "Información de Emergencia" : "Jobsite Emergency Info"}
          </h2>
          <p className="text-[10px] text-muted-foreground font-medium">
            1-Tap Emergency Response & Hospital Routing
          </p>
        </div>

        <Badge variant="destructive" className="text-[10px] bg-rose-600 text-white">
          911 Quick Dial
        </Badge>
      </div>

      <div className="p-4 space-y-4 flex-1 pb-20">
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
    </div>
  )
}
