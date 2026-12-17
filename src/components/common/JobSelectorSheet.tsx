import * as React from "react"
import { useApp } from "@/context/AppContext"
import { V4_CHECKLIST_TRADES, parseAssignedTrades } from "@/data/checklistV4Constants"
import { Sheet, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { JobSite } from "@/types"
import {
  MapPin,
  Building2,
  HardHat,
  Hospital,
  Check,
  Sparkles,
  Pencil,
  Plus,
  Stethoscope,
  X,
} from "lucide-react"

export function JobSelectorSheet() {
  const {
    jobsites,
    activeJob,
    setActiveJobId,
    saveJobsite,
    isJobSheetOpen,
    setIsJobSheetOpen,
    language,
    showToast,
    role,
    foremanName,
    companyName,
  } = useApp()

  const [editingJob, setEditingJob] = React.useState<JobSite | null>(null)
  const [isCreatingNew, setIsCreatingNew] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)

  // Form state for Jobsite & Designated Occupational Clinic setup
  const [jobName, setJobName] = React.useState("")
  const [jobNumber, setJobNumber] = React.useState("")
  const [jobAddress, setJobAddress] = React.useState("")
  const [jobCityStateZip, setJobCityStateZip] = React.useState("")
  const [superintendent, setSuperintendent] = React.useState("")
  const [superPhone, setSuperPhone] = React.useState("")
  const [assignedTrades, setAssignedTrades] = React.useState<string[]>(["General Contractor"])
  const [clinicName, setClinicName] = React.useState("")
  const [clinicAddress, setClinicAddress] = React.useState("")
  const [clinicPhone, setClinicPhone] = React.useState("")

  const isOfficeStaff = role === "boss" || role === "super_admin"
  const canEditJobsite = (job: JobSite) =>
    isOfficeStaff ||
    (role !== "superintendent" && Boolean(foremanName) &&
      Boolean(job.superintendent) &&
      job.superintendent.trim().toLowerCase() === foremanName.trim().toLowerCase())

  const openEditorForJob = (job: JobSite, e: React.MouseEvent) => {
    e.stopPropagation()
    setIsCreatingNew(false)
    setEditingJob(job)
    setJobName(job.name || "")
    setJobNumber(job.jobNumber || "")
    setJobAddress(job.address || "")
    setJobCityStateZip(job.cityStateZip || "")
    setSuperintendent(job.superintendent || "")
    setSuperPhone(job.superPhone || "")
    setAssignedTrades(parseAssignedTrades(job.assignedTrades, job.trade))
    setClinicName(job.urgentCare?.name || "")
    setClinicAddress(job.urgentCare?.address || "")
    setClinicPhone(job.urgentCare?.phone || "")
  }

  const openNewJobForm = () => {
    setIsCreatingNew(true)
    setEditingJob(null)
    setJobName("")
    setJobNumber(`JOB-${String(jobsites.length + 101)}`)
    setJobAddress("")
    setJobCityStateZip("")
    setSuperintendent(foremanName || "")
    setSuperPhone("")
    setAssignedTrades(["General Contractor"])
    setClinicName("")
    setClinicAddress("")
    setClinicPhone("")
  }

  const closeEditor = () => {
    setEditingJob(null)
    setIsCreatingNew(false)
  }

  const handleToggleTradeSelection = (tradeName: string) => {
    setAssignedTrades((prev) =>
      prev.includes(tradeName)
        ? prev.filter((t) => t !== tradeName)
        : [...prev, tradeName]
    )
  }

  const handleSaveJobsite = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!jobName.trim()) {
      showToast("Jobsite Name Required", "Please enter a jobsite name.", "warning")
      return
    }
    const finalTrades =
      assignedTrades.length > 0 ? assignedTrades : ["General Contractor"]
    setIsSaving(true)
    try {
      const targetId = editingJob?.id || `job-${Date.now()}`
      const updatedSite: JobSite = editingJob
        ? {
            ...editingJob,
            name: jobName.trim(),
            jobNumber: jobNumber.trim() || editingJob.jobNumber,
            address: jobAddress.trim(),
            cityStateZip: jobCityStateZip.trim(),
            superintendent: superintendent.trim(),
            superPhone: superPhone.trim(),
            trade: finalTrades.join(", "),
            assignedTrades: finalTrades,
            urgentCare: {
              name: clinicName.trim(),
              address: clinicAddress.trim(),
              phone: clinicPhone.trim(),
            },
          }
        : {
            id: targetId,
            name: jobName.trim(),
            jobNumber: jobNumber.trim() || "JOB-NEW",
            address: jobAddress.trim(),
            cityStateZip: jobCityStateZip.trim(),
            superintendent: superintendent.trim() || foremanName || "Site Superintendent",
            superPhone: superPhone.trim(),
            gcCompany: "",
            gcContact: "",
            gcPhone: "",
            gcEmail: "",
            trade: finalTrades.join(", "),
            assignedTrades: finalTrades,
            status: "active",
            emergencyHospital: { name: "", address: "", phone: "", distanceMiles: 0 },
            urgentCare: {
              name: clinicName.trim(),
              address: clinicAddress.trim(),
              phone: clinicPhone.trim(),
            },
            musterPoint: "",
            utilityEmergency: "",
            accessGateInstructions: "",
            companyName: companyName || undefined,
            activeCrewCount: 0,
          }

      await saveJobsite(updatedSite)
      if (isCreatingNew) {
        setActiveJobId(updatedSite.id)
      }
      showToast(
        isCreatingNew ? "Jobsite Created" : "Jobsite Setup Saved",
        clinicName.trim()
          ? `Designated clinic: ${clinicName.trim()}`
          : `${updatedSite.name} updated.`,
        "success"
      )
      closeEditor()
    } finally {
      setIsSaving(false)
    }
  }

  const handleSelectJob = (id: string) => {
    const target = jobsites.find((j: JobSite) => j.id === id)
    setActiveJobId(id)
    setIsJobSheetOpen(false)
    if (target) {
      showToast(
        language === "es" ? "Obra Actualizada" : "Active Jobsite Selected",
        `${target.name}`,
        "info"
      )
    }
  }

  return (
    <Sheet
      open={isJobSheetOpen}
      onOpenChange={(open) => {
        if (!open) closeEditor()
        setIsJobSheetOpen(open)
      }}
      side="bottom"
    >
      <SheetHeader className="mb-3">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Building2 className="size-5" />
            </div>
            <div className="min-w-0">
              <SheetTitle className="text-base font-bold text-foreground">
                {editingJob || isCreatingNew
                  ? language === "es"
                    ? "Configuración de Obra y Clínica"
                    : "Jobsite & Occupational Clinic Setup"
                  : language === "es"
                  ? "Seleccionar Proyecto de Hoy"
                  : "Select Active Jobsite"}
              </SheetTitle>
              <SheetDescription className="text-xs text-muted-foreground mt-0.5">
                {editingJob || isCreatingNew
                  ? "Enter project details and the company-designated occupational clinic."
                  : language === "es"
                  ? "Todos los formularios de seguridad y rutas de emergencia se sincronizan con esta obra."
                  : "All safety checklists, crew logs, and emergency routes sync to this location."}
              </SheetDescription>
            </div>
          </div>

          {!editingJob && !isCreatingNew && isOfficeStaff && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={openNewJobForm}
              className="h-8 px-2.5 rounded-xl text-[11px] font-bold gap-1 shrink-0 cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>New Jobsite</span>
            </Button>
          )}
        </div>
      </SheetHeader>

      {editingJob || isCreatingNew ? (
        <form onSubmit={handleSaveJobsite} className="space-y-3 py-1">
          <div className="rounded-2xl border border-border/80 bg-card p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Jobsite Details
              </span>
              <button
                type="button"
                onClick={closeEditor}
                className="text-muted-foreground hover:text-foreground cursor-pointer p-1"
                aria-label="Cancel jobsite setup"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-semibold text-foreground">Jobsite Name *</label>
                <Input
                  value={jobName}
                  onChange={(e) => setJobName(e.target.value)}
                  placeholder="e.g. Apex Tower Phase 2"
                  className="text-xs h-9 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Job #</label>
                <Input
                  value={jobNumber}
                  onChange={(e) => setJobNumber(e.target.value)}
                  placeholder="JOB-101"
                  className="text-xs h-9 rounded-xl font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Street Address</label>
                <Input
                  value={jobAddress}
                  onChange={(e) => setJobAddress(e.target.value)}
                  placeholder="123 Main St"
                  className="text-xs h-9 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">City, State, ZIP</label>
                <Input
                  value={jobCityStateZip}
                  onChange={(e) => setJobCityStateZip(e.target.value)}
                  placeholder="Los Angeles, CA 90017"
                  className="text-xs h-9 rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Superintendent</label>
                <Input
                  value={superintendent}
                  onChange={(e) => setSuperintendent(e.target.value)}
                  placeholder="Site Superintendent Name"
                  className="text-xs h-9 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Superintendent Phone</label>
                <Input
                  value={superPhone}
                  onChange={(e) => setSuperPhone(e.target.value)}
                  placeholder="(213) 555-0100"
                  className="text-xs h-9 rounded-xl font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5 pt-1 border-t border-border/50">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-foreground">
                  Assigned Trades (V4 Checklists)
                </label>
                <span className="text-[10px] font-bold text-primary">
                  {assignedTrades.length} selected
                </span>
              </div>
              <p className="text-[10.5px] text-muted-foreground">
                One-Time Setup &amp; Daily Checks auto-load in Foreman&apos;s Today&apos;s Tasks for selected trades.
              </p>
              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pt-1 pr-1">
                {V4_CHECKLIST_TRADES.map((tr) => {
                  const selected = assignedTrades.includes(tr)
                  return (
                    <button
                      key={tr}
                      type="button"
                      onClick={() => handleToggleTradeSelection(tr)}
                      className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold border transition-all cursor-pointer ${
                        selected
                          ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                          : "bg-muted/40 text-muted-foreground border-border hover:text-foreground"
                      }`}
                    >
                      {tr}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-primary/30 bg-primary/5 p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
              <Stethoscope className="size-4 shrink-0" />
              <span>Company-Designated Occupational Clinic</span>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Clinic Name</label>
              <Input
                value={clinicName}
                onChange={(e) => setClinicName(e.target.value)}
                placeholder="e.g. Concentra Occupational Health"
                className="text-xs h-9 rounded-xl bg-background"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Clinic Address</label>
                <Input
                  value={clinicAddress}
                  onChange={(e) => setClinicAddress(e.target.value)}
                  placeholder="Clinic street address"
                  className="text-xs h-9 rounded-xl bg-background"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Clinic Phone</label>
                <Input
                  value={clinicPhone}
                  onChange={(e) => setClinicPhone(e.target.value)}
                  placeholder="(213) 555-2825"
                  className="text-xs h-9 rounded-xl font-mono bg-background"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={closeEditor}
              className="flex-1 h-10 rounded-xl text-xs font-bold cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="flex-1 h-10 rounded-xl text-xs font-bold cursor-pointer"
            >
              {isSaving ? "Saving..." : isCreatingNew ? "Create Jobsite" : "Save Jobsite Setup"}
            </Button>
          </div>
        </form>
      ) : (
        <div className="space-y-3 py-1">
          {jobsites.map((job: JobSite) => {
            const isSelected = job.id === activeJob?.id
            const isCompleted = job.status === "completed"
            const editable = canEditJobsite(job)

            return (
              <div
                key={job.id}
                onClick={() => !isCompleted && handleSelectJob(job.id)}
                className={`group relative rounded-2xl border transition-all text-left p-4 cursor-pointer overflow-hidden ${
                  isCompleted
                    ? "opacity-50 bg-muted/20 border-border cursor-not-allowed"
                    : isSelected
                    ? "border-primary/50 bg-gradient-to-b from-primary/[0.05] to-transparent ring-1 ring-primary/20 shadow-sm"
                    : "border-border/70 bg-card hover:border-primary/30 hover:bg-muted/20 hover:shadow-xs active:scale-[0.99]"
                }`}
              >
                {/* Top Row: Title & Selection Radio Pill */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-bold text-foreground leading-snug tracking-tight">
                      {job.name}
                    </h4>
                    {/* Badges strip */}
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      <span className="font-mono text-[10px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                        #{job.jobNumber}
                      </span>
                      {(() => {
                        const siteTrades = parseAssignedTrades(job.assignedTrades, job.trade)
                        return (
                          <>
                            <span className="text-[10px] font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-md">
                              {siteTrades[0]}
                            </span>
                            {siteTrades.length > 1 && (
                              <span className="text-[10px] font-bold text-indigo-700 bg-indigo-500/10 px-2 py-0.5 rounded-md">
                                +{siteTrades.length - 1} trades
                              </span>
                            )}
                          </>
                        )
                      })()}
                      {isSelected && (
                        <span className="text-[10px] font-bold text-primary flex items-center gap-1 bg-primary/10 px-2 py-0.5 rounded-md">
                          <Sparkles className="size-2.5" />
                          {language === "es" ? "Activo Hoy" : "Active Today"}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Edit & Selection Circle Icon */}
                  <div className="flex items-center gap-2 shrink-0 mt-0.5">
                    {editable && (
                      <button
                        type="button"
                        onClick={(e) => openEditorForJob(job, e)}
                        className="px-2 py-1 rounded-lg border border-border/80 bg-background hover:bg-muted text-[10.5px] font-semibold text-foreground flex items-center gap-1 cursor-pointer"
                        title="Edit jobsite & designated occupational clinic"
                      >
                        <Pencil className="size-3 text-primary" />
                        <span>Setup</span>
                      </button>
                    )}
                    {isSelected ? (
                      <div className="size-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
                        <Check className="size-3.5 stroke-[2.5]" />
                      </div>
                    ) : (
                      <div className="size-6 rounded-full border-2 border-muted-foreground/30 group-hover:border-primary/50 transition-colors" />
                    )}
                  </div>
                </div>

                {/* Physical Location */}
                <div className="mt-2.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin className="size-3.5 text-primary shrink-0" />
                  <span className="truncate">
                    {job.address}, {job.cityStateZip}
                  </span>
                </div>

                {/* Divider */}
                <div className="border-t border-border/60 my-3" />

                {/* Leadership & GC Details */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="size-6 rounded-md bg-muted/60 flex items-center justify-center shrink-0 text-muted-foreground">
                      <HardHat className="size-3.5" />
                    </div>
                    <div className="min-w-0 truncate">
                      <span className="text-[9.5px] uppercase font-semibold text-muted-foreground/70 block">
                        Superintendent
                      </span>
                      <span className="font-semibold text-foreground truncate block">
                        {job.superintendent || "Site Lead"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 min-w-0">
                    <div className="size-6 rounded-md bg-muted/60 flex items-center justify-center shrink-0 text-muted-foreground">
                      <Building2 className="size-3.5" />
                    </div>
                    <div className="min-w-0 truncate">
                      <span className="text-[9.5px] uppercase font-semibold text-muted-foreground/70 block">
                        General Contractor
                      </span>
                      <span className="font-semibold text-foreground truncate block">
                        {job.gcCompany || "Prime Contractor"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Designated Occupational Clinic & Trauma Center Strips */}
                <div className="mt-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-primary/5 border border-primary/20 text-[11px]">
                    <div className="flex items-center gap-2 min-w-0">
                      <Stethoscope className="size-3.5 text-primary shrink-0" />
                      <span className="truncate text-foreground font-medium">
                        {job.urgentCare?.name || "No designated occupational clinic set"}
                      </span>
                    </div>
                    {job.urgentCare?.phone && (
                      <span className="font-mono text-[10.5px] font-semibold text-primary shrink-0">
                        {job.urgentCare.phone}
                      </span>
                    )}
                  </div>

                  {job.emergencyHospital?.name && (
                    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-muted/30 border border-border/50 text-[11px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <Hospital className="size-3.5 text-destructive shrink-0" />
                        <span className="truncate text-foreground font-medium">
                          {job.emergencyHospital.name}
                        </span>
                      </div>
                      <span className="font-mono text-[10.5px] font-semibold text-primary shrink-0">
                        {job.emergencyHospital.distanceMiles || 1.5} mi away
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </Sheet>
  )
}
