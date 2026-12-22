import * as React from "react"
import { useNavigate } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { useAppSelector } from "@/store"
import { parseAssignedTrades } from "@/data/checklistV4Constants"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  validateDescriptiveText,
  validateLegalEntityName,
  validatePhoneNumber,
} from "@/lib/utils"
import {
  ArrowLeft,
  Building2,
  MapPin,
  Phone,
  CheckCircle2,
  ClipboardCheck,
  ShieldAlert,
  User,
  Stethoscope,
  Pencil,
} from "lucide-react"

export function MyJobsitesModule() {
  const navigate = useNavigate()
  const { allSiteTemplates, setupStates, isV4Site } = useAppSelector(
    (state) => state.checklist
  )
  const {
    closeModule,
    openModule,
    jobsites,
    activeJob,
    setActiveJobId,
    saveJobsite,
    role,
    companyName,
    language,
    showToast,
  } = useApp()

  const canManageClinic = role === "boss"
  const [editingClinicSiteId, setEditingClinicSiteId] = React.useState<string | null>(null)
  const [clinicName, setClinicName] = React.useState("")
  const [clinicAddress, setClinicAddress] = React.useState("")
  const [clinicPhone, setClinicPhone] = React.useState("")
  const [isSavingClinic, setIsSavingClinic] = React.useState(false)

  const startEditingClinic = (site: (typeof jobsites)[number]) => {
    setEditingClinicSiteId(site.id)
    setClinicName(site.urgentCare?.name || "")
    setClinicAddress(site.urgentCare?.address || "")
    setClinicPhone(site.urgentCare?.phone || "")
  }

  const handleSaveClinic = async (site: (typeof jobsites)[number]) => {
    if (!canManageClinic) return
    const lang: "en" | "es" = language === "es" ? "es" : "en"
    const nameErr = validateLegalEntityName(
      clinicName,
      language === "es" ? "Nombre de la Clínica" : "Clinic Name"
    )
    if (nameErr) {
      showToast(language === "es" ? "Nombre Inválido" : "Invalid Clinic Name", nameErr, "warning")
      return
    }
    const addrErr = clinicAddress.trim()
      ? validateDescriptiveText(
          clinicAddress,
          language === "es" ? "la Dirección" : "Clinic Address",
          lang,
          3,
          false
        )
      : null
    if (addrErr) {
      showToast(language === "es" ? "Dirección Inválida" : "Invalid Address", addrErr, "warning")
      return
    }
    const phoneErr = validatePhoneNumber(
      clinicPhone,
      language === "es" ? "Teléfono" : "Clinic Phone",
      lang,
      false
    )
    if (phoneErr) {
      showToast(language === "es" ? "Teléfono Inválido" : "Invalid Phone Number", phoneErr, "warning")
      return
    }
    setIsSavingClinic(true)
    const ok = await saveJobsite({
      ...site,
      urgentCare: {
        name: clinicName.trim(),
        address: clinicAddress.trim(),
        phone: clinicPhone.trim(),
      },
    })
    setIsSavingClinic(false)
    if (ok) {
      showToast("Occupational Clinic Saved", `${clinicName.trim()} linked to ${site.name}.`, "success")
      setEditingClinicSiteId(null)
    }
  }

  const handleActivate = (jobId: string, jobName: string) => {
    setActiveJobId(jobId)
    showToast(
      language === "es" ? "Obra Activa Actualizada" : "Active Jobsite Updated",
      `${jobName} will now carry through to all forms and emergency info.`,
      "success"
    )
  }

  const activeSetupStats = React.useMemo(() => {
    const setupItems = allSiteTemplates.filter(
      (i) => i.checklistPhase === "one_time_setup" || i.triggerType === "scheduled_renewal"
    )
    const stateMap = new Map(setupStates.map((s) => [s.templateItemId, s]))
    const completed = setupItems.filter(
      (i) => stateMap.get(i.id)?.status === "completed"
    ).length
    return { total: setupItems.length, completed }
  }, [allSiteTemplates, setupStates])

  return (
    <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-14">
      <div className="flex items-center justify-between pb-0.5">
        <button
          type="button"
          onClick={closeModule}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-muted/60 hover:bg-muted px-3.5 py-1.5 rounded-full border border-border/60"
        >
          <ArrowLeft className="size-3.5" />
          <span>{language === "es" ? "Volver" : "Back"}</span>
        </button>
        <Badge variant="outline" className="text-[10px] font-mono font-bold border-primary/30 text-primary">
          {jobsites.length} {language === "es" ? "Obras" : "Jobsites"}
        </Badge>
      </div>

      {/* Header Card */}
      <div className="rounded-3xl border border-primary/25 bg-gradient-to-br from-primary/12 via-primary/5 to-card p-4 space-y-1.5 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-2xl bg-primary/15 text-primary shrink-0">
            <Building2 className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-black text-foreground tracking-tight">
              {language === "es" ? "Mis Obras" : "My Jobsites"}
            </h2>
            <p className="text-xs text-muted-foreground truncate">
              {companyName}
            </p>
          </div>
        </div>
      </div>

      {/* Jobsite Cards */}
      <div className="space-y-3">
        {jobsites.map((site) => {
          const isActive = site.id === activeJob.id
          const fullAddress = [site.address, site.cityStateZip].filter(Boolean).join(", ")

          return (
            <div
              key={site.id}
              className={`rounded-3xl border p-4 space-y-3 shadow-2xs transition-all ${
                isActive
                  ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                  : "border-border/80 bg-card"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                      #{site.jobNumber}
                    </span>
                    {parseAssignedTrades(site.assignedTrades, site.trade).map((tr) => (
                      <span
                        key={tr}
                        className="text-[10px] font-semibold text-muted-foreground bg-muted px-2 py-0.5 rounded-md"
                      >
                        {tr}
                      </span>
                    ))}
                    {isActive && isV4Site && activeSetupStats.total > 0 && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          activeSetupStats.completed === activeSetupStats.total
                            ? "bg-emerald-500/15 text-emerald-700"
                            : "bg-amber-500/15 text-amber-700"
                        }`}
                      >
                        {language === "es" ? `Configuración: ${activeSetupStats.completed}/${activeSetupStats.total} Listo` : `Setup: ${activeSetupStats.completed}/${activeSetupStats.total} Ready`}
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-black text-foreground leading-snug">
                    {site.name}
                  </h3>
                  {fullAddress && (
                    <p className="text-xs text-muted-foreground flex items-start gap-1.5">
                      <MapPin className="size-3.5 text-primary shrink-0 mt-0.5" />
                      <span>{fullAddress}</span>
                    </p>
                  )}
                </div>

                {isActive && (
                  <Badge className="bg-emerald-600 text-white text-[9.5px] font-bold shrink-0 gap-1">
                    <CheckCircle2 className="size-3" />
                    <span>{language === "es" ? "Activo" : "Active"}</span>
                  </Badge>
                )}
              </div>

              {(site.superintendent || site.gcCompany) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-border/50 text-[11px]">
                  {site.superintendent && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground flex items-center gap-1 truncate">
                        <User className="size-3 shrink-0" />
                        <span className="truncate">Super: {site.superintendent}</span>
                      </span>
                      {site.superPhone && (
                        <a
                          href={`tel:${site.superPhone}`}
                          className="text-primary font-bold inline-flex items-center gap-1 shrink-0"
                        >
                          <Phone className="size-3" />
                          <span>{language === "es" ? "Llamar" : "Call"}</span>
                        </a>
                      )}
                    </div>
                  )}
                  {site.gcCompany && (
                    <div className="text-muted-foreground truncate">
                      GC: <span className="font-semibold text-foreground">{site.gcCompany}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Occupational Clinic Designation */}
              <div className="pt-2 border-t border-border/50 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-muted-foreground flex items-center gap-1.5">
                    <Stethoscope className="size-3.5 text-primary shrink-0" />
                    <span>{language === "es" ? "Clínica Ocupacional" : "Occupational Clinic"}</span>
                  </span>
                  {canManageClinic && editingClinicSiteId !== site.id && (
                    <button
                      type="button"
                      onClick={() => startEditingClinic(site)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline cursor-pointer"
                    >
                      <Pencil className="size-3" />
                      <span>{site.urgentCare?.name ? (language === "es" ? "Editar Clínica" : "Edit Clinic") : (language === "es" ? "Configurar Clínica" : "Set Clinic")}</span>
                    </button>
                  )}
                </div>

                {editingClinicSiteId === site.id && canManageClinic ? (
                  <div className="rounded-2xl bg-muted/40 border border-border/60 p-3 space-y-2">
                    {(() => {
                      const lang: "en" | "es" = language === "es" ? "es" : "en"
                      const nameInlineErr = clinicName.trim()
                        ? validateLegalEntityName(
                            clinicName,
                            language === "es" ? "Nombre de la Clínica" : "Clinic Name"
                          )
                        : null
                      const addrInlineErr = clinicAddress.trim()
                        ? validateDescriptiveText(
                            clinicAddress,
                            language === "es" ? "la Dirección" : "Clinic Address",
                            lang,
                            3,
                            false
                          )
                        : null
                      const phoneInlineErr = clinicPhone.trim()
                        ? validatePhoneNumber(
                            clinicPhone,
                            language === "es" ? "Teléfono" : "Clinic Phone",
                            lang,
                            false
                          )
                        : null
                      return (
                        <>
                          <Input
                            value={clinicName}
                            maxLength={120}
                            aria-invalid={Boolean(nameInlineErr)}
                            onChange={(e) => setClinicName(e.target.value)}
                            placeholder="Clinic name (e.g. Concentra Urgent Care)"
                            className={`h-9 text-xs bg-background ${nameInlineErr ? "border-destructive" : ""}`}
                          />
                          {nameInlineErr && (
                            <p role="alert" className="text-[11px] font-medium text-destructive px-0.5">
                              {nameInlineErr}
                            </p>
                          )}
                          <Input
                            value={clinicAddress}
                            maxLength={160}
                            aria-invalid={Boolean(addrInlineErr)}
                            onChange={(e) => setClinicAddress(e.target.value)}
                            placeholder="Clinic street address"
                            className={`h-9 text-xs bg-background ${addrInlineErr ? "border-destructive" : ""}`}
                          />
                          {addrInlineErr && (
                            <p role="alert" className="text-[11px] font-medium text-destructive px-0.5">
                              {addrInlineErr}
                            </p>
                          )}
                          <Input
                            type="tel"
                            value={clinicPhone}
                            maxLength={20}
                            aria-invalid={Boolean(phoneInlineErr)}
                            onChange={(e) => setClinicPhone(e.target.value)}
                            placeholder="Clinic phone number"
                            className={`h-9 text-xs bg-background ${phoneInlineErr ? "border-destructive" : ""}`}
                          />
                          {phoneInlineErr && (
                            <p role="alert" className="text-[11px] font-medium text-destructive px-0.5">
                              {phoneInlineErr}
                            </p>
                          )}
                        </>
                      )
                    })()}
                    <div className="flex items-center gap-2 pt-1">
                      <Button
                        type="button"
                        size="sm"
                        disabled={isSavingClinic}
                        onClick={() => void handleSaveClinic(site)}
                        className="flex-1 h-8 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        {isSavingClinic ? (language === "es" ? "Guardando..." : "Saving...") : (language === "es" ? "Guardar Clínica" : "Save Clinic")}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isSavingClinic}
                        onClick={() => setEditingClinicSiteId(null)}
                        className="h-8 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        {language === "es" ? "Cancelar" : "Cancel"}
                      </Button>
                    </div>
                  </div>
                ) : site.urgentCare?.name ? (
                  <div className="text-[11px] space-y-0.5 pl-5">
                    <p className="font-semibold text-foreground">{site.urgentCare.name}</p>
                    {site.urgentCare.address && (
                      <p className="text-muted-foreground">{site.urgentCare.address}</p>
                    )}
                    {site.urgentCare.phone && (
                      <p className="text-primary font-semibold">{site.urgentCare.phone}</p>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-muted-foreground pl-5">
                    {language === "es"
                      ? `Sin asignar aún${canManageClinic ? " — toca Configurar Clínica." : "."}`
                      : `Not designated yet${canManageClinic ? " — tap Set Clinic to configure." : "."}`}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 pt-1">
                {!isActive ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleActivate(site.id, site.name)}
                    className="flex-1 h-9 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    {language === "es" ? "Seleccionar esta Obra" : "Set as Active Job"}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => openModule("emergency_info")}
                    className="flex-1 h-9 rounded-xl text-xs font-bold gap-1.5 border-rose-500/30 text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <ShieldAlert className="size-3.5" />
                    <span>{language === "es" ? "Info de Emergencia" : "Emergency Info"}</span>
                  </Button>
                )}
                {isActive && isV4Site && activeSetupStats.total > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => navigate("/modules/jobsite-setup")}
                    className="flex-1 h-9 rounded-xl text-xs font-bold gap-1.5 border-primary/30 text-primary hover:bg-primary/10 cursor-pointer"
                  >
                    <ClipboardCheck className="size-3.5" />
                    <span>{language === "es" ? "Configuración Previa" : "Pre-Work Setup"}</span>
                  </Button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
