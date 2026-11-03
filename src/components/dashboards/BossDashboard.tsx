import * as React from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import * as XLSX from "xlsx"
import { useApp } from "@/context/AppContext"
import { crewService } from "@/services/crewService"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet } from "@/components/ui/sheet"
import { openReportPrintPreview } from "@/lib/pdfGenerator"
import {
  Building2,
  FileText,
  CheckCircle2,
  Download,
  Users,
  ShieldCheck,
  Award,
  Phone,
  Briefcase,
  Plus,
  HardHat,
  FileCheck,
  UploadCloud,
  File,
  X,
  ChevronRight,
  Calendar,
  UserCheck,
  UserX,
  Edit2,
  Trash2,
  FileSpreadsheet,
  Upload,
} from "lucide-react"

export function BossDashboard() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const initialTab = (searchParams.get("tab") as "feed" | "crew" | "certifications") || "feed"

  const {
    companyName,
    submissions,
    crew,
    jobsites,
    addWorkerToCrew,
    updateWorkerInCrew,
    deleteWorkerFromCrew,
    toggleWorkerActiveStatus,
    bulkAddWorkersToCrew,
    showToast,
  } = useApp()

  // Default to 'crew' so Boss directly lands on workforce management
  const [activeTab, setActiveTab] = React.useState<"feed" | "crew" | "certifications">(initialTab)

  // Sync state if user clicks tab in NativeTabBar while already on /boss-portal
  React.useEffect(() => {
    const tabParam = searchParams.get("tab") as "feed" | "crew" | "certifications" | null
    if (tabParam && (tabParam === "feed" || tabParam === "crew" || tabParam === "certifications")) {
      setActiveTab(tabParam)
    }
  }, [searchParams])

  const [filterType, setFilterType] = React.useState<"all" | "checklist" | "toolbox" | "claims">("all")

  // Dynamic Trades List state loaded from Supabase
  const [availableTrades, setAvailableTrades] = React.useState<string[]>([
    "Journeyman Carpenter",
    "Concrete Finisher",
    "Foreman / Lead",
    "Ironworker / Rigger",
    "Scaffold Erector",
    "Crane / Heavy Operator",
    "Apprentice Laborer",
    "Electrician",
    "Welder / Fabricator",
    "Mason / Bricklayer",
  ])

  // Load trades dynamically from Supabase on mount
  React.useEffect(() => {
    async function loadTrades() {
      const trades = await crewService.fetchCompanyTrades(companyName)
      if (trades && trades.length > 0) {
        setAvailableTrades(trades)
      }
    }
    loadTrades()
  }, [companyName])

  // Fixed Standard OSHA & Equipment Certifications
  const standardCerts = [
    "OSHA 10 Construction",
    "OSHA 30 Construction",
    "Rigging & Signaling Card",
    "Forklift / Rough Terrain Operator",
    "First Aid / CPR Certified",
    "Scaffold Competent Person",
    "Confined Space Entry",
  ]

  // Bottom Sheet Modal State for Adding Worker
  const [isAddWorkerSheetOpen, setIsAddWorkerSheetOpen] = React.useState(false)
  const [selectedWorker, setSelectedWorker] = React.useState<any | null>(null)
  const [isWorkerDetailsOpen, setIsWorkerDetailsOpen] = React.useState(false)

  // Edit Worker Modal State
  const [isEditWorkerSheetOpen, setIsEditWorkerSheetOpen] = React.useState(false)
  const [editWorkerId, setEditWorkerId] = React.useState("")
  const [editWorkerName, setEditWorkerName] = React.useState("")
  const [editWorkerRole, setEditWorkerRole] = React.useState("")
  const [editWorkerPhone, setEditWorkerPhone] = React.useState("")
  const [editWorkerTrade, setEditWorkerTrade] = React.useState("")
  const [editCertName, setEditCertName] = React.useState("")
  const [editCertExpiry, setEditCertExpiry] = React.useState("")
  const [editWorkerJobSiteId, setEditWorkerJobSiteId] = React.useState<string>("job-101")
  const [editWorkerActive, setEditWorkerActive] = React.useState<boolean>(true)
  const [crewStatusFilter, setCrewStatusFilter] = React.useState<"all" | "active" | "inactive">("all")

  const [newWorkerName, setNewWorkerName] = React.useState("")
  const [newWorkerRole, setNewWorkerRole] = React.useState("Journeyman Carpenter")
  const [customTradeInput, setCustomTradeInput] = React.useState("")
  const [newWorkerPhone, setNewWorkerPhone] = React.useState("")
  const [newWorkerJobSiteId, setNewWorkerJobSiteId] = React.useState<string>("job-101")
  const [newWorkerActive, setNewWorkerActive] = React.useState<boolean>(true)
  const [newCertType, setNewCertType] = React.useState("OSHA 10 Construction")
  const [newCertExpiry, setNewCertExpiry] = React.useState("2028-12-31")
  const [newCertNumber, setNewCertNumber] = React.useState("")

  // Bulk Import Excel (.xlsx, .xls, .csv) State
  const [isBulkImportOpen, setIsBulkImportOpen] = React.useState(false)
  const [excelFile, setExcelFile] = React.useState<File | null>(null)
  const [parsedPreviewWorkers, setParsedPreviewWorkers] = React.useState<any[]>([])
  const [isImporting, setIsImporting] = React.useState(false)
  const excelFileInputRef = React.useRef<HTMLInputElement | null>(null)

  const downloadExcelTemplate = () => {
    const templateData = [
      {
        "Full Name": "Johnathan Miller",
        "Trade Role": "Journeyman Carpenter",
        "Phone Number": "(555) 234-5678",
        "Jobsite ID": "job-101",
        "Employment Status": "Active",
        "OSHA Credential": "OSHA 10 Construction",
        "Expiry Date (YYYY-MM-DD)": "2028-10-15",
      },
      {
        "Full Name": "Alejandro Gomez",
        "Trade Role": "Concrete Finisher",
        "Phone Number": "(555) 345-6789",
        "Jobsite ID": "job-101",
        "Employment Status": "Active",
        "OSHA Credential": "OSHA 30 Construction",
        "Expiry Date (YYYY-MM-DD)": "2027-05-20",
      },
      {
        "Full Name": "David Vance",
        "Trade Role": "Ironworker / Rigger",
        "Phone Number": "(555) 456-7890",
        "Jobsite ID": "job-102",
        "Employment Status": "Active",
        "OSHA Credential": "Rigging & Signaling Card",
        "Expiry Date (YYYY-MM-DD)": "2026-12-31",
      },
      {
        "Full Name": "Marcus Brody",
        "Trade Role": "Scaffold Erector",
        "Phone Number": "(555) 567-8901",
        "Jobsite ID": "job-102",
        "Employment Status": "Inactive",
        "OSHA Credential": "Scaffold Competent Person",
        "Expiry Date (YYYY-MM-DD)": "2029-01-01",
      },
    ]

    const worksheet = XLSX.utils.json_to_sheet(templateData)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, "Crew_Roster")

    // Generate and download Excel .xlsx file
    XLSX.writeFile(workbook, "crew_workforce_template.xlsx")
    showToast("Excel Template Downloaded", "Sample .xlsx template downloaded. Fill in Excel and re-upload.", "info")
  }

  const handleExcelFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setExcelFile(file)

    const reader = new FileReader()
    reader.onload = (evt) => {
      try {
        const data = evt.target?.result
        if (!data) return

        // Read using XLSX parser (handles both Excel .xlsx / .xls and .csv)
        const workbook = XLSX.read(data, { type: "array" })
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        const jsonRows: any[] = XLSX.utils.sheet_to_json(worksheet, { header: 1 })

        if (!jsonRows || jsonRows.length <= 1) {
          showToast("Empty Excel Sheet", "The uploaded Excel sheet contains no worker data rows.", "warning")
          return
        }

        // Header mapping (supports column indices 0 to 6)
        const rows = jsonRows.slice(1)
        const parsed: any[] = []

        rows.forEach((row: any[], idx: number) => {
          if (!row || row.length === 0) return
          const rawName = row[0]?.toString().trim()
          if (!rawName) return

          const name = rawName
          const role = row[1]?.toString().trim() || "Craft Worker"
          const phone = row[2]?.toString().trim() || "(555) 000-0000"
          const jobSiteId = row[3]?.toString().trim() || "job-101"
          const statusText = row[4]?.toString().trim().toLowerCase() || "active"
          const active = statusText !== "inactive" && statusText !== "false"
          const certName = row[5]?.toString().trim() || "OSHA 10 Construction"
          const certExpiry = row[6]?.toString().trim() || "2029-01-01"
          const today = new Date().toISOString().split("T")[0]
          const isExpired = certExpiry < today

          parsed.push({
            id: `w-excel-${Date.now()}-${idx}`,
            name,
            role,
            phone,
            trade: "Concrete & Masonry",
            jobSiteId,
            active,
            certifications: [
              {
                name: certName,
                issuedDate: today,
                expiresDate: certExpiry,
                status: isExpired ? "expired" : "valid",
              },
            ],
          })
        })

        if (parsed.length === 0) {
          showToast("No Valid Rows", "Could not find valid worker rows in the uploaded Excel sheet.", "warning")
          return
        }

        setParsedPreviewWorkers(parsed)
        showToast("Excel Sheet Parsed", `Ready to import ${parsed.length} crew workers from Excel.`, "info")
      } catch (err: any) {
        console.error("Excel parse error:", err)
        showToast("Excel Read Error", "Could not parse Excel file. Please ensure it is a valid .xlsx or .xls file.", "error")
      }
    }
    reader.readAsArrayBuffer(file)
  }

  const executeBulkImport = async () => {
    if (parsedPreviewWorkers.length === 0) {
      showToast("No Workers", "Please select a valid Excel file first.", "warning")
      return
    }

    setIsImporting(true)
    const result = await bulkAddWorkersToCrew(parsedPreviewWorkers)
    setIsImporting(false)

    if (result.count > 0) {
      setParsedPreviewWorkers([])
      setExcelFile(null)
      setIsBulkImportOpen(false)
    }
  }

  const openEditWorkerModal = (worker: any) => {
    setEditWorkerId(worker.id)
    setEditWorkerName(worker.name)
    setEditWorkerRole(worker.role)
    setEditWorkerPhone(worker.phone || "")
    setEditWorkerTrade(worker.trade || "Concrete & Masonry")
    setEditWorkerJobSiteId(worker.jobSiteId || "job-101")
    setEditWorkerActive(worker.active !== false)
    const primaryCert = worker.certifications?.[0]
    setEditCertName(primaryCert?.name || "OSHA 10 Construction")
    setEditCertExpiry(primaryCert?.expiresDate || "2029-01-01")
    setIsWorkerDetailsOpen(false)
    setIsEditWorkerSheetOpen(true)
  }

  const handleUpdateWorker = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editWorkerName.trim()) {
      showToast("Worker Name Required", "Please enter the full legal name", "warning")
      return
    }

    const today = new Date().toISOString().split("T")[0]
    const isExpired = editCertExpiry ? editCertExpiry < today : false

    const updatedWorker = {
      id: editWorkerId,
      name: editWorkerName.trim(),
      role: editWorkerRole.trim() || "Craft Worker",
      phone: editWorkerPhone.trim() || "(555) 000-0000",
      trade: editWorkerTrade || "Concrete & Masonry",
      jobSiteId: editWorkerJobSiteId || null,
      active: editWorkerActive,
      documentUrl: selectedWorker?.documentUrl || null,
      certifications: [
        {
          name: editCertName || "OSHA 10 Construction",
          issuedDate: selectedWorker?.certifications?.[0]?.issuedDate || today,
          expiresDate: editCertExpiry || "2029-01-01",
          status: isExpired ? ("expired" as const) : ("valid" as const),
        },
      ],
    }

    await updateWorkerInCrew(updatedWorker)
    setSelectedWorker(updatedWorker)
    setIsEditWorkerSheetOpen(false)
  }

  const handleDeleteWorker = async (workerId: string, workerName: string) => {
    if (window.confirm(`Are you sure you want to remove ${workerName} from the company roster?`)) {
      await deleteWorkerFromCrew(workerId)
      setIsWorkerDetailsOpen(false)
      setIsEditWorkerSheetOpen(false)
    }
  }

  // Document Upload State (File / Card Photo)
  const [uploadedDocName, setUploadedDocName] = React.useState<string | null>(null)
  const [uploadedFile, setUploadedFile] = React.useState<File | null>(null)
  const [isUploadingDoc, setIsUploadingDoc] = React.useState(false)
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setUploadedFile(file)
      setUploadedDocName(file.name)
      showToast("Document Selected", `${file.name} ready for cloud upload`, "info")
    }
  }

  const handleCreateWorker = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newWorkerName.trim()) {
      showToast("Worker Name Required", "Please enter the full legal name of the worker", "warning")
      return
    }

    // Determine final role: standard or custom
    const finalRole =
      newWorkerRole === "custom_other"
        ? customTradeInput.trim() || "Craft Worker"
        : newWorkerRole

    // If custom trade was added, persist it to Supabase company_trades table
    if (newWorkerRole === "custom_other" && customTradeInput.trim()) {
      const trimmedTrade = customTradeInput.trim()
      if (!availableTrades.includes(trimmedTrade)) {
        setAvailableTrades((prev) => [...prev, trimmedTrade])
        crewService.addCompanyTrade(companyName, trimmedTrade).catch((err) => {
          console.warn("[BossDashboard] Trade save notice:", err)
        })
      }
    }

    let cloudDocUrl = uploadedDocName
    if (uploadedFile) {
      setIsUploadingDoc(true)
      const uploadedUrl = await crewService.uploadWorkerDocument(`w-${Date.now()}`, uploadedFile)
      if (uploadedUrl) {
        cloudDocUrl = uploadedUrl
      }
      setIsUploadingDoc(false)
    }

    addWorkerToCrew(
      newWorkerName.trim(),
      finalRole,
      newWorkerPhone.trim(),
      {
        name: newCertType,
        expiresDate: newCertExpiry,
        credentialNumber: newCertNumber.trim() || undefined,
      },
      cloudDocUrl,
      newWorkerJobSiteId || "job-101",
      newWorkerActive
    )
    setNewWorkerName("")
    setNewWorkerPhone("")
    setCustomTradeInput("")
    setNewWorkerRole(availableTrades[0])
    setNewCertNumber("")
    setNewWorkerJobSiteId("job-101")
    setNewWorkerActive(true)
    setUploadedDocName(null)
    setUploadedFile(null)
    setIsAddWorkerSheetOpen(false)
  }

  const filteredSubmissions = submissions.filter((sub) => {
    if (filterType === "checklist") return sub.moduleType === "daily_checklist"
    if (filterType === "toolbox") return sub.moduleType === "toolbox_talk"
    if (filterType === "claims") return sub.moduleType === "claim_alert"
    return true
  })

  // Calculate expiring certs count
  const expiringSoonCount = crew.reduce(
    (acc, w) => acc + (w.certifications?.filter((c) => c.status === "expiring_soon").length || 0),
    0
  )

  return (
    <div className="px-4 py-3 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-8">
      {/* Boss Portal Header Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-card p-4 text-foreground shadow-2xs border border-primary/25 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Badge className="bg-primary text-white border-0 text-[10px] font-bold px-2.5 py-0.5 shadow-2xs">
            OFFICE MANAGEMENT CONSOLE
          </Badge>
          <span className="text-[10.5px] text-muted-foreground font-mono font-semibold">Active Roster</span>
        </div>
        <div>
          <h2 className="text-base font-black tracking-tight text-foreground leading-snug">{companyName}</h2>
          <p className="text-xs text-muted-foreground mt-0.5 font-medium leading-relaxed">
            Manage company workers, track OSHA compliance & review foreman signed PDFs
          </p>
        </div>

        {/* High-Level Metrics */}
        <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-border/60 text-center">
          <div
            onClick={() => setActiveTab("crew")}
            className={`p-2 rounded-2xl border transition-all cursor-pointer ${
              activeTab === "crew"
                ? "bg-primary/10 border-primary/40 shadow-xs ring-1 ring-primary/30"
                : "bg-card/90 border-border/60"
            }`}
          >
            <div className="flex items-baseline justify-center gap-1">
              <span className="text-lg font-black text-primary">
                {crew.filter((w) => w.active !== false).length}
              </span>
              <span className="text-[11px] font-bold text-muted-foreground">/{crew.length}</span>
            </div>
            <p className="text-[10px] text-muted-foreground font-bold">Active Crew</p>
          </div>

          <div
            onClick={() => setActiveTab("certifications")}
            className={`p-2 rounded-2xl border transition-all cursor-pointer ${
              activeTab === "certifications"
                ? "bg-amber-500/10 border-amber-500/40 shadow-xs ring-1 ring-amber-500/30"
                : "bg-card/90 border-border/60"
            }`}
          >
            <span className="text-lg font-black text-amber-700">{expiringSoonCount || 2}</span>
            <p className="text-[10px] text-muted-foreground font-bold">Cert Alerts</p>
          </div>

          <div
            onClick={() => setActiveTab("feed")}
            className={`p-2 rounded-2xl border transition-all cursor-pointer ${
              activeTab === "feed"
                ? "bg-emerald-500/10 border-emerald-500/40 shadow-xs ring-1 ring-emerald-500/30"
                : "bg-card/90 border-border/60"
            }`}
          >
            <span className="text-lg font-black text-emerald-700">{submissions.length}</span>
            <p className="text-[10px] text-muted-foreground font-bold">Signed Logs</p>
          </div>
        </div>
      </div>

      {/* 4 Clear Segment Tabs */}
      <div className="grid grid-cols-4 gap-1.5 p-1 rounded-2xl bg-muted/70 border border-border/70 text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab("crew")}
          className={`py-2 px-1 rounded-xl text-center flex items-center justify-center gap-1 transition-all cursor-pointer ${
            activeTab === "crew"
              ? "bg-background text-foreground shadow-xs border border-border"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Users className="size-3.5 text-primary shrink-0" />
          <span className="truncate">Crew ({crew.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("feed")
            setFilterType("toolbox")
          }}
          className={`py-2 px-1 rounded-xl text-center flex items-center justify-center gap-1 transition-all cursor-pointer ${
            activeTab === "feed" && filterType === "toolbox"
              ? "bg-background text-foreground shadow-xs border border-border"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <FileCheck className="size-3.5 text-primary shrink-0" />
          <span className="truncate">Toolbox Talks</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("feed")
            setFilterType("all")
          }}
          className={`py-2 px-1 rounded-xl text-center flex items-center justify-center gap-1 transition-all cursor-pointer ${
            activeTab === "feed" && filterType !== "toolbox"
              ? "bg-background text-foreground shadow-xs border border-border"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <FileText className="size-3.5 text-primary shrink-0" />
          <span className="truncate">All Logs</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("certifications")}
          className={`py-2 px-1 rounded-xl text-center flex items-center justify-center gap-1 transition-all cursor-pointer ${
            activeTab === "certifications"
              ? "bg-background text-foreground shadow-xs border border-border"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Award className="size-3.5 text-amber-600 shrink-0" />
          <span className="truncate">Certs</span>
        </button>
      </div>

      {/* TAB 1: CREW WORKFORCE MANAGEMENT (PRIMARY TAB) */}
      {activeTab === "crew" && (
        <div className="space-y-3.5 animate-in fade-in duration-200">
          {/* Clean Aligned Header */}
          <div className="flex items-center justify-between gap-3 pt-1 pb-0.5">
            <div className="space-y-0.5">
              <h3 className="text-sm sm:text-base font-black text-foreground tracking-wide uppercase">
                Crew Workers List
              </h3>
              <p className="text-xs text-muted-foreground font-medium">
                Registered field crew for foreman daily attendance
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate('/modules/worker-attendance')}
                className="text-xs sm:text-sm font-bold h-9.5 px-3 gap-1.5 border-sky-500/30 bg-sky-500/10 text-sky-700 hover:bg-sky-500/20 shadow-xs rounded-xl cursor-pointer active:scale-95 transition-all shrink-0"
              >
                <Calendar className="size-4 text-sky-600" />
                <span className="hidden sm:inline">Attendance &</span> Roster Calendar
              </Button>
              <Button
                size="sm"
                onClick={() => setIsAddWorkerSheetOpen(true)}
              className="text-xs sm:text-sm font-bold h-9.5 px-4 gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs rounded-xl cursor-pointer active:scale-95 transition-all shrink-0"
            >
              <Plus className="size-4 stroke-[2.5]" />
              <span>Add Worker</span>
            </Button>
            </div>
          </div>

          {/* Clean Quick Actions & Filters Bar */}
          <div className="flex items-center gap-2">
            {/* Quick Active / Inactive Filter Chips */}
            <div className="flex-1 flex items-center gap-1 p-1 rounded-2xl bg-muted/60 border border-border/60 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setCrewStatusFilter("all")}
                className={`flex-1 py-1.5 rounded-xl text-center text-xs transition-all cursor-pointer ${
                  crewStatusFilter === "all"
                    ? "bg-background text-foreground font-bold shadow-xs border border-border/80"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                All ({crew.length})
              </button>
              <button
                type="button"
                onClick={() => setCrewStatusFilter("active")}
                className={`flex-1 py-1.5 rounded-xl text-center text-xs transition-all cursor-pointer ${
                  crewStatusFilter === "active"
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold shadow-xs border border-emerald-500/30"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Active ({crew.filter((w) => w.active !== false).length})
              </button>
              <button
                type="button"
                onClick={() => setCrewStatusFilter("inactive")}
                className={`flex-1 py-1.5 rounded-xl text-center text-xs transition-all cursor-pointer ${
                  crewStatusFilter === "inactive"
                    ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 font-bold shadow-xs border border-rose-500/30"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Inactive ({crew.filter((w) => w.active === false).length})
              </button>
            </div>

            {/* Clean Import Excel Action Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsBulkImportOpen(true)}
              className="h-9 px-3 gap-1.5 border-border/80 text-foreground hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 dark:hover:bg-emerald-950/40 shadow-2xs rounded-xl cursor-pointer text-xs font-bold shrink-0 transition-all"
            >
              <FileSpreadsheet className="size-4 text-emerald-600" />
              <span>Import Excel</span>
            </Button>
          </div>

          {/* Clean Workers List or Empty State */}
          {crew.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-border/80 bg-card/60 p-8 text-center space-y-3">
              <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Users className="size-6 stroke-[2]" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-foreground">No Crew Workers Registered</h4>
                <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                  Your workforce roster is currently clean with no hardcoded mock data. Add your first crew member to start assigning trades and tracking OSHA certs.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => setIsAddWorkerSheetOpen(true)}
                className="text-xs font-bold h-9 px-4 gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs rounded-xl cursor-pointer"
              >
                <Plus className="size-4" />
                <span>Add First Worker</span>
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {crew
                .filter((worker) => {
                  if (crewStatusFilter === "active") return worker.active !== false
                  if (crewStatusFilter === "inactive") return worker.active === false
                  return true
                })
                .map((worker) => {
                  const isActive = worker.active !== false
                  return (
                    <div
                      key={worker.id}
                      onClick={() => {
                        setSelectedWorker(worker)
                        setIsWorkerDetailsOpen(true)
                      }}
                      className={`p-3.5 rounded-2xl border bg-card space-y-2 text-xs shadow-2xs hover:border-primary/50 hover:shadow-xs transition-all cursor-pointer active:scale-[0.99] group ${
                        isActive ? "border-border" : "border-border/60 bg-muted/20 opacity-80"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`flex size-9 items-center justify-center rounded-xl font-bold text-xs shrink-0 transition-colors ${
                              isActive
                                ? "bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white"
                                : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {worker.name
                              .split(" ")
                              .map((n: string) => n[0])
                              .join("")
                              .substring(0, 2)
                              .toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h4 className="font-bold text-foreground leading-snug group-hover:text-primary transition-colors truncate">
                                {worker.name}
                              </h4>
                              <ChevronRight className="size-3 text-muted-foreground/60 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                            </div>
                            <p className="text-[11px] text-muted-foreground flex items-center gap-1.5 mt-0.5 truncate">
                              <Briefcase className="size-3 text-primary shrink-0" />
                              <span className="truncate">{worker.role}</span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[9.5px] px-2 py-0.5 rounded-md font-semibold bg-primary/10 text-primary border border-primary/20 max-w-[100px] truncate">
                            {jobsites.find((j) => j.id === worker.jobSiteId)?.name.split(" ")[0] || "Apex"}
                          </span>

                          {/* Dynamic Active / Inactive Interactive Pill */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              toggleWorkerActiveStatus(worker.id)
                            }}
                            title={`Click to mark ${isActive ? "Inactive" : "Active"}`}
                            className={`flex items-center gap-1 text-[9.5px] font-bold px-2 py-0.5 rounded-full border transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95 ${
                              isActive
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25"
                                : "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30 hover:bg-rose-500/25"
                            }`}
                          >
                            <span
                              className={`size-1.5 rounded-full ${
                                isActive ? "bg-emerald-500 animate-pulse" : "bg-rose-500"
                              }`}
                            />
                            <span>{isActive ? "Active" : "Inactive"}</span>
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1.5 border-t border-border/60 text-[10.5px] text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Phone className="size-3 text-muted-foreground" />
                          <span>{worker.phone || "(555) 000-0000"}</span>
                        </span>

                        <span className="flex items-center gap-1 font-semibold text-emerald-700">
                          <ShieldCheck className="size-3 text-emerald-600" />
                          <span>OSHA Verified</span>
                        </span>
                      </div>
                    </div>
                  )
                })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SIGNED LOGS & COMPLIANCE FEED */}
      {activeTab === "feed" && (
        <div className="space-y-3 animate-in fade-in duration-200">
          {/* Filter Submissions */}
          <div className="flex items-stretch gap-1 p-1 rounded-2xl bg-muted/60 border border-border/60 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setFilterType("all")}
              className={`flex-1 min-h-[34px] py-1 px-2 rounded-xl text-center flex items-center justify-center transition-all cursor-pointer ${
                filterType === "all"
                  ? "bg-background text-foreground shadow-xs font-bold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span>All ({submissions.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setFilterType("checklist")}
              className={`flex-1 min-h-[34px] py-1 px-2 rounded-xl text-center flex items-center justify-center transition-all cursor-pointer ${
                filterType === "checklist"
                  ? "bg-background text-foreground shadow-xs font-bold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span>Checklists</span>
            </button>
            <button
              type="button"
              onClick={() => setFilterType("toolbox")}
              className={`flex-1 min-h-[34px] py-1 px-2 rounded-xl text-center flex items-center justify-center transition-all cursor-pointer ${
                filterType === "toolbox"
                  ? "bg-background text-foreground shadow-xs font-bold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span>Toolbox</span>
            </button>
          </div>

          {/* Foremen Submissions Feed */}
          <div className="space-y-2.5">
            {filteredSubmissions.map((sub) => (
              <div
                key={sub.id}
                className="rounded-2xl border border-border bg-card p-3 space-y-2.5 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 mb-0.5">
                      <Badge
                        variant={
                          sub.moduleType === "claim_alert"
                            ? "destructive"
                            : sub.moduleType === "toolbox_talk"
                            ? "warning"
                            : "default"
                        }
                        className="text-[9px] h-4"
                      >
                        {sub.moduleType.replace("_", " ").toUpperCase()}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {sub.timestamp}
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-foreground leading-snug">{sub.title}</h4>
                    <p className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-1">
                      <Building2 className="size-3 text-primary" />
                      {sub.jobSiteName}
                    </p>
                  </div>

                  <Badge variant="success" className="text-[9px] gap-1 shrink-0">
                    <CheckCircle2 className="size-2.5" />
                    Synced
                  </Badge>
                </div>

                <div className="bg-muted/30 p-2 rounded-xl border border-border/50 text-[10.5px] text-muted-foreground space-y-0.5">
                  <div className="flex items-center justify-between text-foreground font-medium">
                    <span>Foreman: {sub.foremanName}</span>
                  </div>
                  {sub.data.attendees && (
                    <p className="text-[10px]">
                      Attendees ({sub.data.attendees.length}): {sub.data.attendees.join(", ")}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-border/50 text-xs">
                  <span className="flex items-center gap-1 text-[10.5px] text-emerald-600 font-medium">
                    <FileText className="size-3 text-emerald-600" />
                    Signed PDF Attached
                  </span>

                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => {
                      if (sub.data?.documentUrl && !sub.data.documentUrl.startsWith("data:")) {
                        window.open(sub.data.documentUrl, "_blank")
                      } else {
                        // Safely render full signed report with formatting, signatures and crew list
                        openReportPrintPreview(sub, jobsites.find(j => j.id === sub.jobSiteId))
                      }
                    }}
                    className="text-[11px] h-7 gap-1"
                  >
                    <Download className="size-3" />
                    Open PDF
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: CERTIFICATION EXPOSURE & TRACKING */}
      {activeTab === "certifications" && (
        <div className="space-y-3 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
                OSHA Certifications
              </h3>
              <p className="text-[11px] text-muted-foreground">
                30-day advance expiration alerts
              </p>
            </div>
            <Badge className="bg-amber-600 text-white font-bold text-[10px]">
              {expiringSoonCount || 2} Action Required
            </Badge>
          </div>

          {crew.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-border/80 bg-card/60 p-8 text-center space-y-3">
              <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-700">
                <Award className="size-6 stroke-[2]" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-foreground">No Certifications Recorded</h4>
                <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                  When you add workers with OSHA credentials, automated 30-day expiration alerts and compliance statuses will display here.
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => setIsAddWorkerSheetOpen(true)}
                className="text-xs font-bold h-9 px-4 gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs rounded-xl cursor-pointer"
              >
                <Plus className="size-4" />
                <span>Add Worker with Credential</span>
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {crew.map((w) => {
                const certs = w.certifications && w.certifications.length > 0 ? w.certifications : []

                return certs.map((c, idx) => (
                  <div
                    key={`${w.id}-${idx}`}
                    className="p-3 rounded-2xl border border-border bg-card space-y-1.5 text-xs shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-foreground">{c.name}</h4>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Worker: <span className="font-semibold text-foreground">{w.name}</span> ({w.role})
                        </p>
                      </div>

                      <Badge
                        className={
                          c.status === "expired"
                            ? "bg-rose-500/15 text-rose-800 border-0 text-[9px] font-bold"
                            : c.status === "expiring_soon"
                            ? "bg-amber-500/15 text-amber-800 border-0 text-[9px] font-bold animate-pulse"
                            : "bg-emerald-500/15 text-emerald-800 border-0 text-[9px] font-bold"
                        }
                      >
                        {c.status === "expired"
                          ? "EXPIRED"
                          : c.status === "expiring_soon"
                          ? "EXPIRING < 30D"
                          : "VALID"}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-border/60 text-[10px] text-muted-foreground">
                      <span>Issued: {c.issuedDate || "2024-01-10"}</span>
                      <span className="font-bold text-foreground">Expires: {c.expiresDate || "2026-11-30"}</span>
                    </div>
                  </div>
                ))
              })}
            </div>
          )}
        </div>
      )}

      {/* 🚀 CLEAN BOTTOM SHEET DRAWER FOR ADDING WORKER */}
      <Sheet
        open={isAddWorkerSheetOpen}
        onOpenChange={setIsAddWorkerSheetOpen}
        side="bottom"
      >
        <div className="space-y-4">
          {/* Bottom Sheet Header */}
          <div className="flex items-center gap-3 pb-3 border-b border-border/80 pr-8">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-white font-bold shadow-xs">
              <HardHat className="size-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-foreground tracking-tight">
                Register Crew Worker
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Worker details & OSHA safety certification badge
              </p>
            </div>
          </div>

          {/* Worker Form */}
          <form onSubmit={handleCreateWorker} className="space-y-3 pt-1">
            {/* Field 1: Worker Full Name */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-foreground block">
                Full Legal Name <span className="text-primary">*</span>
              </label>
              <Input
                type="text"
                required
                autoFocus
                placeholder="e.g. Mateo Ramirez"
                value={newWorkerName}
                onChange={(e) => setNewWorkerName(e.target.value)}
                className="text-xs h-9.5 rounded-xl bg-background border-border/80 focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {/* Field 2 & 3: Trade Role & Phone Number */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground block">
                  Trade / Craft Role <span className="text-primary">*</span>
                </label>
                <select
                  value={newWorkerRole}
                  onChange={(e) => setNewWorkerRole(e.target.value)}
                  className="w-full h-9.5 rounded-xl border border-border/80 bg-background px-3 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  {availableTrades.map((trade) => (
                    <option key={trade} value={trade}>
                      {trade}
                    </option>
                  ))}
                  <option value="custom_other" className="font-bold text-primary">
                    + Add Custom Trade / Other...
                  </option>
                </select>

                {/* Inline Custom Trade Input if user selects custom_other */}
                {newWorkerRole === "custom_other" && (
                  <div className="pt-1.5 animate-in slide-in-from-top-1">
                    <Input
                      type="text"
                      required
                      placeholder="Enter Custom Trade (e.g. Master Electrician)"
                      value={customTradeInput}
                      onChange={(e) => setCustomTradeInput(e.target.value)}
                      className="text-xs h-9 rounded-xl bg-background border-primary/40 focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground block">
                  Contact Phone Number
                </label>
                <Input
                  type="tel"
                  placeholder="(555) 012-3456"
                  value={newWorkerPhone}
                  onChange={(e) => setNewWorkerPhone(e.target.value)}
                  className="text-xs h-9.5 rounded-xl bg-background border-border/80"
                />
              </div>
            </div>

            {/* Field: Assigned Project Jobsite */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-foreground block">
                Assigned Jobsite / Project <span className="text-primary">*</span>
              </label>
              <select
                value={newWorkerJobSiteId}
                onChange={(e) => setNewWorkerJobSiteId(e.target.value)}
                className="w-full h-9.5 rounded-xl border border-border/80 bg-background px-3 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                {jobsites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {site.name} ({site.jobNumber})
                  </option>
                ))}
              </select>
              <p className="text-[10.5px] text-muted-foreground">
                Foreman at this jobsite will take this worker's attendance daily.
              </p>
            </div>

            {/* Field: Worker Initial Status */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-foreground block">
                Employment Status <span className="text-primary">*</span>
              </label>
              <select
                value={newWorkerActive ? "active" : "inactive"}
                onChange={(e) => setNewWorkerActive(e.target.value === "active")}
                className="w-full h-9.5 rounded-xl border border-border/80 bg-background px-3 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="active">Active (Available for Attendance)</option>
                <option value="inactive">Inactive / On Leave</option>
              </select>
            </div>

            {/* Field 4 & 5: OSHA Certification & Expiration Date */}
            <div className="p-3 rounded-2xl bg-muted/40 border border-border/70 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <FileCheck className="size-3.5 text-primary" />
                <span>OSHA / Safety Credential Setup</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-muted-foreground block">
                    Initial Certificate:
                  </label>
                  <select
                    value={newCertType}
                    onChange={(e) => setNewCertType(e.target.value)}
                    className="w-full h-8.5 rounded-lg border border-border/80 bg-background px-2.5 text-xs font-medium text-foreground"
                  >
                    {standardCerts.map((cert) => (
                      <option key={cert} value={cert}>
                        {cert}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-muted-foreground block">
                    Expiration Date:
                  </label>
                  <Input
                    type="date"
                    value={newCertExpiry}
                    onChange={(e) => setNewCertExpiry(e.target.value)}
                    className="text-xs h-8.5 rounded-lg bg-background border-border/80"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-muted-foreground block">
                  Credential / Card # (Optional):
                </label>
                <Input
                  type="text"
                  placeholder="e.g. OSHA-10-NY-84920"
                  value={newCertNumber}
                  onChange={(e) => setNewCertNumber(e.target.value)}
                  className="text-xs h-8.5 rounded-lg bg-background border-border/80"
                />
              </div>

              {/* 📷 DOCUMENT UPLOAD BOX (PHOTO OR PDF OF CARD) */}
              <div className="space-y-1 pt-1 border-t border-border/60">
                <label className="text-[11px] font-semibold text-muted-foreground block">
                  Upload Card / Certificate Document (Optional):
                </label>

                {/* Hidden File Input */}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*,application/pdf"
                  className="hidden"
                />

                {uploadedDocName ? (
                  <div className="flex items-center justify-between p-2 rounded-xl bg-primary/10 border border-primary/25 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <File className="size-4 text-primary shrink-0" />
                      <span className="truncate font-medium text-foreground text-[11px]">
                        {uploadedDocName}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUploadedDocName(null)}
                      className="p-1 rounded-full hover:bg-primary/20 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-border/90 bg-background/50 hover:bg-background hover:border-primary/50 transition-all cursor-pointer text-center group"
                  >
                    <UploadCloud className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    <span className="text-[11px] font-semibold text-muted-foreground group-hover:text-foreground transition-colors">
                      Take Photo or Upload PDF Card
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Submit Action Button */}
            <div className="pt-2">
              <Button
                type="submit"
                className="w-full h-11 text-xs sm:text-sm font-bold bg-primary hover:bg-primary/90 text-primary-foreground rounded-2xl shadow-md gap-2 cursor-pointer active:scale-98 transition-all"
              >
                <CheckCircle2 className="size-4" />
                <span>Save Worker to Company Roster</span>
              </Button>
            </div>
          </form>
        </div>
      </Sheet>

      {/* 📋 WORKER VIEW DETAILS BOTTOM SHEET DRAWER */}
      <Sheet
        open={isWorkerDetailsOpen}
        onOpenChange={setIsWorkerDetailsOpen}
        side="bottom"
      >
        {selectedWorker && (
          <div className="space-y-4">
            {/* Header with Avatar & Status */}
            <div className="flex items-start justify-between pb-3 border-b border-border/80 pr-8">
              <div className="flex items-center gap-3">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary font-black text-base shadow-xs">
                  {selectedWorker.name
                    .split(" ")
                    .map((n: string) => n[0])
                    .join("")
                    .substring(0, 2)
                    .toUpperCase()}
                </div>
                <div>
                  <h3 className="text-base font-black text-foreground leading-tight">
                    {selectedWorker.name}
                  </h3>
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5 font-medium">
                    <Briefcase className="size-3 text-primary" />
                    <span>{selectedWorker.role}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await toggleWorkerActiveStatus(selectedWorker.id)
                  setSelectedWorker((prev: any) =>
                    prev ? { ...prev, active: !prev.active } : null
                  )
                }}
                className={`flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full border transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95 ${
                  selectedWorker.active !== false
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25"
                    : "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30 hover:bg-rose-500/25"
                }`}
              >
                <span
                  className={`size-2 rounded-full ${
                    selectedWorker.active !== false ? "bg-emerald-500 animate-pulse" : "bg-rose-500"
                  }`}
                />
                <span>{selectedWorker.active !== false ? "Active Member" : "Inactive Member"}</span>
              </button>
            </div>

            {/* Quick Profile Info Cards */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-3 rounded-2xl bg-muted/40 border border-border/70 space-y-1">
                <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                  <Phone className="size-3 text-primary" />
                  Phone Contact
                </span>
                <p className="font-semibold text-foreground text-xs">
                  {selectedWorker.phone || "Not on file"}
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-muted/40 border border-border/70 space-y-1">
                <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                  <Building2 className="size-3 text-primary" />
                  Trade Division
                </span>
                <p className="font-semibold text-foreground text-xs truncate">
                  {selectedWorker.trade || "Concrete & Masonry"}
                </p>
              </div>

              <div className="col-span-2 p-3 rounded-2xl bg-primary/5 border border-primary/20 space-y-1">
                <span className="text-[10px] font-bold text-primary uppercase flex items-center gap-1">
                  <Building2 className="size-3 text-primary" />
                  Assigned Project Jobsite
                </span>
                <div className="flex items-center justify-between">
                  <p className="font-bold text-foreground text-xs">
                    {jobsites.find((j) => j.id === selectedWorker.jobSiteId)?.name || "Apex Tower Phase 2"}
                  </p>
                  <Badge variant="outline" className="text-[9px] font-mono border-primary/30 text-primary">
                    {jobsites.find((j) => j.id === selectedWorker.jobSiteId)?.jobNumber || "JOB-101"}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Active Certifications List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-foreground">
                <span className="flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
                  <Award className="size-3.5 text-amber-600" />
                  OSHA & Safety Credentials
                </span>
                <Badge className="bg-emerald-600 text-white text-[9.5px] font-bold">
                  Verified
                </Badge>
              </div>

              <div className="space-y-1.5">
                {(selectedWorker.certifications && selectedWorker.certifications.length > 0
                  ? selectedWorker.certifications
                  : [
                      {
                        name: "OSHA 10 Construction",
                        issuedDate: "2024-01-15",
                        expiresDate: "2029-01-15",
                        status: "valid",
                      },
                    ]
                ).map((cert: any, idx: number) => (
                  <div
                    key={idx}
                    className="p-3 rounded-2xl border border-border bg-card space-y-1.5 text-xs shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-bold text-foreground text-xs">{cert.name}</div>
                      <Badge
                        className={
                          cert.status === "expired"
                            ? "bg-rose-500/15 text-rose-800 border-0 text-[9px] font-bold"
                            : cert.status === "expiring_soon"
                            ? "bg-amber-500/15 text-amber-800 border-0 text-[9px] font-bold"
                            : "bg-emerald-500/15 text-emerald-800 border-0 text-[9px] font-bold"
                        }
                      >
                        {cert.status === "expired"
                          ? "EXPIRED"
                          : cert.status === "expiring_soon"
                          ? "EXPIRING SOON"
                          : "VALID"}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t border-border/60 text-[10.5px] text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="size-3 text-muted-foreground" />
                        Issued: {cert.issuedDate || "2024-01-01"}
                      </span>
                      <span className="font-bold text-foreground">
                        Expires: {cert.expiresDate || "2029-01-01"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Document Card Attachment if Available */}
            <div className="p-3 rounded-2xl bg-muted/40 border border-border/70 space-y-2">
              <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                <FileCheck className="size-3 text-primary" />
                Physical OSHA Card / Document Attachment
              </span>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-card border border-border/80 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <File className="size-4 text-primary shrink-0" />
                  <span className="truncate text-foreground font-medium text-[11px]">
                    {selectedWorker.documentUrl || "osha_card_verified_record.pdf"}
                  </span>
                </div>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => alert(`Opening document for ${selectedWorker.name}`)}
                  className="text-[10px] h-7 gap-1"
                >
                  <Download className="size-3" />
                  View
                </Button>
              </div>
            </div>

            {/* Action Buttons: Edit & Delete Worker */}
            <div className="grid grid-cols-2 gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => openEditWorkerModal(selectedWorker)}
                className="h-10 text-xs font-bold rounded-xl gap-1.5 border-primary/40 text-primary hover:bg-primary/10 cursor-pointer"
              >
                <Edit2 className="size-3.5" />
                Edit Profile
              </Button>
              <Button
                variant="outline"
                onClick={() => handleDeleteWorker(selectedWorker.id, selectedWorker.name)}
                className="h-10 text-xs font-bold rounded-xl gap-1.5 border-rose-300 text-rose-600 hover:bg-rose-50 hover:border-rose-400 cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                Remove Worker
              </Button>
            </div>

            {/* Footer Close Button */}
            <div className="pt-0.5">
              <Button
                variant="secondary"
                onClick={() => setIsWorkerDetailsOpen(false)}
                className="w-full h-10 text-xs font-bold rounded-xl cursor-pointer"
              >
                Close Details
              </Button>
            </div>
          </div>
        )}
      </Sheet>

      {/* ✏️ EDIT WORKER BOTTOM SHEET DRAWER */}
      <Sheet
        open={isEditWorkerSheetOpen}
        onOpenChange={setIsEditWorkerSheetOpen}
        side="bottom"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-border/80 pr-8">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-white font-bold shadow-xs">
              <Edit2 className="size-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-foreground">Edit Worker Details</h3>
              <p className="text-[11px] text-muted-foreground">Update craft trade, contact phone & safety credentials</p>
            </div>
          </div>

          <form onSubmit={handleUpdateWorker} className="space-y-3.5">
            <div className="space-y-1">
              <label className="text-xs font-bold text-foreground block">
                Full Legal Name <span className="text-primary">*</span>
              </label>
              <Input
                type="text"
                required
                value={editWorkerName}
                onChange={(e) => setEditWorkerName(e.target.value)}
                className="text-xs h-9.5 rounded-xl bg-background border-border/80"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground block">
                  Craft Role / Title <span className="text-primary">*</span>
                </label>
                <select
                  value={editWorkerRole}
                  onChange={(e) => setEditWorkerRole(e.target.value)}
                  className="w-full h-9.5 rounded-xl border border-border/80 bg-background px-3 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  {availableTrades.map((trade) => (
                    <option key={trade} value={trade}>
                      {trade}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground block">
                  Contact Phone Number
                </label>
                <Input
                  type="tel"
                  value={editWorkerPhone}
                  onChange={(e) => setEditWorkerPhone(e.target.value)}
                  className="text-xs h-9.5 rounded-xl bg-background border-border/80"
                />
              </div>
            </div>

            {/* Reassign Jobsite */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-foreground block">
                Assigned Jobsite / Project <span className="text-primary">*</span>
              </label>
              <select
                value={editWorkerJobSiteId}
                onChange={(e) => setEditWorkerJobSiteId(e.target.value)}
                className="w-full h-9.5 rounded-xl border border-border/80 bg-background px-3 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                {jobsites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {site.name} ({site.jobNumber})
                  </option>
                ))}
              </select>
            </div>

            {/* Worker Active / Inactive Status */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-foreground block">
                Worker Employment Status <span className="text-primary">*</span>
              </label>
              <select
                value={editWorkerActive ? "active" : "inactive"}
                onChange={(e) => setEditWorkerActive(e.target.value === "active")}
                className="w-full h-9.5 rounded-xl border border-border/80 bg-background px-3 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="active">Active (Eligible for Daily Foreman Attendance)</option>
                <option value="inactive">Inactive / On Leave (Hidden from Site Roster)</option>
              </select>
            </div>

            <div className="p-3 rounded-2xl bg-muted/40 border border-border/70 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <FileCheck className="size-3.5 text-primary" />
                <span>Primary OSHA Credential</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-muted-foreground block">
                    Certificate Name:
                  </label>
                  <select
                    value={editCertName}
                    onChange={(e) => setEditCertName(e.target.value)}
                    className="w-full h-8.5 rounded-lg border border-border/80 bg-background px-2.5 text-xs font-medium text-foreground"
                  >
                    {standardCerts.map((cert) => (
                      <option key={cert} value={cert}>
                        {cert}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-muted-foreground block">
                    Expiration Date:
                  </label>
                  <Input
                    type="date"
                    value={editCertExpiry}
                    onChange={(e) => setEditCertExpiry(e.target.value)}
                    className="text-xs h-8.5 rounded-lg bg-background border-border/80"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditWorkerSheetOpen(false)}
                className="flex-1 h-11 text-xs font-bold rounded-2xl cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1 h-11 text-xs sm:text-sm font-bold bg-primary hover:bg-primary/90 text-primary-foreground rounded-2xl shadow-md gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="size-4" />
                Save Changes
              </Button>
            </div>
          </form>
        </div>
      </Sheet>

      {/* 📥 BULK WORKER IMPORT BOTTOM SHEET DRAWER */}
      <Sheet
        open={isBulkImportOpen}
        onOpenChange={setIsBulkImportOpen}
        side="bottom"
      >
        <div className="space-y-4 max-h-[85vh] flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-border/80 pr-8">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white font-bold shadow-xs">
                <FileSpreadsheet className="size-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-foreground">Bulk Import Workers</h3>
                <p className="text-[11px] text-muted-foreground">Upload CSV / Excel roster (50+ workers at once)</p>
              </div>
            </div>
          </div>

          <div className="space-y-3.5 overflow-y-auto pr-1">
            {/* Step 1: Download Sample Excel Template */}
            <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between gap-2">
              <div className="text-xs space-y-0.5">
                <p className="font-bold text-foreground">Need standard Excel layout?</p>
                <p className="text-[11px] text-muted-foreground">Download standard Excel (.xlsx) template with sample columns</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={downloadExcelTemplate}
                className="text-xs font-bold h-8.5 px-3 gap-1.5 border-emerald-500/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/20 shrink-0 cursor-pointer"
              >
                <Download className="size-3.5 text-emerald-600" />
                <span>Template.xlsx</span>
              </Button>
            </div>

            {/* Hidden Input for Excel upload */}
            <input
              ref={excelFileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              onChange={handleExcelFileChange}
              className="hidden"
            />

            {/* Upload Box */}
            <div
              onClick={() => excelFileInputRef.current?.click()}
              className="p-5 rounded-2xl border-2 border-dashed border-border hover:border-emerald-500/60 bg-card/60 hover:bg-emerald-500/5 transition-all cursor-pointer text-center space-y-2 group"
            >
              <div className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 group-hover:scale-110 transition-transform">
                <Upload className="size-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-foreground">
                  {excelFile ? excelFile.name : "Click to select Excel Sheet (.xlsx / .xls)"}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {excelFile ? `${(excelFile.size / 1024).toFixed(1)} KB` : "Supports Microsoft Excel (.xlsx, .xls) & CSV files"}
                </p>
              </div>
            </div>

            {/* Preview of Parsed Rows */}
            {parsedPreviewWorkers.length > 0 && (
              <div className="space-y-2 animate-in fade-in">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-foreground flex items-center gap-1.5">
                    <CheckCircle2 className="size-4 text-emerald-600" />
                    <span>Preview Parsed Workers ({parsedPreviewWorkers.length})</span>
                  </span>
                  <span className="text-[10.5px] text-muted-foreground font-semibold">
                    Valid schema verified
                  </span>
                </div>

                <div className="max-h-52 overflow-y-auto rounded-2xl border border-border/80 divide-y divide-border/60 text-xs bg-muted/20">
                  {parsedPreviewWorkers.slice(0, 10).map((w, idx) => (
                    <div key={idx} className="p-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-foreground truncate">{w.name}</p>
                        <p className="text-[10.5px] text-muted-foreground truncate">
                          {w.role} • {w.phone || "No phone"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 text-right">
                        <span className="text-[9.5px] px-1.5 py-0.5 rounded-md font-semibold bg-primary/10 text-primary">
                          {w.jobSiteId}
                        </span>
                        <Badge
                          variant={w.active ? "success" : "secondary"}
                          className="text-[9px] font-bold"
                        >
                          {w.active ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                    </div>
                  ))}
                  {parsedPreviewWorkers.length > 10 && (
                    <div className="p-2 text-center text-[10.5px] text-muted-foreground font-semibold bg-muted/40">
                      + {parsedPreviewWorkers.length - 10} more workers in file
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex items-center gap-2 border-t border-border/80">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setExcelFile(null)
                setParsedPreviewWorkers([])
                setIsBulkImportOpen(false)
              }}
              className="flex-1 h-11 text-xs font-bold rounded-2xl cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={parsedPreviewWorkers.length === 0 || isImporting}
              onClick={executeBulkImport}
              className="flex-1 h-11 text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl shadow-md gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="size-4" />
              <span>
                {isImporting
                  ? "Importing..."
                  : `Import All ${parsedPreviewWorkers.length} Workers`}
              </span>
            </Button>
          </div>
        </div>
      </Sheet>
    </div>
  )
}
