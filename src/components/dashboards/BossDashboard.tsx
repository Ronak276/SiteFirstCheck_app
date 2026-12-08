import * as React from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import * as XLSX from "xlsx"
import { useApp } from "@/context/AppContext"
import { crewService } from "@/services/crewService"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Sheet,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet"
import { downloadComplianceReportPDF, openReportPrintPreview } from "@/lib/pdfGenerator"
import { VoiceAudioPlayer } from "@/components/common/VoiceAudioPlayer"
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
  ChevronLeft,
  Filter,
  Check,
  Calendar,
  UserCheck,
  UserX,
  Edit2,
  Trash2,
  FileSpreadsheet,
  Upload,
  AlertTriangle,
  Camera,
  Eye,
  ZoomIn,
  ShieldAlert,
  ClipboardList,
  ExternalLink,
  QrCode,
  Clock,
  Search,
  Truck,
  RefreshCw,
  Printer,
  ChevronDown,
  MapPin,
  Navigation,
  SlidersHorizontal,
  RotateCcw,
  History,
  CalendarClock,
  Video,
} from "lucide-react"
import { equipmentService } from "@/services/equipmentService"
import { checklistV4Service } from "@/services/checklistV4Service"
import {
  CHECKLIST_TRIGGER_LABELS,
  SETUP_REOPEN_REASONS,
  V4_CHECKLIST_TRADES,
  V4_OPERATION_TRIGGER_OPTIONS,
  normalizeTradeToV4,
  parseAssignedTrades,
} from "@/data/checklistV4Constants"
import { useAppDispatch, useAppSelector } from "@/store"
import { fetchSiteV4State, setTradeAssignmentsState } from "@/store/checklistSlice"
import { getOnSiteJobNames, getSubCoiExpiryStatus } from "@/lib/subcontractorCoiUtils"
import type { EquipmentFleetItem, SetupReopenReason } from "@/types"

const BASELINE_SUBCONTRACTOR_COIS = [
  {
    name: "Pacific Rebar Ironworks LLC",
    trade: "Rebar Reinforcement",
    contact: "Gary Simmons",
    expires: "2027-11-30",
    limits: "GL $2M / Auto $1M / WC $1M / Umbrella $5M",
  },
  {
    name: "Golden State Shoring & Scaffolding Inc",
    trade: "Shoring & Formwork Systems",
    contact: "Maria Morales",
    expires: "2027-03-01",
    limits: "GL $2M / Auto $1M / WC $1M / Umbrella $10M",
  },
  {
    name: "Apex Ready-Mix Logistics",
    trade: "Concrete Batch Supply",
    contact: "Sam Bennett",
    expires: "2026-11-20",
    limits: "GL $1M / Auto $1M / WC $1M",
  },
]

export function BossDashboard() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const tabParam = searchParams.get("tab")
  const initialTab = (tabParam && ["feed", "crew", "equipment", "certifications", "checklists", "toolbox", "subcontractors"].includes(tabParam))
    ? (tabParam as "feed" | "crew" | "equipment" | "certifications" | "checklists" | "toolbox" | "subcontractors")
    : "crew"

  const {
    activeJob,
    companyName,
    submissions,
    crew,
    jobsites,
    setIsJobSheetOpen,
    openModule,
    equipmentFleet,
    addWorkerToCrew,
    updateWorkerInCrew,
    deleteWorkerFromCrew,
    toggleWorkerActiveStatus,
    bulkAddWorkersToCrew,
    reviewCertificationRecord,
    updateSubmission,
    foremanName,
    showToast,
  } = useApp()

  const dispatch = useAppDispatch()
  const { allSiteTemplates, tradeAssignments, setupStates, isV4Site } =
    useAppSelector((state) => state.checklist)

  // Boss portal active tab state
  const [activeTab, setActiveTab] = React.useState<"feed" | "crew" | "equipment" | "certifications" | "checklists" | "toolbox" | "subcontractors">(
    tabParam && ["feed", "crew", "equipment", "certifications", "checklists", "toolbox", "subcontractors"].includes(tabParam)
      ? (tabParam as any)
      : "crew"
  )
  const [crewSearchQuery, setCrewSearchQuery] = React.useState("")

  const selectTab = (tab: "feed" | "crew" | "equipment" | "certifications" | "checklists" | "toolbox" | "subcontractors") => {
    setActiveTab(tab)
    navigate(`/?tab=${tab}`, { replace: true })
  }

  // Sync state if user clicks tab in NativeTabBar
  React.useEffect(() => {
    const p = searchParams.get("tab")
    if (p && ["feed", "crew", "equipment", "certifications", "checklists", "toolbox", "subcontractors"].includes(p)) {
      setActiveTab(p as any)
    } else if (p === "home" || !p) {
      setActiveTab("crew")
    }
  }, [searchParams])

  // Fleet & Equipment live sync state
  const [liveFleet, setLiveFleet] = React.useState<EquipmentFleetItem[]>(equipmentFleet || [])
  const [isSyncingFleet, setIsSyncingFleet] = React.useState(false)
  const [equipmentStatusFilter, setEquipmentStatusFilter] = React.useState<"all" | "pending" | "endorsed">("all")
  const [equipmentSearchQuery, setEquipmentSearchQuery] = React.useState("")

  React.useEffect(() => {
    if (equipmentFleet) {
      setLiveFleet(equipmentFleet)
    }
  }, [equipmentFleet])

  const handleSyncFleet = React.useCallback(async (isManual = false) => {
    setIsSyncingFleet(true)
    try {
      const fresh = await equipmentService.fetchFleet(companyName || "all")
      if (fresh && fresh.length > 0) {
        setLiveFleet(fresh)
        if (isManual) {
          showToast("Fleet Synced", `Loaded ${fresh.length} equipment units from cloud.`, "success")
        }
      }
    } catch (err) {
      console.warn("Fleet sync error:", err)
      if (isManual) {
        showToast("Sync Notice", "Using cached equipment list.", "info")
      }
    } finally {
      setIsSyncingFleet(false)
    }
  }, [companyName, showToast])

  // Automatically fetch fresh equipment silently once when opening the equipment tab
  const lastFetchedTabRef = React.useRef<string | null>(null)
  React.useEffect(() => {
    if (activeTab === "equipment" && lastFetchedTabRef.current !== "equipment") {
      lastFetchedTabRef.current = "equipment"
      handleSyncFleet(false)
    } else if (activeTab !== "equipment") {
      lastFetchedTabRef.current = null
    }
  }, [activeTab, handleSyncFleet])

  const pendingEquipmentCount = React.useMemo(() => {
    return liveFleet.filter(
      (eq) => eq.insuranceStatus === "under_review" || eq.insuranceStatus === "pending_backoffice"
    ).length
  }, [liveFleet])

  const dedupedSubCois = React.useMemo(() => {
    const raw = submissions.filter((s) => s.moduleType === "subcontractor_coi")
    const seen = new Map<string, (typeof raw)[number]>()
    raw.forEach((rec) => {
      const key = String(rec.data?.subcontractorName || rec.title || rec.id)
        .trim()
        .toLowerCase()
      if (!seen.has(key)) seen.set(key, rec)
    })
    return Array.from(seen.values())
  }, [submissions])

  const filteredBaselineSubs = React.useMemo(() => {
    const liveKeys = new Set(
      dedupedSubCois.map((rec) =>
        String(rec.data?.subcontractorName || rec.title || "")
          .trim()
          .toLowerCase()
      )
    )
    return BASELINE_SUBCONTRACTOR_COIS.filter(
      (b) => !liveKeys.has(b.name.trim().toLowerCase())
    )
  }, [dedupedSubCois])

  const subCoiAlertStats = React.useMemo(() => {
    let expired = 0
    let expiringSoon = 0
    dedupedSubCois.forEach((rec) => {
      const info = getSubCoiExpiryStatus(
        rec.data?.policyExpDate,
        rec.data?.complianceStatus,
        rec.data?.documentUrl
      )
      if (info.state === "expired") expired += 1
      else if (info.state === "expiring_soon") expiringSoon += 1
    })
    filteredBaselineSubs.forEach((b) => {
      const info = getSubCoiExpiryStatus(b.expires, "verified", "baseline")
      if (info.state === "expired") expired += 1
      else if (info.state === "expiring_soon") expiringSoon += 1
    })
    return { expired, expiringSoon, urgent: expired + expiringSoon }
  }, [dedupedSubCois, filteredBaselineSubs])

  const endorsedEquipmentCount = React.useMemo(() => {
    return liveFleet.filter(
      (eq) => eq.insuranceStatus === "endorsed" || eq.insuranceStatus === "insured"
    ).length
  }, [liveFleet])

  const filteredFleet = React.useMemo(() => {
    return liveFleet.filter((eq) => {
      const q = equipmentSearchQuery.toLowerCase()
      const matchesSearch =
        !q ||
        eq.unitNumber.toLowerCase().includes(q) ||
        eq.make.toLowerCase().includes(q) ||
        eq.model.toLowerCase().includes(q) ||
        eq.vinOrSerial.toLowerCase().includes(q)

      let matchesStatus = true
      if (equipmentStatusFilter === "pending") {
        matchesStatus = eq.insuranceStatus === "under_review" || eq.insuranceStatus === "pending_backoffice"
      } else if (equipmentStatusFilter === "endorsed") {
        matchesStatus = eq.insuranceStatus === "endorsed" || eq.insuranceStatus === "insured"
      }

      return matchesSearch && matchesStatus
    })
  }, [liveFleet, equipmentSearchQuery, equipmentStatusFilter])

  const [filterType, setFilterType] = React.useState<"all" | "checklist" | "toolbox" | "claims">("all")
  const [checklistFeedFilter, setChecklistFeedFilter] = React.useState<"all" | "flagged" | "compliant">("all")
  const [checklistPhaseFilter, setChecklistPhaseFilter] = React.useState<"all" | "daily_check" | "one_time_setup" | "operation_event">("all")
  const [checklistTradeFilter, setChecklistTradeFilter] = React.useState<string>("all")

  // Boss V4 Setup & Trade Oversight Sheet state
  const [isBossSetupSheetOpen, setIsBossSetupSheetOpen] = React.useState(false)
  const [bossSetupTradeTab, setBossSetupTradeTab] = React.useState<string>("")
  const [bossReopenReason, setBossReopenReason] = React.useState<SetupReopenReason>("site_conditions")
  const [bossReopenNotes, setBossReopenNotes] = React.useState("")
  const [reopeningBossItemId, setReopeningBossItemId] = React.useState<string | null>(null)
  const [bossAuditNote, setBossAuditNote] = React.useState("")
  const [isUpdatingAuditApproval, setIsUpdatingAuditApproval] = React.useState(false)

  // Checklist inspection detail sheet & lightbox state
  const [selectedChecklistSub, setSelectedChecklistSub] = React.useState<any | null>(null)
  const [checklistItemsFilter, setChecklistItemsFilter] = React.useState<"all" | "fail" | "pass" | "na">("all")
  const [lightboxPhoto, setLightboxPhoto] = React.useState<{ uri: string; label: string } | null>(null)

  // Dedicated Boss Claim Review State
  const [selectedClaimSub, setSelectedClaimSub] = React.useState<any | null>(null)

  // Boss Certifications Tab Filter
  const [bossCertFilter, setBossCertFilter] = React.useState<"all" | "action_required" | "valid">("all")

  // Dynamic Trades List state loaded from Supabase + canonical V4 20 trades
  const [availableTrades, setAvailableTrades] = React.useState<string[]>(() =>
    Array.from(
      new Set([
        ...V4_CHECKLIST_TRADES,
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
    )
  )

  // Load trades dynamically from Supabase on mount and merge with V4 canonical trades
  React.useEffect(() => {
    async function loadTrades() {
      const trades = await crewService.fetchCompanyTrades(companyName)
      if (trades && trades.length > 0) {
        setAvailableTrades(Array.from(new Set([...V4_CHECKLIST_TRADES, ...trades])))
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
  const [viewingBossCert, setViewingBossCert] = React.useState<any | null>(null)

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

  // Company relevant submissions with fallback for testing
  const relevantSubmissions = React.useMemo(() => {
    if (!companyName) return submissions
    const norm = companyName.trim().toLowerCase()
    const matched = submissions.filter((s) => {
      const sComp = (s.companyName || "").trim().toLowerCase()
      return sComp === norm || sComp.includes("titan") || norm.includes(sComp)
    })
    return matched.length > 0 ? matched : submissions
  }, [submissions, companyName])

  const checklistSubmissions = React.useMemo(() => {
    return relevantSubmissions.filter((s) => s.moduleType === "daily_checklist")
  }, [relevantSubmissions])

  // Date Navigation State for Checklist Audits
  const todayDateStr = React.useMemo(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`
  }, [])

  const [selectedChecklistDate, setSelectedChecklistDate] = React.useState<string>(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`
  })
  const [showAllChecklistDates, setShowAllChecklistDates] = React.useState<boolean>(false)
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = React.useState(false)
  const filterDropdownRef = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (filterDropdownRef.current && !filterDropdownRef.current.contains(e.target as Node)) {
        setIsFilterDropdownOpen(false)
      }
    }
    if (isFilterDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside)
      document.addEventListener("touchstart", handleClickOutside)
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("touchstart", handleClickOutside)
    }
  }, [isFilterDropdownOpen])

  const handlePrevDay = () => {
    const d = new Date(selectedChecklistDate + "T00:00:00")
    d.setDate(d.getDate() - 1)
    const nextStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    setSelectedChecklistDate(nextStr)
    setShowAllChecklistDates(false)
  }

  const handleNextDay = () => {
    const d = new Date(selectedChecklistDate + "T00:00:00")
    d.setDate(d.getDate() + 1)
    const nextStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    setSelectedChecklistDate(nextStr)
    setShowAllChecklistDates(false)
  }

  const formattedDateLabel = React.useMemo(() => {
    if (selectedChecklistDate === todayDateStr) return "Today"
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const yStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`
    if (selectedChecklistDate === yStr) return "Yesterday"

    try {
      const parts = selectedChecklistDate.split("-").map(Number)
      const d = new Date(parts[0], parts[1] - 1, parts[2])
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric" })
    } catch {
      return selectedChecklistDate
    }
  }, [selectedChecklistDate, todayDateStr])

  const getSubDateStr = (sub: any): string => {
    if (sub.createdAt) {
      try {
        const d = new Date(sub.createdAt)
        if (!isNaN(d.getTime())) return d.toISOString().split("T")[0]
      } catch {}
    }
    if (sub.data?.date) return sub.data.date
    if (typeof sub.id === "string" && sub.id.startsWith("sub-")) {
      const ts = parseInt(sub.id.replace("sub-", ""), 10)
      if (!isNaN(ts) && ts > 1000000000000) {
        return new Date(ts).toISOString().split("T")[0]
      }
    }
    return todayDateStr
  }

  const toolboxSubmissions = React.useMemo(() => {
    return relevantSubmissions.filter((s) => s.moduleType === "toolbox_talk")
  }, [relevantSubmissions])

  const claimSubmissions = React.useMemo(() => {
    return relevantSubmissions.filter((s) => s.moduleType === "claim_alert" || s.moduleType === "near_miss")
  }, [relevantSubmissions])

  const filteredChecklistSubmissions = React.useMemo(() => {
    return checklistSubmissions.filter((s) => {
      if (!showAllChecklistDates) {
        const sDate = getSubDateStr(s)
        if (sDate !== selectedChecklistDate) return false
      }
      const failed = s.data?.failedCount ?? 0
      if (checklistFeedFilter === "flagged" && failed === 0) return false
      if (checklistFeedFilter === "compliant" && failed > 0) return false

      if (checklistPhaseFilter !== "all") {
        const subPhase = String(s.data?.checklistPhase || "daily_check")
        const hasOpTrigger = Boolean(s.data?.triggerType) || subPhase === "operation_event"
        if (checklistPhaseFilter === "operation_event" && !hasOpTrigger) return false
        if (checklistPhaseFilter === "one_time_setup" && subPhase !== "one_time_setup") return false
        if (
          checklistPhaseFilter === "daily_check" &&
          (subPhase === "one_time_setup" || subPhase === "operation_event")
        ) {
          return false
        }
      }

      if (checklistTradeFilter !== "all") {
        const activeTradesArr = Array.isArray(s.data?.activeTrades)
          ? (s.data.activeTrades as string[])
          : []
        const normalizedTarget = normalizeTradeToV4(checklistTradeFilter)
        const matchesActive = activeTradesArr.some(
          (t) => normalizeTradeToV4(t) === normalizedTarget
        )
        const matchesLegacy = String(s.data?.trade || "")
          .toLowerCase()
          .includes(normalizedTarget.toLowerCase())
        const matchesItems = Array.isArray(s.data?.items)
          ? (s.data.items as { tradeSpecific?: string }[]).some(
              (it) =>
                it.tradeSpecific &&
                normalizeTradeToV4(it.tradeSpecific) === normalizedTarget
            )
          : false
        if (!matchesActive && !matchesLegacy && !matchesItems) return false
      }

      return true
    })
  }, [
    checklistSubmissions,
    showAllChecklistDates,
    selectedChecklistDate,
    checklistFeedFilter,
    checklistPhaseFilter,
    checklistTradeFilter,
  ])

  const bossV4Oversight = React.useMemo(() => {
    const setupTemplates = allSiteTemplates.filter(
      (i) => i.checklistPhase === "one_time_setup" || i.triggerType === "scheduled_renewal"
    )
    const stateMap = new Map(setupStates.map((st) => [st.templateItemId, st]))

    const tradesList =
      tradeAssignments.length > 0
        ? tradeAssignments
        : parseAssignedTrades(activeJob?.assignedTrades, activeJob?.trade).map((trade) => ({
            id: `jt-${activeJob?.id || "site"}-${trade}`,
            jobsiteId: activeJob?.id || "",
            trade,
            workStatus: "pending_setup" as const,
            isActiveToday: true,
            activeOperations: [] as string[],
          }))

    let setupCompletedCount = 0
    let setupPendingCount = 0
    let setupReopenedCount = 0
    let renewalDueCount = 0

    setupTemplates.forEach((tpl) => {
      const st = stateMap.get(tpl.id)
      const status = st ? st.status : "pending"
      if (status === "completed") setupCompletedCount += 1
      else if (status === "reopened") setupReopenedCount += 1
      else if (status === "renewal_due") renewalDueCount += 1
      else setupPendingCount += 1
    })

    const activeOpsSet = new Set<string>()
    tradesList.forEach((ta) => {
      if (ta.isActiveToday && Array.isArray(ta.activeOperations)) {
        ta.activeOperations.forEach((op) => {
          if (op) activeOpsSet.add(op)
        })
      }
    })

    return {
      tradesList,
      setupTemplates,
      stateMap,
      activeTradesCount: tradesList.filter((t) => t.isActiveToday).length,
      totalAssignedTrades: tradesList.length,
      setupTotalCount: setupTemplates.length,
      setupCompletedCount,
      setupPendingCount,
      setupReopenedCount,
      renewalDueCount,
      outstandingCount: setupPendingCount + setupReopenedCount + renewalDueCount,
      activeOpsSet,
    }
  }, [allSiteTemplates, setupStates, tradeAssignments, activeJob?.id, activeJob?.assignedTrades, activeJob?.trade])

  const getAuditPhaseMeta = (sub: { data?: Record<string, unknown> }) => {
    const subPhase = String(sub.data?.checklistPhase || "daily_check")
    if (subPhase === "one_time_setup") {
      return { label: "One-Time Setup", cls: "bg-amber-500/15 text-amber-700 border-amber-500/30" }
    }
    if (subPhase === "operation_event" || sub.data?.triggerType) {
      return { label: "Operation / Event", cls: "bg-indigo-500/15 text-indigo-700 border-indigo-500/30" }
    }
    return { label: "Daily Check", cls: "bg-primary/10 text-primary border-primary/20" }
  }

  const handleBossToggleTradeToday = async (trade: string, currentActive: boolean) => {
    if (!activeJob?.id) return
    const nextActive = !currentActive
    const res = await checklistV4Service.updateTradeActivity(activeJob.id, trade, {
      isActiveToday: nextActive,
    })
    if (res.ok) {
      const nextList = bossV4Oversight.tradesList.map((ta) =>
        normalizeTradeToV4(ta.trade) === normalizeTradeToV4(trade)
          ? { ...ta, isActiveToday: nextActive }
          : ta
      )
      dispatch(setTradeAssignmentsState(nextList))
      showToast(
        nextActive ? `${trade} Active Today` : `${trade} Placed on Standby`,
        "Synced live to field superintendent devices.",
        "info"
      )
    }
  }

  const handleBossToggleOperation = async (opKey: string) => {
    if (!activeJob?.id) return
    const nextEnabled = !bossV4Oversight.activeOpsSet.has(opKey)
    const activeRows = bossV4Oversight.tradesList.filter((t) => t.isActiveToday)
    const targetRows = activeRows.length > 0 ? activeRows : bossV4Oversight.tradesList

    const nextList = bossV4Oversight.tradesList.map((ta) => {
      if (!targetRows.some((t) => t.trade === ta.trade)) return ta
      const prevOps = ta.activeOperations || []
      const nextOps = nextEnabled
        ? Array.from(new Set([...prevOps, opKey]))
        : prevOps.filter((o) => o !== opKey)
      return { ...ta, activeOperations: nextOps }
    })
    dispatch(setTradeAssignmentsState(nextList))

    await Promise.all(
      nextList
        .filter((ta) => targetRows.some((t) => t.trade === ta.trade))
        .map((ta) =>
          checklistV4Service.updateTradeActivity(activeJob.id, ta.trade, {
            activeOperations: ta.activeOperations,
          })
        )
    )
  }

  const handleBossFlagRevisit = async (templateItem: (typeof allSiteTemplates)[number]) => {
    if (!activeJob?.id) return
    setReopeningBossItemId(templateItem.id)
    try {
      const existingState = bossV4Oversight.stateMap.get(templateItem.id) || null
      const res = await checklistV4Service.reopenSetupItems({
        jobsiteId: activeJob.id,
        items: [{ templateItem, existingState }],
        reason: bossReopenReason,
        notes: bossReopenNotes || "Flagged by Boss Office for re-verification.",
        reopenedBy: foremanName || "Office Management (Boss)",
      })
      if (res.ok) {
        await dispatch(
          fetchSiteV4State({
            jobsiteId: activeJob.id,
            assignedTrades: activeJob.assignedTrades,
            legacyTrade: activeJob.trade,
          })
        )
        showToast(
          "Flagged for Revisit",
          "Setup item reopened and pushed to Foreman's Today's Tasks.",
          "warning"
        )
      } else {
        showToast("Revisit Failed", res.error || "Could not reopen item.", "error")
      }
    } finally {
      setReopeningBossItemId(null)
    }
  }

  const handleBossChecklistReview = async (
    sub: { id: string; data?: Record<string, unknown> },
    decision: "approved" | "revision_requested",
    notes?: string
  ) => {
    setIsUpdatingAuditApproval(true)
    try {
      const actor = foremanName || "Office Management (Boss)"
      const nowIso = new Date().toISOString()
      const cleanNotes =
        (notes ?? bossAuditNote).trim() ||
        (decision === "approved"
          ? "Verified and approved by Office Management."
          : "Please review flagged deficiencies and resubmit.")

      await updateSubmission(sub.id, {
        approvalStatus: decision,
        approvedBy: actor,
        approvedAt: nowIso,
        approvalNotes: cleanNotes,
        data: {
          approvalStatus: decision,
          approvedBy: actor,
          approvedAt: nowIso,
          approvalNotes: cleanNotes,
        },
      })

      setSelectedChecklistSub((prev: Record<string, unknown> | null) =>
        prev && prev.id === sub.id
          ? {
              ...prev,
              approvalStatus: decision,
              approvedBy: actor,
              approvedAt: nowIso,
              approvalNotes: cleanNotes,
              data: {
                ...((prev.data as Record<string, unknown>) || {}),
                approvalStatus: decision,
                approvedBy: actor,
                approvedAt: nowIso,
                approvalNotes: cleanNotes,
              },
            }
          : prev
      )
      setBossAuditNote("")
      showToast(
        decision === "approved" ? "Audit Approved" : "Revision Requested",
        decision === "approved"
          ? "Inspection certified and synced."
          : "Checklist unlocked for Foreman revision.",
        decision === "approved" ? "success" : "warning"
      )
    } finally {
      setIsUpdatingAuditApproval(false)
    }
  }

  const filteredCrew = React.useMemo(() => {
    return crew.filter((worker) => {
      if (!crewSearchQuery.trim()) return true
      const q = crewSearchQuery.trim().toLowerCase()
      const name = (worker.name || "").toLowerCase()
      const role = (worker.role || "").toLowerCase()
      const phone = (worker.phone || "").toLowerCase()
      return name.includes(q) || role.includes(q) || phone.includes(q)
    })
  }, [crew, crewSearchQuery])

  const filteredSubmissions = relevantSubmissions.filter((sub) => {
    if (filterType === "checklist") return sub.moduleType === "daily_checklist"
    if (filterType === "toolbox") return sub.moduleType === "toolbox_talk"
    if (filterType === "claims") return sub.moduleType === "claim_alert"
    return true
  })

  // Dynamic live cert calculation based on current date
  const computeCertStatus = (expirationDate?: string, certStatus?: string) => {
    if (certStatus === "rejected") {
      return {
        status: "rejected" as const,
        label: "Rejected",
        isRejected: true,
        isPending: false,
        isExpired: false,
        isExpiring: false,
        days: 0,
      }
    }
    if (certStatus === "pending_verification") {
      return {
        status: "pending_verification" as const,
        label: "Pending Review",
        isRejected: false,
        isPending: true,
        isExpired: false,
        isExpiring: false,
        days: 0,
      }
    }

    if (!expirationDate) {
      return { status: "valid" as const, label: "Valid", isRejected: false, isPending: false, isExpired: false, isExpiring: false, days: 999 }
    }
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const exp = new Date(expirationDate)
    exp.setHours(0, 0, 0, 0)
    const diffDays = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

    if (diffDays < 0) {
      return {
        status: "expired" as const,
        days: Math.abs(diffDays),
        label: `Expired ${Math.abs(diffDays)}d ago`,
        isRejected: false,
        isPending: false,
        isExpired: true,
        isExpiring: false,
      }
    } else if (diffDays <= 30) {
      return {
        status: "expiring_soon" as const,
        days: diffDays,
        label: `Expires in ${diffDays}d`,
        isRejected: false,
        isPending: false,
        isExpired: false,
        isExpiring: true,
      }
    } else {
      return {
        status: "valid" as const,
        days: diffDays,
        label: `Valid (${diffDays}d left)`,
        isRejected: false,
        isPending: false,
        isExpired: false,
        isExpiring: false,
      }
    }
  }

  // Calculate urgent certs count (pending review, rejected, expired, and expiring within 30 days)
  const urgentCertsCount = React.useMemo(() => {
    return crew.reduce((acc, w) => {
      const certs = w.certifications || []
      const urgentCount = certs.filter((c) => {
        const calc = computeCertStatus(c.expiresDate, c.status)
        return calc.isPending || calc.isRejected || calc.isExpired || calc.isExpiring
      }).length
      return acc + urgentCount
    }, 0)
  }, [crew])

  return (
    <div className="px-4 py-3 space-y-4 animate-in fade-in duration-200 w-full max-w-full pb-4">
      {/* Boss Portal Header Card (Visible on ALL Tabs) */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-card p-4 text-foreground shadow-2xs border border-primary/25 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Badge className="bg-primary text-white border-0 text-[10px] font-bold px-2.5 py-0.5 shadow-2xs">
            OFFICE MANAGEMENT CONSOLE
          </Badge>
          <span className="text-[10.5px] text-muted-foreground font-mono font-semibold">
            {activeTab === "feed" ? (filterType === "claims" ? "Claims Triage" : "Compliance Feed") : activeTab === "equipment" ? "Fleet Manager" : activeTab === "checklists" ? "Audits Manager" : "Active Roster"}
          </span>
        </div>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-base font-black tracking-tight text-foreground leading-snug">{activeJob?.name || companyName || "Assigned Project Site"}</h2>
            <p className="text-xs text-muted-foreground mt-0.5 font-medium leading-relaxed">
              Manage company workers, track OSHA compliance & review foreman signed PDFs
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-end gap-1.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => openModule("schedule_meeting")}
              className="h-8 px-2.5 rounded-xl text-[11px] font-bold gap-1 cursor-pointer bg-background/80 border-primary/30 text-primary hover:bg-primary/10"
            >
              <Video className="size-3.5" />
              <span>Book Meet</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsJobSheetOpen(true)}
              className="h-8 px-2.5 rounded-xl text-[11px] font-bold cursor-pointer bg-background/80"
            >
              Jobsite &amp; Clinic Setup
            </Button>
          </div>
        </div>

        {/* High-Level Metrics (7 Pillars including Subcontractor COI Matrix) */}
        <div className="grid grid-cols-7 gap-1 pt-2.5 border-t border-border/60 text-center">
          <div
            onClick={() => selectTab("crew")}
            className={`p-1.5 rounded-2xl border transition-all cursor-pointer ${
              activeTab === "crew"
                ? "bg-primary/10 border-primary/40 shadow-xs ring-1 ring-primary/30"
                : "bg-card/90 border-border/60 hover:bg-muted/40"
            }`}
          >
            <div className="flex items-baseline justify-center gap-1">
              <span className="text-sm sm:text-base font-black text-primary">
                {crew.filter((w) => w.active !== false).length}
              </span>
              <span className="text-[9px] font-bold text-muted-foreground">/{crew.length}</span>
            </div>
            <p className="text-[9px] text-muted-foreground font-bold">Crew</p>
          </div>

          <div
            onClick={() => selectTab("subcontractors")}
            className={`p-1.5 rounded-2xl border transition-all cursor-pointer ${
              activeTab === "subcontractors"
                ? "bg-indigo-500/20 border-indigo-500 shadow-xs ring-1 ring-indigo-500/30"
                : "bg-card/90 border-border/60 hover:bg-muted/40"
            }`}
          >
            <div className="flex items-baseline justify-center gap-0.5">
              <span className="text-sm sm:text-base font-black text-indigo-700">
                {dedupedSubCois.length + filteredBaselineSubs.length}
              </span>
              {subCoiAlertStats.urgent > 0 && (
                <span className="text-[8.5px] font-black text-rose-700 bg-rose-500/20 px-1 rounded-full">
                  {subCoiAlertStats.urgent}
                </span>
              )}
            </div>
            <p className="text-[9px] text-indigo-700 font-bold">Subs COI</p>
          </div>

          <div
            onClick={() => selectTab("equipment")}
            className={`p-1.5 rounded-2xl border transition-all cursor-pointer ${
              (activeTab as string) === "equipment"
                ? "bg-amber-500/10 border-amber-500/40 shadow-xs ring-1 ring-amber-500/30"
                : "bg-card/90 border-border/60 hover:bg-muted/40"
            }`}
          >
            <div className="flex items-baseline justify-center gap-0.5">
              <span className="text-sm sm:text-base font-black text-foreground">
                {liveFleet.length}
              </span>
              {pendingEquipmentCount > 0 && (
                <span className="text-[8.5px] font-black text-amber-700 bg-amber-500/20 px-1 rounded-full animate-pulse">
                  {pendingEquipmentCount}
                </span>
              )}
            </div>
            <p className="text-[9px] text-muted-foreground font-bold">Fleet</p>
          </div>

          <div
            onClick={() => selectTab("checklists")}
            className={`p-1.5 rounded-2xl border transition-all cursor-pointer ${
              (activeTab as string) === "checklists"
                ? "bg-primary/10 border-primary/40 shadow-xs ring-1 ring-primary/30"
                : "bg-card/90 border-border/60 hover:bg-muted/40"
            }`}
          >
            <span className="text-sm sm:text-base font-black text-primary">{checklistSubmissions.length}</span>
            <p className="text-[9px] text-muted-foreground font-bold">Audits</p>
          </div>

          <div
            onClick={() => selectTab("toolbox")}
            className={`p-1.5 rounded-2xl border transition-all cursor-pointer ${
              (activeTab as string) === "toolbox"
                ? "bg-emerald-500/10 border-emerald-500/40 shadow-xs ring-1 ring-emerald-500/30"
                : "bg-card/90 border-border/60 hover:bg-muted/40"
            }`}
          >
            <span className="text-sm sm:text-base font-black text-emerald-700">{toolboxSubmissions.length}</span>
            <p className="text-[9px] text-muted-foreground font-bold">Toolbox</p>
          </div>

          <div
            onClick={() => selectTab("certifications")}
            className={`p-1.5 rounded-2xl border transition-all cursor-pointer ${
              (activeTab as string) === "certifications"
                ? "bg-amber-500/10 border-amber-500/40 shadow-xs ring-1 ring-amber-500/30"
                : "bg-card/90 border-border/60 hover:bg-muted/40"
            }`}
          >
            <div className="flex items-baseline justify-center gap-0.5">
              <span className={`text-sm sm:text-base font-black ${urgentCertsCount > 0 ? "text-amber-700" : "text-foreground"}`}>
                {urgentCertsCount}
              </span>
              {urgentCertsCount > 0 && (
                <span className="size-1.5 rounded-full bg-amber-500 animate-pulse"></span>
              )}
            </div>
            <p className="text-[9px] text-muted-foreground font-bold">Certs</p>
          </div>

          {/* Pillar 6: Claims & Incidents with Red Alert Notification */}
          <div
            onClick={() => {
              setFilterType("claims")
              selectTab("feed")
            }}
            className={`p-1.5 rounded-2xl border transition-all cursor-pointer ${
              activeTab === "feed" && filterType === "claims"
                ? "bg-rose-500/20 border-rose-500 shadow-xs ring-2 ring-rose-500/40"
                : claimSubmissions.length > 0
                ? "bg-rose-500/10 border-rose-500/40 shadow-xs ring-1 ring-rose-500/30"
                : "bg-card/90 border-border/60 hover:bg-muted/40"
            }`}
          >
            <div className="flex items-baseline justify-center gap-0.5">
              <span className={`text-sm sm:text-base font-black ${claimSubmissions.length > 0 ? "text-rose-700" : "text-foreground"}`}>
                {claimSubmissions.length}
              </span>
              {claimSubmissions.length > 0 && (
                <span className="size-1.5 rounded-full bg-rose-500 animate-ping"></span>
              )}
            </div>
            <p className="text-[9px] text-rose-700 font-bold">Claims</p>
          </div>
        </div>
      </div>

      {/* TAB 1: CREW WORKFORCE MANAGEMENT (PRIMARY TAB) */}
      {activeTab === "crew" && (
        <div className="space-y-3 animate-in fade-in duration-200">
          {/* Executive Action Toolbar */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold tracking-tight text-foreground">Crew Roster</h2>
              <span className="text-[11px] font-semibold text-muted-foreground bg-muted/80 px-2 py-0.5 rounded-full border border-border/60">
                {crew.length}
              </span>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-1.5 shrink-0">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setIsBulkImportOpen(true)}
                title="Import Excel Roster"
                className="h-8.5 px-2.5 rounded-xl border-border/80 text-muted-foreground hover:text-emerald-700 hover:border-emerald-300 hover:bg-emerald-500/10 transition-all cursor-pointer text-xs font-semibold gap-1.5"
              >
                <FileSpreadsheet className="size-3.5 text-emerald-600" />
                <span className="hidden sm:inline">Import</span>
              </Button>

              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate('/modules/worker-attendance')}
                title="Attendance & Roster Calendar"
                className="h-8.5 px-2.5 rounded-xl border-border/80 text-muted-foreground hover:text-sky-700 hover:border-sky-300 hover:bg-sky-500/10 transition-all cursor-pointer text-xs font-semibold gap-1.5"
              >
                <Calendar className="size-3.5 text-sky-600" />
                <span className="hidden sm:inline">Calendar</span>
              </Button>

              <Button
                size="sm"
                onClick={() => setIsAddWorkerSheetOpen(true)}
                className="h-8.5 px-3.5 gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold rounded-xl shadow-xs cursor-pointer active:scale-95 transition-all"
              >
                <Plus className="size-3.5 stroke-[2.5]" />
                <span>Add Worker</span>
              </Button>
            </div>
          </div>

          {/* Minimal Search Bar */}
          <div className="relative">
            <Input
              type="text"
              value={crewSearchQuery}
              onChange={(e) => setCrewSearchQuery(e.target.value)}
              placeholder="Search workers by name, trade or phone..."
              className="h-9 pl-9 pr-8 text-xs rounded-xl bg-card border-border/70 focus-visible:ring-1 focus-visible:ring-primary placeholder:text-muted-foreground/60 shadow-2xs"
            />
            <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            {crewSearchQuery && (
              <button
                type="button"
                onClick={() => setCrewSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-3" />
              </button>
            )}
          </div>

          {/* Workers List */}
          {filteredCrew.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/80 bg-card/60 p-8 text-center space-y-2">
              <div className="mx-auto flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Users className="size-5 stroke-[2]" />
              </div>
              <h4 className="text-xs font-bold text-foreground">No Crew Workers Found</h4>
              <p className="text-[11px] text-muted-foreground max-w-xs mx-auto">
                {crewSearchQuery
                  ? "No workers match your search query."
                  : "Add your first crew member to start assigning trades and tracking OSHA certs."}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredCrew.map((worker) => {
                const isActive = worker.active !== false
                const certsCount = worker.certifications?.length || 0
                const jobsite = jobsites.find((j) => j.id === worker.jobSiteId)

                return (
                  <div
                    key={worker.id}
                    onClick={() => {
                      setSelectedWorker(worker)
                      setIsWorkerDetailsOpen(true)
                    }}
                    className={`p-3 rounded-2xl border bg-card transition-all cursor-pointer active:scale-[0.99] group ${
                      isActive ? "border-border/70 hover:border-border shadow-2xs hover:shadow-xs" : "border-border/40 bg-muted/20 opacity-70"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Initials Avatar */}
                        <div
                          className={`size-10 rounded-2xl flex items-center justify-center text-xs font-black shrink-0 transition-colors ${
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
                            <h4 className="font-bold text-sm text-foreground truncate group-hover:text-primary transition-colors">
                              {worker.name}
                            </h4>
                            <ChevronRight className="size-3 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                          </div>
                          <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                            {worker.role || "General Laborer"}
                          </p>
                        </div>
                      </div>

                      {/* Status Indicator */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleWorkerActiveStatus(worker.id)
                        }}
                        title={`Click to mark ${isActive ? "Inactive" : "Active"}`}
                        className={`flex items-center gap-1.5 text-[10.5px] font-semibold px-2.5 py-1 rounded-full border transition-all cursor-pointer shrink-0 ${
                          isActive
                            ? "bg-emerald-500/10 text-emerald-700 border-emerald-500/20 hover:bg-emerald-500/20"
                            : "bg-muted text-muted-foreground border-border/60 hover:bg-muted/80"
                        }`}
                      >
                        <span className={`size-1.5 rounded-full ${isActive ? "bg-emerald-500" : "bg-muted-foreground/50"}`} />
                        <span>{isActive ? "Active" : "Inactive"}</span>
                      </button>
                    </div>

                    {/* Bottom Meta Line */}
                    <div className="flex items-center justify-between pt-2 mt-2 border-t border-border/50 text-[10.5px] text-muted-foreground">
                      <span className="flex items-center gap-1 truncate max-w-[170px]">
                        <Building2 className="size-3 text-primary/70 shrink-0" />
                        <span className="truncate">{jobsite?.name || "Jobsite Alpha"}</span>
                      </span>
                      <span className="flex items-center gap-1 font-medium text-emerald-700 shrink-0">
                        <ShieldCheck className="size-3 text-emerald-600" />
                        <span>{certsCount > 0 ? `${certsCount} OSHA Certs` : "OSHA Verified"}</span>
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: EQUIPMENT & MACHINERY FLEET SCHEDULE (BOSS VIEW) */}
      {activeTab === "equipment" && (
        <div className="space-y-5 animate-in fade-in duration-200 pb-8">
          {/* Section Header */}
          <div className="flex items-center justify-between gap-2 pt-1 pb-1">
            <div>
              <div className="flex items-center gap-2">
                <Truck className="size-4 text-primary shrink-0" />
                <h2 className="text-base font-black text-foreground tracking-tight">Equipment & Fleet</h2>
                <span className="text-[11px] font-bold text-muted-foreground bg-muted/80 px-2 py-0.5 rounded-full border border-border/60">
                  {liveFleet.length}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Machinery schedule & Exhibit A8 underwriter review status
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => handleSyncFleet(true)}
                disabled={isSyncingFleet}
                className="h-8 px-2.5 text-xs font-semibold gap-1.5 rounded-full border-border/70 cursor-pointer shadow-2xs"
                title="Sync latest status from cloud"
              >
                <RefreshCw className={`size-3 text-primary ${isSyncingFleet ? "animate-spin" : ""}`} />
                <span>{isSyncingFleet ? "Syncing..." : "Sync"}</span>
              </Button>
              <Button
                type="button"
                size="xs"
                onClick={() => navigate("/modules/add-equipment")}
                className="h-8 px-3 text-xs font-bold gap-1 rounded-full bg-primary text-white hover:bg-primary/90 cursor-pointer shadow-2xs"
              >
                <Plus className="size-3.5" />
                <span>Add</span>
              </Button>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="size-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={equipmentSearchQuery}
                onChange={(e) => setEquipmentSearchQuery(e.target.value)}
                placeholder="Search unit #, make, model, or serial..."
                className="h-10 pl-9 text-xs rounded-2xl bg-card border-border/80 shadow-2xs focus:bg-background"
              />
              {equipmentSearchQuery && (
                <button
                  type="button"
                  onClick={() => setEquipmentSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            {/* Clean Segmented Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              <button
                type="button"
                onClick={() => setEquipmentStatusFilter("all")}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  equipmentStatusFilter === "all"
                    ? "bg-foreground text-background shadow-2xs"
                    : "bg-muted/70 text-muted-foreground hover:text-foreground border border-border/60"
                }`}
              >
                All ({liveFleet.length})
              </button>
              <button
                type="button"
                onClick={() => setEquipmentStatusFilter("pending")}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  equipmentStatusFilter === "pending"
                    ? "bg-amber-600 text-white shadow-2xs"
                    : "bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/30 hover:bg-amber-500/20"
                }`}
              >
                Under Review ({pendingEquipmentCount})
              </button>
              <button
                type="button"
                onClick={() => setEquipmentStatusFilter("endorsed")}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  equipmentStatusFilter === "endorsed"
                    ? "bg-emerald-600 text-white shadow-2xs"
                    : "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20"
                }`}
              >
                Insured & Endorsed ({endorsedEquipmentCount})
              </button>
            </div>
          </div>

          {/* Machinery Unit Cards - Clean Apple Card Aesthetic */}
          {filteredFleet.length === 0 ? (
            <div className="p-8 text-center rounded-3xl bg-card border border-border/70 space-y-2">
              <Truck className="size-8 text-muted-foreground mx-auto stroke-[1.5]" />
              <p className="text-xs font-bold text-foreground">No Equipment Records Found</p>
              <p className="text-[11px] text-muted-foreground">
                No machinery matches the selected filter or search term.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredFleet.map((item) => {
                const isUnderReview =
                  item.insuranceStatus === "under_review" || item.insuranceStatus === "pending_backoffice"
                const isEndorsed =
                  item.insuranceStatus === "endorsed" || item.insuranceStatus === "insured"
                const isDeclined = item.insuranceStatus === "declined"

                return (
                  <div
                    key={item.id}
                    className="rounded-3xl border border-border/80 bg-card p-5 shadow-xs space-y-4 hover:border-primary/40 transition-colors"
                  >
                    {/* Unit Header Row */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-black text-primary bg-primary/10 px-2.5 py-0.5 rounded-lg border border-primary/20">
                            {item.unitNumber}
                          </span>
                          <span className="text-[11px] font-semibold text-muted-foreground">
                            {item.type || "Heavy Equipment"}
                          </span>
                        </div>
                        <h3 className="text-sm font-black text-foreground leading-snug">
                          {item.year} {item.make} {item.model}
                        </h3>
                        <p className="text-[11px] text-muted-foreground">
                          {item.ownership === "rented"
                            ? "Rented / Leased Unit"
                            : item.ownership === "owned"
                            ? "Company Owned Fleet"
                            : "Subcontractor Unit"}
                        </p>
                      </div>

                      {/* Clean Insurance Status Badge */}
                      <div className="shrink-0 pt-0.5">
                        {isUnderReview && (
                          <Badge className="bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40 text-[10px] font-bold px-2.5 py-1 rounded-full animate-pulse">
                            ⏳ Under Review
                          </Badge>
                        )}
                        {isEndorsed && (
                          <Badge className="bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/40 text-[10px] font-bold px-2.5 py-1 rounded-full">
                            ✅ Insured & Endorsed
                          </Badge>
                        )}
                        {isDeclined && (
                          <Badge className="bg-red-500/15 text-red-800 dark:text-red-300 border-red-500/40 text-[10px] font-bold px-2.5 py-1 rounded-full">
                            ❌ Declined
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Clean Specs Table (Spacious dividers instead of cramped nested boxes) */}
                    <div className="rounded-2xl bg-muted/30 border border-border/60 px-3.5 py-2 divide-y divide-border/50 text-xs">
                      <div className="flex items-center justify-between py-2">
                        <span className="text-muted-foreground font-medium">Serial / PIN</span>
                        <span className="font-mono font-bold text-foreground">{item.vinOrSerial}</span>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="text-muted-foreground font-medium">Insured Value</span>
                        <span className="font-bold text-foreground">
                          ${item.estimatedValue ? item.estimatedValue.toLocaleString() : "85,000"} USD
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="text-muted-foreground font-medium">Staging Location</span>
                        <span className="font-semibold text-foreground truncate max-w-[180px] text-right">
                          {item.jobSiteName || activeJob?.name || "Active Jobsite"}
                        </span>
                      </div>
                    </div>

                    {/* SUPER ADMIN & UNDERWRITER RESPONSE BOX */}
                    {isEndorsed && (
                      <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                            <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                            <span>Super Admin Response: Endorsement Approved</span>
                          </div>
                          <span className="text-[10px] font-mono text-emerald-700/80 shrink-0">
                            {item.endorsementStatusDate
                              ? new Date(item.endorsementStatusDate).toLocaleDateString()
                              : "Active"}
                          </span>
                        </div>
                        <p className="text-[11.5px] text-foreground leading-relaxed font-medium">
                          {item.endorsementNotes ||
                            "Commercial inland marine floater schedule endorsement active. Certificate of insurance and fleet policy updated."}
                        </p>
                        <div className="pt-1.5 border-t border-emerald-500/20 text-[10px] text-muted-foreground font-mono flex items-center justify-between">
                          <span>Confirmed by: {item.reviewedBy || "Super Admin (John Grace at Reliable Risk Management)"}</span>
                          <span className="text-emerald-700 font-bold">Policy Bound</span>
                        </div>
                      </div>
                    )}

                    {isUnderReview && (
                      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
                            <Clock className="size-4 text-amber-600 shrink-0 animate-pulse" />
                            <span>Awaiting Super Admin Response</span>
                          </div>
                          <span className="text-[10px] font-mono text-amber-700/80 shrink-0">
                            {item.dateAdded}
                          </span>
                        </div>
                        <p className="text-[11.5px] text-amber-900/90 dark:text-amber-300 leading-relaxed font-medium">
                          Endorsement request has been submitted to John Grace at Reliable Risk Management. Under Exhibit A8 compliance, coverage is NOT yet bound until official underwriter confirmation is issued.
                        </p>
                      </div>
                    )}

                    {isDeclined && (
                      <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 space-y-1.5 text-xs">
                        <div className="flex items-center gap-1.5 font-bold text-red-800 dark:text-red-300">
                          <AlertTriangle className="size-4 text-red-600 shrink-0" />
                          <span>Super Admin Response: Endorsement Declined</span>
                        </div>
                        <p className="text-[11.5px] text-foreground leading-relaxed">
                          {item.endorsementNotes ||
                            "Request could not be endorsed. Please contact John Grace at Reliable Risk Management."}
                        </p>
                      </div>
                    )}

                    {/* Serial Plate Photo Evidence Thumbnail */}
                    {item.platePhotoUri && (
                      <div className="pt-1 flex items-center justify-between border-t border-border/50 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <Camera className="size-3.5 text-primary shrink-0" />
                          <span className="text-[11px] text-muted-foreground truncate">
                            Physical Plate Photo Attached
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxPhoto({
                              uri: item.platePhotoUri!,
                              label: `${item.unitNumber} - ${item.make} ${item.model} (Plate Evidence)`,
                            })
                          }
                          className="text-primary font-bold text-xs hover:underline flex items-center gap-1 cursor-pointer shrink-0 py-1"
                        >
                          <Eye className="size-3" />
                          <span>Inspect Photo</span>
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: DAILY SAFETY CHECKLIST AUDITS (CLIENT MANAGEMENT / BOSS VIEW) */}
      {activeTab === "checklists" && (
        <div className="space-y-3 animate-in fade-in duration-200 min-h-[360px]">
          {/* Row 1: Clean Section Title + V4 Readiness Action */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-2">
              <ClipboardList className="size-4 text-primary shrink-0" />
              <h2 className="text-sm font-bold text-foreground">Safety Checklists</h2>
              <span className="text-[11px] font-semibold text-muted-foreground bg-muted/80 px-2 py-0.5 rounded-full border border-border/60">
                {checklistSubmissions.length}
              </span>
            </div>
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => {
                setBossSetupTradeTab(bossV4Oversight.tradesList[0]?.trade || "General Contractor")
                setIsBossSetupSheetOpen(true)
              }}
              className="text-[11px] font-bold gap-1 h-7.5 border-indigo-500/35 text-indigo-700 hover:bg-indigo-500/10 cursor-pointer"
            >
              <SlidersHorizontal className="size-3" />
              <span>Manage Site Trades &amp; Setup</span>
            </Button>
          </div>

          {/* V4 Trade & Setup Readiness Summary Bar */}
          {(isV4Site || bossV4Oversight.tradesList.length > 0) && (
            <div className="rounded-2xl border border-indigo-500/25 bg-indigo-500/[0.04] p-3 space-y-2 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <HardHat className="size-3.5 text-indigo-600 shrink-0" />
                  <span className="text-xs font-black text-foreground truncate">
                    Setup Readiness ({activeJob.name})
                  </span>
                </div>
                {bossV4Oversight.setupTotalCount > 0 ? (
                  <Badge
                    variant="outline"
                    className={`text-[10px] font-bold shrink-0 ${
                      bossV4Oversight.outstandingCount === 0
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700"
                        : bossV4Oversight.renewalDueCount > 0
                          ? "border-rose-500/40 bg-rose-500/15 text-rose-700"
                          : "border-amber-500/40 bg-amber-500/15 text-amber-700"
                    }`}
                  >
                    Setup: {bossV4Oversight.setupCompletedCount}/{bossV4Oversight.setupTotalCount} Complete
                    {bossV4Oversight.outstandingCount === 0
                      ? " • Pre-Work Cleared"
                      : bossV4Oversight.renewalDueCount > 0
                        ? ` • ${bossV4Oversight.renewalDueCount} Renewal Due`
                        : ` • ${bossV4Oversight.outstandingCount} Pending`}
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[10px] font-semibold">
                    {bossV4Oversight.activeTradesCount}/{bossV4Oversight.totalAssignedTrades} Active Today
                  </Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {bossV4Oversight.tradesList.map((ta) => (
                  <span
                    key={ta.trade}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                      ta.isActiveToday
                        ? "bg-emerald-500/10 border-emerald-500/35 text-emerald-700"
                        : "bg-card border-border/80 text-muted-foreground"
                    }`}
                  >
                    <span
                      className={`size-1.5 rounded-full ${
                        ta.isActiveToday ? "bg-emerald-600" : "bg-muted-foreground/40"
                      }`}
                    />
                    <span>{ta.trade}</span>
                    {!ta.isActiveToday && <span className="text-[9px] opacity-75">(Standby)</span>}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Row 2: Date Stepper & Custom Filter Icon Button */}
          <div className="flex items-center justify-between gap-2">
            {/* Left: Date Stepper */}
            <div className="inline-flex items-center p-0.5 rounded-xl bg-muted/60 border border-border/60 text-xs font-semibold">
              <button
                type="button"
                onClick={handlePrevDay}
                title="Previous Day"
                className="size-7 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="size-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setShowAllChecklistDates(false)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  !showAllChecklistDates
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {formattedDateLabel}
              </button>

              <button
                type="button"
                onClick={handleNextDay}
                title="Next Day"
                className="size-7 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="size-3.5" />
              </button>
            </div>

            {/* Right: Custom Filter Icon & Popup Menu */}
            <div className="relative" ref={filterDropdownRef}>
              <button
                type="button"
                onClick={() => setIsFilterDropdownOpen(!isFilterDropdownOpen)}
                className={`size-8 rounded-xl border flex items-center justify-center transition-all cursor-pointer shadow-2xs relative ${
                  checklistFeedFilter !== "all" || checklistPhaseFilter !== "all" || checklistTradeFilter !== "all"
                    ? "bg-primary text-primary-foreground border-primary shadow-xs"
                    : "bg-card hover:bg-muted/80 text-muted-foreground hover:text-foreground border-border/80"
                }`}
                title="Filter Audits"
              >
                <Filter className="size-4" />
                {(checklistFeedFilter !== "all" || checklistPhaseFilter !== "all" || checklistTradeFilter !== "all") && (
                  <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-primary ring-2 ring-background" />
                )}
              </button>

              {/* Custom Popover Dropdown */}
              {isFilterDropdownOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-60 rounded-2xl bg-card border border-border/80 shadow-xl p-2 z-50 space-y-1.5 animate-in fade-in zoom-in-95 duration-150">
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider px-2 pt-0.5">
                    Audit Status
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setChecklistFeedFilter("all")
                      setIsFilterDropdownOpen(false)
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded-xl font-medium transition-colors cursor-pointer ${
                      checklistFeedFilter === "all"
                        ? "bg-primary/10 text-primary font-bold"
                        : "text-foreground hover:bg-muted/60"
                    }`}
                  >
                    <span>All Audits</span>
                    {checklistFeedFilter === "all" && <Check className="size-3.5 text-primary" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setChecklistFeedFilter("flagged")
                      setIsFilterDropdownOpen(false)
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded-xl font-medium transition-colors cursor-pointer ${
                      checklistFeedFilter === "flagged"
                        ? "bg-rose-500/15 text-rose-700 font-bold"
                        : "text-foreground hover:bg-muted/60"
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span className="size-1.5 rounded-full bg-rose-500" />
                      <span>Flagged Deficiencies</span>
                    </span>
                    {checklistFeedFilter === "flagged" && <Check className="size-3.5 text-rose-600" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setChecklistFeedFilter("compliant")
                      setIsFilterDropdownOpen(false)
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded-xl font-medium transition-colors cursor-pointer ${
                      checklistFeedFilter === "compliant"
                        ? "bg-emerald-500/15 text-emerald-700 font-bold"
                        : "text-foreground hover:bg-muted/60"
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span className="size-1.5 rounded-full bg-emerald-500" />
                      <span>100% Compliant</span>
                    </span>
                    {checklistFeedFilter === "compliant" && <Check className="size-3.5 text-emerald-600" />}
                  </button>

                  <div className="border-t border-border/60 pt-1.5 space-y-1">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider px-2">
                      Audit Phase / Type
                    </p>
                    <select
                      value={checklistPhaseFilter}
                      onChange={(e) =>
                        setChecklistPhaseFilter(
                          e.target.value as "all" | "daily_check" | "one_time_setup" | "operation_event"
                        )
                      }
                      className="w-full h-8 rounded-xl border border-border bg-background px-2 text-xs font-medium text-foreground"
                    >
                      <option value="all">All Types</option>
                      <option value="daily_check">Daily Jobsite Checks</option>
                      <option value="one_time_setup">One-Time Setup Audits</option>
                      <option value="operation_event">Operation / Event Triggered</option>
                    </select>
                  </div>

                  <div className="space-y-1 pt-0.5">
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider px-2">
                      Trade Filter
                    </p>
                    <select
                      value={checklistTradeFilter}
                      onChange={(e) => setChecklistTradeFilter(e.target.value)}
                      className="w-full h-8 rounded-xl border border-border bg-background px-2 text-xs font-medium text-foreground"
                    >
                      <option value="all">All Trades</option>
                      {V4_CHECKLIST_TRADES.map((tr) => (
                        <option key={tr} value={tr}>
                          {tr}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>

          {filteredChecklistSubmissions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/80 bg-card/60 p-6 text-center space-y-2.5">
              <div className="mx-auto flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <ClipboardList className="size-5 stroke-[2]" />
              </div>
              <div className="space-y-0.5">
                <h4 className="text-xs font-bold text-foreground">
                  {showAllChecklistDates ? "No Checklist Audits Found" : `No Audits for ${formattedDateLabel}`}
                </h4>
                <p className="text-[11px] text-muted-foreground max-w-xs mx-auto">
                  {showAllChecklistDates
                    ? "When site foremen submit V4 trade-specific & daily safety checklists, they will appear here in real-time."
                    : `No safety checklist was submitted for ${selectedChecklistDate}. Use the date arrows or click All to browse past audits.`}
                </p>
              </div>
              {!showAllChecklistDates && checklistSubmissions.length > 0 && (
                <div className="pt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setShowAllChecklistDates(true)}
                    className="text-xs font-bold h-8 px-3 rounded-xl border-border/80 cursor-pointer"
                  >
                    View All Past Audits ({checklistSubmissions.length})
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredChecklistSubmissions.map((sub) => {
                const passedCount = sub.data?.passedCount ?? 0
                const failedCount = sub.data?.failedCount ?? 0
                const naCount = sub.data?.naCount ?? 0
                const totalItems = sub.data?.totalItems || (sub.data?.items ? sub.data.items.length : 20)
                const complianceScore = totalItems > 0 ? Math.round((passedCount / (totalItems - naCount || 1)) * 100) : 100
                const itemsList: any[] = sub.data?.items || []
                const photosCount = itemsList.filter((it: any) => it.photoUri).length
                const area = sub.data?.inspectingArea || "Main Structural Zone"
                const trade = sub.data?.trade || "General Construction & Safety"
                const hasSignature = !!(sub.signatureUri || sub.data?.signatureUri)
                const job = jobsites.find((j) => j.id === sub.jobSiteId)

                // Filtered items based on active checklist filter tab
                const visibleItems = itemsList.filter((it: any) => {
                  if (checklistItemsFilter === "pass") return it.status === "pass"
                  if (checklistItemsFilter === "fail") return it.status === "fail"
                  if (checklistItemsFilter === "na") return it.status === "na"
                  return true
                })

                const phaseMeta = getAuditPhaseMeta(sub)
                const subActiveTrades = Array.isArray(sub.data?.activeTrades)
                  ? (sub.data.activeTrades as string[])
                  : []
                const subActiveOps = Array.isArray(sub.data?.activeOperations)
                  ? (sub.data.activeOperations as string[])
                  : []

                return (
                  <div
                    key={sub.id}
                    className="rounded-2xl border border-border/70 bg-card p-4 space-y-3 shadow-xs transition-all"
                  >
                    {/* 1. Header Card Top: Title & Action Group */}
                    <div className="flex items-start justify-between gap-3 pb-3 border-b border-border/50">
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`text-[10px] uppercase font-mono font-bold tracking-wider px-2 py-0.5 rounded-md border ${phaseMeta.cls}`}
                          >
                            {phaseMeta.label}
                          </span>
                          <span className="text-[11px] text-muted-foreground font-mono">
                            {sub.timestamp}
                          </span>
                        </div>

                        <h3 className="text-base font-bold text-foreground leading-snug">
                          Daily Site Safety Inspection
                        </h3>

                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <span className="text-foreground font-semibold flex items-center gap-1 shrink-0">
                            <HardHat className="size-3.5 text-amber-600 shrink-0" />
                            {sub.foremanName}
                          </span>
                          <span>•</span>
                          <span className="truncate" title={area}>
                            {area}
                          </span>
                        </div>

                        {(subActiveTrades.length > 0 || subActiveOps.length > 0) && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {subActiveTrades.map((tr) => (
                              <Badge
                                key={tr}
                                variant="outline"
                                className="text-[9.5px] font-bold border-indigo-500/30 bg-indigo-500/10 text-indigo-700"
                              >
                                {tr}
                              </Badge>
                            ))}
                            {subActiveOps.map((op) => (
                              <Badge
                                key={op}
                                variant="outline"
                                className="text-[9px] font-mono border-amber-500/30 bg-amber-500/10 text-amber-700"
                              >
                                {V4_OPERATION_TRIGGER_OPTIONS.find((o) => o.key === op)?.labelEn || op}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Header Actions: Review, Print & PDF */}
                      <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => setSelectedChecklistSub(sub)}
                          className="h-8 px-2.5 text-[11px] font-bold rounded-xl cursor-pointer gap-1"
                        >
                          <Eye className="size-3 text-primary" />
                          <span>Review</span>
                        </Button>
                        <button
                          type="button"
                          onClick={() => openReportPrintPreview(sub, job, sub.signatureUri || sub.data?.signatureUri)}
                          className="size-8 rounded-xl border border-border/70 hover:bg-muted/70 text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
                          title="Print official report"
                        >
                          <Printer className="size-3.5" />
                        </button>
                        <Button
                          size="sm"
                          onClick={() => downloadComplianceReportPDF(sub, job, sub.signatureUri || sub.data?.signatureUri)}
                          className="h-8 px-3 text-xs font-bold gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl shadow-xs cursor-pointer active:scale-95 transition-all"
                        >
                          <Download className="size-3.5" />
                          <span>PDF</span>
                        </Button>
                      </div>
                    </div>

                    {/* 2. Status Chips Row */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {sub.approvalStatus === "approved" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 border border-emerald-500/30">
                          <CheckCircle2 className="size-3 text-emerald-600" />
                          Certified by Admin
                        </span>
                      ) : sub.approvalStatus === "revision_requested" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-700 border border-amber-500/30 animate-pulse">
                          <AlertTriangle className="size-3 text-amber-600" />
                          Revision Required
                        </span>
                      ) : sub.approvalStatus === "rejected" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-700 border border-rose-500/30">
                          <X className="size-3 text-rose-600" />
                          Rejected by Admin
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-sky-500/10 text-sky-700 border border-sky-500/20">
                          <Clock className="size-3 text-sky-600" />
                          Pending Review
                        </span>
                      )}

                      {failedCount > 0 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-rose-500/15 text-rose-700 border border-rose-500/30">
                          {failedCount} Deficiencies
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 border border-emerald-500/30">
                          100% Compliant
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold text-muted-foreground bg-muted/60 ml-auto">
                        <CheckCircle2 className="size-2.5 text-emerald-600" />
                        Synced
                      </span>
                    </div>

                    {/* 3. Admin Reviewer Note (if present) */}
                    {sub.approvalNotes && (
                      <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-900 dark:text-amber-200 text-xs">
                        <ShieldAlert className="size-3.5 shrink-0 mt-0.5 text-amber-600" />
                        <div>
                          <span className="font-bold text-[11px]">Super Admin Note: </span>
                          <span className="leading-snug">{sub.approvalNotes}</span>
                        </div>
                      </div>
                    )}

                    {/* Sleek Horizontal Metric Strip */}
                    <div className="grid grid-cols-4 divide-x divide-border/60 rounded-xl bg-muted/30 border border-border/60 py-2 text-center">
                      <div>
                        <span className="block text-sm font-black text-foreground">{totalItems}</span>
                        <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Checked</span>
                      </div>
                      <div>
                        <span className="block text-sm font-black text-emerald-600">{passedCount}</span>
                        <span className="text-[10px] uppercase font-bold text-emerald-700/80 tracking-wider">Passed</span>
                      </div>
                      <div>
                        <span className={`block text-sm font-black ${failedCount > 0 ? "text-rose-600" : "text-muted-foreground"}`}>{failedCount}</span>
                        <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Flagged</span>
                      </div>
                      <div>
                        <span className="block text-sm font-black text-primary">{complianceScore}%</span>
                        <span className="text-[10px] uppercase font-bold text-primary/80 tracking-wider">Score</span>
                      </div>
                    </div>

                    {/* Checkpoints Section (Always Visible & Generously Spaced) */}
                    <div className="space-y-3 pt-3">
                      <div className="flex items-center justify-between gap-2 pb-1">
                        <div className="flex items-center gap-2">
                          <ClipboardList className="size-4 text-primary shrink-0" />
                          <h4 className="text-xs font-black uppercase tracking-wider text-foreground">
                            Verified Checkpoints ({itemsList.length})
                          </h4>
                        </div>

                        {/* Filter Tabs */}
                        <div className="flex items-center gap-1 bg-muted/60 p-0.5 rounded-xl border border-border/60 text-[10.5px]">
                          <button
                            type="button"
                            onClick={() => setChecklistItemsFilter("all")}
                            className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                              checklistItemsFilter === "all" ? "bg-background text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            All ({itemsList.length})
                          </button>
                          {failedCount > 0 && (
                            <button
                              type="button"
                              onClick={() => setChecklistItemsFilter("fail")}
                              className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                                checklistItemsFilter === "fail" ? "bg-rose-500/20 text-rose-700 shadow-2xs" : "text-muted-foreground hover:text-rose-600"
                              }`}
                            >
                              Flagged ({failedCount})
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setChecklistItemsFilter("pass")}
                            className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                              checklistItemsFilter === "pass" ? "bg-emerald-500/20 text-emerald-700 shadow-2xs" : "text-muted-foreground hover:text-emerald-600"
                            }`}
                          >
                            Passed ({passedCount})
                          </button>
                        </div>
                      </div>

                      {/* Clean & Beautifully Spaced Checkpoint Items */}
                      <div className="space-y-3">
                        {visibleItems.length === 0 ? (
                          <div className="p-6 text-center text-xs text-muted-foreground rounded-2xl border border-dashed border-border/80 bg-muted/20">
                            No checkpoints match selected filter.
                          </div>
                        ) : (
                          visibleItems.map((item: any, idx: number) => {
                            const isFail = item.status === "fail"
                            const isPass = item.status === "pass"

                            return (
                              <div
                                key={item.id || idx}
                                className={`p-4 rounded-2xl border text-xs space-y-2.5 transition-all shadow-2xs ${
                                  isFail
                                    ? "bg-rose-500/5 border-rose-500/40 ring-1 ring-rose-500/20"
                                    : "bg-card border-border/70 hover:border-border"
                                }`}
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="space-y-1.5 min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="text-[11px] font-mono font-bold text-muted-foreground">
                                        #{idx + 1}
                                      </span>
                                      {item.tradeSpecific && (
                                        <Badge variant="outline" className="text-[9px] py-0 px-1.5 font-bold border-indigo-500/30 text-indigo-700 bg-indigo-500/10">
                                          {item.tradeSpecific}
                                        </Badge>
                                      )}
                                      {item.checklistPhase && (
                                        <Badge variant="outline" className="text-[9px] py-0 px-1.5 font-semibold border-amber-500/30 text-amber-700 bg-amber-500/10">
                                          {item.checklistPhase === "one_time_setup" ? "One-Time Setup" : "Daily Check"}
                                        </Badge>
                                      )}
                                      {item.triggerType && (
                                        <Badge variant="outline" className="text-[9px] py-0 px-1.5 font-medium text-muted-foreground">
                                          {CHECKLIST_TRIGGER_LABELS[item.triggerType as keyof typeof CHECKLIST_TRIGGER_LABELS]?.shortLabel || item.triggerType}
                                        </Badge>
                                      )}
                                      {item.oshaRef && (
                                        <Badge variant="outline" className="text-[9px] py-0 px-1.5 font-mono text-muted-foreground border-border/80">
                                          OSHA {item.oshaRef}
                                        </Badge>
                                      )}
                                      {item.category && (
                                        <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wide">
                                          {item.category.replace("_", " ")}
                                        </span>
                                      )}
                                    </div>

                                    <p className="text-xs font-semibold text-foreground leading-relaxed">
                                      {item.labelEn}
                                    </p>
                                  </div>

                                  <div className="shrink-0 pt-0.5">
                                    {isPass && (
                                      <Badge className="bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/20 border-emerald-500/30 text-[10px] font-bold gap-1 px-2.5 py-0.5">
                                        <Check className="size-2.5 stroke-[3]" /> Pass
                                      </Badge>
                                    )}
                                    {isFail && (
                                      <Badge className="bg-rose-500/20 text-rose-700 hover:bg-rose-500/25 border-rose-500/40 text-[10px] font-black gap-1 px-2.5 py-0.5 animate-pulse">
                                        <AlertTriangle className="size-2.5" /> Flagged
                                      </Badge>
                                    )}
                                    {!isPass && !isFail && (
                                      <Badge variant="outline" className="text-[10px] text-muted-foreground px-2 py-0.5">
                                        N/A
                                      </Badge>
                                    )}
                                  </div>
                                </div>

                                {/* Field Remediation Note */}
                                {item.notes && (
                                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-900 dark:text-amber-200 space-y-0.5">
                                    <span className="font-bold text-[10px] uppercase tracking-wider block text-amber-800 dark:text-amber-300">
                                      Field Remediation Note:
                                    </span>
                                    <p className="leading-relaxed">{item.notes}</p>
                                  </div>
                                )}

                                {/* Attached Foreman Exact Voice Recording */}
                                {item.audioUri && (
                                  <div className="pt-1">
                                    <VoiceAudioPlayer
                                      audioUri={item.audioUri}
                                      duration={item.audioDuration}
                                      label="Foreman Exact Voice Recording"
                                    />
                                  </div>
                                )}

                                {/* Photo Evidence Thumbnail */}
                                {item.photoUri && (
                                  <div className="flex items-center gap-2.5 pt-1">
                                    <div
                                      onClick={() => setLightboxPhoto({ uri: item.photoUri, label: item.labelEn })}
                                      className="group relative size-14 rounded-xl overflow-hidden border border-border cursor-pointer shadow-2xs hover:ring-2 hover:ring-primary transition-all shrink-0"
                                    >
                                      <img
                                        src={item.photoUri}
                                        alt="Checkpoint evidence"
                                        className="size-full object-cover group-hover:scale-105 transition-transform"
                                      />
                                      <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white">
                                        <ZoomIn className="size-3.5" />
                                      </div>
                                    </div>
                                    <div className="text-[11px] space-y-0.5">
                                      <span className="font-semibold text-foreground block">Attached Photo Proof</span>
                                      <span className="text-muted-foreground text-[10.5px]">Tap thumbnail to view full-size</span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* Compact Foreman Digital Sign-Off & GPS Geolocation Footer */}
                    <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-3 text-xs flex-wrap">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="size-4 text-emerald-600 shrink-0" />
                          <div>
                            <p className="text-[11px] font-semibold text-foreground">
                              Attested by {sub.foremanName}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              Cal/OSHA Title 8 § 1509 Compliant
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 text-[10.5px] font-mono text-muted-foreground pt-0.5">
                          <MapPin className="size-3 text-emerald-600 shrink-0" />
                          <span className="truncate">
                            GPS: {sub.data?.gpsCoordinates || "34.0689° N, 118.4452° W (±4m)"}
                          </span>
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 text-[9px] font-bold shrink-0">
                            Geofence Verified
                          </span>
                        </div>
                      </div>

                      {hasSignature && (
                        <div className="h-8 max-w-[120px] flex items-center justify-end shrink-0">
                          <img
                            src={sub.signatureUri || sub.data?.signatureUri}
                            alt="Foreman Signature"
                            className="max-h-7 object-contain"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: TOOLBOX TALKS VIEW */}
      {activeTab === "toolbox" && (
        <div className="space-y-3 animate-in fade-in duration-200">
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-2">
              <FileCheck className="size-4 text-emerald-600" />
              <h2 className="text-sm font-bold text-foreground">Toolbox Talks</h2>
              <span className="text-[11px] font-semibold text-muted-foreground bg-muted/80 px-2 py-0.5 rounded-full border border-border/60">
                {toolboxSubmissions.length}
              </span>
            </div>
          </div>

          {toolboxSubmissions.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-border/80 bg-card/60 p-8 text-center space-y-3">
              <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600">
                <FileCheck className="size-6 stroke-[2]" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-foreground">No Toolbox Talks Logged</h4>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  When foremen conduct tailgate safety talks and log crew signatures, records will appear here.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {toolboxSubmissions.map((sub) => (
                <div
                  key={sub.id}
                  className="rounded-2xl border border-border bg-card p-3.5 space-y-3 shadow-xs hover:border-emerald-500/40 transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <Badge className="bg-emerald-500/15 text-emerald-700 border-emerald-500/30 text-[10px] font-bold">
                          TOOLBOX TALK
                        </Badge>
                        <span className="text-[10.5px] text-muted-foreground font-mono">
                          {sub.timestamp}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-foreground leading-snug">{sub.title}</h4>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Building2 className="size-3.5 text-primary" />
                        {sub.jobSiteName}
                      </p>
                    </div>

                    <Badge variant="success" className="text-[9.5px] gap-1 shrink-0">
                      <CheckCircle2 className="size-2.5" />
                      Synced
                    </Badge>
                  </div>

                  <div className="bg-muted/30 p-2.5 rounded-xl border border-border/50 text-xs space-y-1">
                    <div className="flex items-center justify-between text-foreground font-medium">
                      <span>Foreman: <strong>{sub.foremanName}</strong></span>
                      {sub.data?.durationMinutes && (
                        <span className="text-muted-foreground">{sub.data.durationMinutes} min meeting</span>
                      )}
                    </div>
                    {sub.data?.attendees && (
                      <p className="text-[11px] text-muted-foreground">
                        Attendees ({sub.data.attendees.length}): {sub.data.attendees.join(", ")}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-border/50 text-xs">
                    <span className="flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                      <ShieldCheck className="size-3.5 text-emerald-600" />
                      Signed Crew Roster Attached
                    </span>

                    <Button
                      size="sm"
                      onClick={() => {
                        const job = jobsites.find((j) => j.id === sub.jobSiteId)
                        downloadComplianceReportPDF(
                          sub,
                          job,
                          sub.signatureUri || sub.data?.signatureUri
                        )
                      }}
                      className="text-xs font-bold h-8 px-3 gap-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs cursor-pointer"
                    >
                      <Download className="size-3" />
                      Download Signed PDF
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: ALL SIGNED LOGS & COMPLIANCE FEED */}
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
              <span>All ({relevantSubmissions.length})</span>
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
              <span>Checklists ({checklistSubmissions.length})</span>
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
              <span>Toolbox ({toolboxSubmissions.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setFilterType("claims")}
              className={`flex-1 min-h-[34px] py-1 px-2 rounded-xl text-center flex items-center justify-center transition-all cursor-pointer ${
                filterType === "claims"
                  ? "bg-rose-500/15 text-rose-700 shadow-xs font-bold border border-rose-500/30"
                  : "text-muted-foreground hover:text-rose-600"
              }`}
            >
              <span className="flex items-center gap-1">
                {claimSubmissions.length > 0 && <span className="size-1.5 rounded-full bg-rose-600"></span>}
                Claims ({claimSubmissions.length})
              </span>
            </button>
          </div>

          {/* Submissions Feed List */}
          <div className="space-y-2.5">
            {filteredSubmissions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                No logs recorded yet.
              </div>
            ) : (
              filteredSubmissions.map((sub) => {
                const isChecklist = sub.moduleType === "daily_checklist"
                const passedCount = sub.data?.passedCount ?? 0
                const failedCount = sub.data?.failedCount ?? 0
                const totalItems = sub.data?.totalItems || (sub.data?.items ? sub.data.items.length : 20)

                return (
                  <div
                    key={sub.id}
                    className="rounded-2xl border border-border bg-card p-3 space-y-2.5 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                          <Badge
                            variant={
                              sub.moduleType === "claim_alert"
                                ? "destructive"
                                : sub.moduleType === "toolbox_talk"
                                ? "warning"
                                : "default"
                            }
                            className="text-[9px] h-4 font-bold"
                          >
                            {sub.moduleType.replace("_", " ").toUpperCase()}
                          </Badge>
                          {isChecklist && (() => {
                            const pm = getAuditPhaseMeta(sub)
                            return (
                              <Badge variant="outline" className={`text-[9px] h-4 font-bold ${pm.cls}`}>
                                {pm.label}
                              </Badge>
                            )
                          })()}
                          {isChecklist && Array.isArray(sub.data?.activeTrades) && sub.data.activeTrades.length > 0 && (
                            <Badge variant="outline" className="text-[9px] h-4 font-semibold border-indigo-500/30 text-indigo-700 bg-indigo-500/10">
                              {(sub.data.activeTrades as string[]).join(", ")}
                            </Badge>
                          )}
                          {isChecklist && failedCount > 0 && (
                            <Badge className="bg-rose-500/15 text-rose-700 text-[9px] h-4 font-bold border-rose-500/30">
                              {failedCount} DEFICIENCY
                            </Badge>
                          )}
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

                    {/* Metadata Box */}
                    {sub.moduleType === "claim_alert" ? (
                      <div className="bg-rose-500/10 p-2.5 rounded-xl border border-rose-500/30 text-[10.5px] space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-rose-800 dark:text-rose-300">
                            {sub.data?.claimType === "wc"
                              ? "Workers' Comp Injury"
                              : sub.data?.claimType === "auto"
                              ? "Commercial Auto Collision"
                              : sub.data?.claimType === "gl"
                              ? "General Liability Property Loss"
                              : "Equipment Breakdown"}
                          </span>
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            {sub.data?.lostTime || "First-Aid Treated"}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-rose-500/20 text-muted-foreground">
                          <div>
                            <span className="block text-[9.5px] font-bold uppercase">Affected Party:</span>
                            <span className="font-semibold text-foreground truncate block">
                              {sub.data?.injuredWorker || sub.data?.companyDriver || sub.data?.affectedParty?.name || "Field Team Member"}
                            </span>
                          </div>
                          <div>
                            <span className="block text-[9.5px] font-bold uppercase">Clinic Triage:</span>
                            <span className="font-semibold text-foreground truncate block">
                              🏥 {sub.data?.clinic || "Occupational Clinic"}
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-muted/30 p-2 rounded-xl border border-border/50 text-[10.5px] text-muted-foreground space-y-0.5">
                        <div className="flex items-center justify-between text-foreground font-medium">
                          <span>Foreman: <strong>{sub.foremanName}</strong></span>
                          {isChecklist && (
                            <span className="font-bold text-emerald-700">
                              {passedCount} / {totalItems} Passed
                            </span>
                          )}
                        </div>
                        {sub.data?.attendees && (
                          <p className="text-[10px]">
                            Attendees ({sub.data.attendees.length}): {sub.data.attendees.join(", ")}
                          </p>
                        )}
                        {isChecklist && sub.data?.inspectingArea && (
                          <p className="text-[10px] text-muted-foreground">
                            Area: <span className="text-foreground font-semibold">{sub.data.inspectingArea}</span>
                          </p>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-1 border-t border-border/50 text-xs">
                      <span className="flex items-center gap-1 text-[10.5px] text-emerald-600 font-medium">
                        <FileText className="size-3 text-emerald-600" />
                        Signed PDF Ready
                      </span>

                      <div className="flex items-center gap-1.5">
                        {isChecklist && (
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => setSelectedChecklistSub(sub)}
                            className="text-[11px] h-7 gap-1 rounded-lg"
                          >
                            <Eye className="size-3 text-primary" />
                            Review
                          </Button>
                        )}
                        {sub.moduleType === "claim_alert" && (
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => setSelectedClaimSub(sub)}
                            className="text-[11px] h-7 gap-1 rounded-lg border-rose-500/40 text-rose-700 hover:bg-rose-500/10 font-bold"
                          >
                            <ShieldAlert className="size-3 text-rose-600" />
                            Review Claim
                          </Button>
                        )}
                        <Button
                          size="xs"
                          onClick={() => {
                            const job = jobsites.find((j) => j.id === sub.jobSiteId)
                            downloadComplianceReportPDF(
                              sub,
                              job,
                              sub.signatureUri || sub.data?.signatureUri
                            )
                          }}
                          className="text-[11px] h-7 gap-1 bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg shadow-2xs"
                        >
                          <Download className="size-3" />
                          Download PDF
                        </Button>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}

      {/* TAB: SUBCONTRACTOR COI COMPLIANCE & GATEKEEPER MATRIX */}
      {activeTab === "subcontractors" && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h3 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-indigo-600" />
                Subcontractor COI Vault & Tracking
              </h3>
              <p className="text-[11px] text-muted-foreground leading-snug">
                Office staff uploads, expiration monitoring, and certificate verification status
              </p>
            </div>
            <Button
              size="xs"
              className="text-[11px] font-semibold bg-indigo-600 hover:bg-indigo-700 text-white gap-1 shadow-2xs h-7 shrink-0"
              onClick={() => navigate("/modules/subcontractor-coi?tab=upload")}
            >
              <Plus className="size-3" />
              Upload / Request COI
            </Button>
          </div>

          {(subCoiAlertStats.expired > 0 || subCoiAlertStats.expiringSoon > 0) && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 flex items-start gap-2.5">
              <AlertTriangle className="size-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-[11px] leading-snug">
                <p className="font-bold text-amber-800 dark:text-amber-300">
                  COI Expiration Alert
                </p>
                <p className="text-amber-700/90 dark:text-amber-400">
                  {subCoiAlertStats.expired > 0
                    ? `${subCoiAlertStats.expired} expired COI(s)`
                    : ""}
                  {subCoiAlertStats.expired > 0 && subCoiAlertStats.expiringSoon > 0 ? " and " : ""}
                  {subCoiAlertStats.expiringSoon > 0
                    ? `${subCoiAlertStats.expiringSoon} expiring within 30 days`
                    : ""}
                  . Upload a renewed COI or send a request.
                </p>
              </div>
            </div>
          )}

          {/* Subcontractor Cards List */}
          <div className="space-y-2.5">
            {/* Live Submissions from App */}
            {dedupedSubCois.map((sub, i) => {
              const data = sub.data || {}
              const expiryInfo = getSubCoiExpiryStatus(
                data.policyExpDate,
                data.complianceStatus,
                data.documentUrl
              )
              const cardBorder =
                expiryInfo.badgeTone === "emerald"
                  ? "border-emerald-500/40 bg-emerald-500/5"
                  : expiryInfo.badgeTone === "rose"
                  ? "border-rose-500/40 bg-rose-500/5"
                  : "border-amber-500/40 bg-amber-500/5"

              const badgeToneClass =
                expiryInfo.badgeTone === "emerald"
                  ? "border-emerald-500/40 text-emerald-700 bg-emerald-500/15"
                  : expiryInfo.badgeTone === "rose"
                  ? "border-rose-500/40 text-rose-700 bg-rose-500/15"
                  : "border-amber-500/40 text-amber-700 bg-amber-500/15"

              const isOfficeUpload = data.workflowType === "office_upload" || Boolean(data.documentUrl)
              const onSiteNames = getOnSiteJobNames(data)

              return (
                <div
                  key={sub.id || i}
                  className={`p-3.5 rounded-2xl border transition-all ${cardBorder}`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <Building2 className="size-3.5 text-indigo-600 shrink-0" />
                        <h4 className="font-bold text-foreground text-xs truncate">
                          {data.subcontractorName || sub.title}
                        </h4>
                      </div>
                      <p className="text-[10.5px] text-muted-foreground mt-0.5">
                        {data.trade || "Specialty Contractor"} • Contact: {data.contactPerson || "Lead Rep"}
                      </p>
                    </div>

                    <Badge variant="outline" className={`text-[9.5px] font-bold shrink-0 ${badgeToneClass}`}>
                      {expiryInfo.label}
                    </Badge>
                  </div>

                  {onSiteNames.length > 0 && (
                    <div className="flex flex-wrap gap-1 pb-2">
                      {onSiteNames.map((siteName) => (
                        <Badge
                          key={siteName}
                          variant="outline"
                          className="text-[9.5px] font-bold border-indigo-500/35 bg-indigo-500/10 text-indigo-700 gap-1"
                        >
                          <MapPin className="size-2.5" />
                          <span>On Site: {siteName}</span>
                        </Badge>
                      ))}
                    </div>
                  )}

                  {(data.carrierName || data.policyNumber || data.policyExpDate) && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-foreground/90 pb-2">
                      {data.carrierName && (
                        <span>
                          <strong className="text-muted-foreground">Carrier:</strong> {data.carrierName}
                        </span>
                      )}
                      {data.policyNumber && (
                        <span className="font-mono">
                          <strong className="text-muted-foreground font-sans">Policy #:</strong> {data.policyNumber}
                        </span>
                      )}
                      {data.policyExpDate && (
                        <span
                          className={`font-mono font-semibold ${
                            expiryInfo.state === "expired"
                              ? "text-rose-600"
                              : expiryInfo.state === "expiring_soon"
                              ? "text-amber-600"
                              : "text-emerald-600"
                          }`}
                        >
                          Exp: {data.policyExpDate}
                        </span>
                      )}
                    </div>
                  )}

                  {/* 5 Coverage Pillars Badges */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-border/50">
                    <div className="flex flex-wrap gap-1 text-[9.5px]">
                      <span className="px-2 py-0.5 rounded bg-muted font-mono font-medium">
                        GL: {data.requiredCoverages?.generalLiability || "$1M/$2M"}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-muted font-mono font-medium">Auto: $1M</span>
                      <span className="px-2 py-0.5 rounded bg-muted font-mono font-medium">WC: Statutory</span>
                      <span className="px-2 py-0.5 rounded bg-muted font-mono font-medium">
                        Umbrella: {data.requiredCoverages?.umbrella || "$5M"}
                      </span>
                    </div>

                    {data.documentUrl && (
                      <a
                        href={String(data.documentUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 hover:underline shrink-0"
                      >
                        <ExternalLink className="size-3" />
                        View COI
                      </a>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-2 mt-1">
                    <span>
                      {isOfficeUpload
                        ? `Uploaded by Office: ${sub.foremanName || "Office Staff"}`
                        : `Requested by: ${sub.foremanName || "Field Lead"}`}
                    </span>
                    <span className="font-mono">{sub.timestamp || "Today"}</span>
                  </div>
                </div>
              )
            })}

            {/* Baseline Verified Subs from Database */}
            {filteredBaselineSubs.map((sub, idx) => {
              const expiryInfo = getSubCoiExpiryStatus(sub.expires, "verified", "baseline")
              const badgeToneClass =
                expiryInfo.badgeTone === "emerald"
                  ? "border-emerald-500/40 text-emerald-700 bg-emerald-500/10"
                  : expiryInfo.badgeTone === "rose"
                  ? "border-rose-500/40 text-rose-700 bg-rose-500/10"
                  : "border-amber-500/40 text-amber-700 bg-amber-500/10"

              const expTextColor =
                expiryInfo.state === "expired"
                  ? "text-rose-600"
                  : expiryInfo.state === "expiring_soon"
                  ? "text-amber-600"
                  : "text-emerald-600"

              return (
                <div
                  key={sub.name || idx}
                  className="p-3.5 rounded-2xl border border-border/80 bg-card hover:border-primary/40 transition-all space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-foreground text-xs">{sub.name}</h4>
                      <p className="text-[10.5px] text-muted-foreground">
                        {sub.trade} • Lead: {sub.contact}
                      </p>
                    </div>
                    <Badge variant="outline" className={`text-[9.5px] font-bold ${badgeToneClass}`}>
                      {expiryInfo.label}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-1 border-t border-border/50">
                    <span className="font-mono">{sub.limits}</span>
                    <span className={`font-mono font-semibold ${expTextColor}`}>
                      Exp: {sub.expires}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* TAB 3: CERTIFICATION EXPOSURE & TRACKING */}
      {activeTab === "certifications" && (
        <div className="space-y-3 animate-in fade-in duration-200">
          {/* Header Bar with Count */}
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
                OSHA Certifications
              </h3>
              <p className="text-[11px] text-muted-foreground leading-snug">
                Company-wide compliance & proactive 30-day expiration tracking
              </p>
            </div>
            <span
              className={`shrink-0 inline-flex items-center px-2.5 py-1 rounded-full text-[10.5px] font-bold tracking-tight whitespace-nowrap shadow-2xs ${
                urgentCertsCount > 0
                  ? "bg-amber-600/90 text-white border border-amber-500/30"
                  : "bg-emerald-600/90 text-white border border-emerald-500/30"
              }`}
            >
              {urgentCertsCount > 0 ? `${urgentCertsCount} Action Required` : "100% Compliant"}
            </span>
          </div>

          {/* Segmented Filter Pills */}
          <div className="grid grid-cols-3 p-1 rounded-2xl bg-muted/60 border border-border/70 text-xs font-bold">
            <button
              type="button"
              onClick={() => setBossCertFilter("all")}
              className={`py-1.5 rounded-xl transition-all cursor-pointer text-center ${
                bossCertFilter === "all"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              All Records
            </button>
            <button
              type="button"
              onClick={() => setBossCertFilter("action_required")}
              className={`py-1.5 rounded-xl transition-all cursor-pointer text-center flex items-center justify-center gap-1 ${
                bossCertFilter === "action_required"
                  ? "bg-amber-500 text-white shadow-2xs"
                  : "text-amber-800 dark:text-amber-300 hover:text-amber-600"
              }`}
            >
              <span>Action ({urgentCertsCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setBossCertFilter("valid")}
              className={`py-1.5 rounded-xl transition-all cursor-pointer text-center ${
                bossCertFilter === "valid"
                  ? "bg-emerald-600 text-white shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Valid
            </button>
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
            <div className="space-y-2.5">
              {crew.flatMap((w) => {
                const certs = w.certifications && w.certifications.length > 0 ? w.certifications : []
                return certs.map((c, idx) => ({ ...c, worker: w, uniqueKey: `${w.id}-${idx}` }))
              })
              .filter((item) => {
                const calc = computeCertStatus(item.expiresDate, item.status)
                if (bossCertFilter === "action_required") return calc.isPending || calc.isRejected || calc.isExpired || calc.isExpiring
                if (bossCertFilter === "valid") return !calc.isPending && !calc.isRejected && !calc.isExpired && !calc.isExpiring
                return true
              })
              .map((item) => {
                const calc = computeCertStatus(item.expiresDate, item.status)
                const isExpired = calc.isExpired
                const isExpiring = calc.isExpiring
                const isPending = calc.isPending
                const isRejected = calc.isRejected

                return (
                  <div
                    key={item.uniqueKey}
                    className={`p-3.5 rounded-3xl border transition-all space-y-2.5 shadow-2xs ${
                      isRejected
                        ? "border-rose-500/50 bg-rose-500/10"
                        : isPending
                        ? "border-amber-500/50 bg-amber-500/10"
                        : isExpired
                        ? "border-rose-500/40 bg-rose-500/5"
                        : isExpiring
                        ? "border-amber-500/40 bg-amber-500/5"
                        : "border-border/80 bg-card"
                    }`}
                  >
                    {/* Top Row: Worker & Trade + Status Badge */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div
                          className={`flex size-10 items-center justify-center rounded-2xl shrink-0 shadow-xs ${
                            isRejected
                              ? "bg-rose-500/20 text-rose-600"
                              : isPending
                              ? "bg-amber-500/20 text-amber-600"
                              : isExpired
                              ? "bg-rose-500/15 text-rose-600"
                              : isExpiring
                              ? "bg-amber-500/15 text-amber-600"
                              : "bg-primary/10 text-primary"
                          }`}
                        >
                          <Award className="size-5" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <h4 className="text-xs sm:text-sm font-black text-foreground leading-snug truncate">
                            {item.name}
                          </h4>
                          <p className="text-[11.5px] text-muted-foreground flex items-center gap-1.5 font-semibold">
                            <span className="text-foreground/90 font-bold">{item.worker.name}</span>
                            <span className="text-muted-foreground/60">•</span>
                            <span className="truncate">{item.worker.trade || item.worker.role}</span>
                          </p>
                        </div>
                      </div>

                      {/* Right Status Badge */}
                      {isRejected ? (
                        <Badge className="bg-rose-600 text-white border-0 text-[10px] font-bold px-2.5 py-1 shrink-0 shadow-2xs whitespace-nowrap rounded-lg">
                          Rejected
                        </Badge>
                      ) : isPending ? (
                        <Badge className="bg-amber-600 text-white border-0 text-[10px] font-bold px-2.5 py-1 shrink-0 shadow-2xs whitespace-nowrap animate-pulse rounded-lg">
                          Pending Review
                        </Badge>
                      ) : isExpired ? (
                        <Badge className="bg-rose-600 text-white border-0 text-[10px] font-bold px-2.5 py-1 shrink-0 shadow-2xs whitespace-nowrap rounded-lg">
                          {calc.label}
                        </Badge>
                      ) : isExpiring ? (
                        <Badge className="bg-amber-500 text-white border-0 text-[10px] font-bold px-2.5 py-1 shrink-0 shadow-2xs whitespace-nowrap animate-pulse rounded-lg">
                          {calc.label}
                        </Badge>
                      ) : (
                        <Badge className="bg-emerald-600 text-white border-0 text-[10px] font-bold px-2.5 py-1 shrink-0 shadow-2xs whitespace-nowrap rounded-lg">
                          {calc.label}
                        </Badge>
                      )}
                    </div>

                    {/* Metadata: Issued & Expiry */}
                    <div className="grid grid-cols-2 gap-3 pt-2 border-t border-border/60 text-xs">
                      <div>
                        <span className="text-[10.5px] text-muted-foreground font-medium block">
                          Issue Date:
                        </span>
                        <p className="font-mono font-bold text-foreground text-xs">
                          {item.issuedDate || "2024-01-10"}
                        </p>
                      </div>
                      <div>
                        <span className="text-[10.5px] text-muted-foreground font-medium block">
                          Expiration Date:
                        </span>
                        <p className="font-mono font-bold text-foreground text-xs">
                          {item.expiresDate || "2026-11-30"}
                        </p>
                      </div>
                    </div>

                    {/* Actions Row */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/50 text-[11px]">
                      <span className="text-[10.5px] text-muted-foreground truncate">
                        Site: <strong className="text-foreground/80">{activeJob?.name || "All Assigned Sites"}</strong>
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          type="button"
                          size="xs"
                          variant="secondary"
                          onClick={() => setViewingBossCert(item)}
                          className="h-7 px-2.5 text-[10.5px] font-bold rounded-xl gap-1 cursor-pointer bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20"
                        >
                          <Eye className="size-3" />
                          <span>View Card</span>
                        </Button>
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() => openEditWorkerModal(item.worker)}
                          className="h-7 px-2.5 text-[10.5px] font-bold rounded-xl gap-1 cursor-pointer hover:bg-muted transition-colors border-border/70"
                        >
                          <Edit2 className="size-3 text-muted-foreground" />
                          <span>Renew</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* 🚀 VIEW WORKER CERTIFICATE CARD MODAL FOR BOSS */}
      {viewingBossCert && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full sm:max-w-lg bg-card rounded-t-3xl sm:rounded-3xl border-t sm:border border-border/80 p-4 sm:p-6 shadow-2xl animate-in slide-in-from-bottom duration-300 max-h-[90vh] flex flex-col mb-0">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-border/70 shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-2xl bg-primary text-white shadow-xs">
                  <Award className="size-5" />
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-black text-foreground">
                    Worker Credential Card
                  </h4>
                  <p className="text-[11px] text-muted-foreground font-medium">
                    {viewingBossCert.worker.name} • {viewingBossCert.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingBossCert(null)}
                className="rounded-full p-2 bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-3.5 py-3 text-xs">
              {/* Physical Evidence Photo or Verified Card */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Camera className="size-3.5 text-primary" />
                    Physical Card / Scanned Evidence
                  </span>
                  {(viewingBossCert.fileUrl || viewingBossCert.worker.documentUrl) ? (
                    <span className="text-[10px] text-emerald-600 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      Uploaded Card Photo
                    </span>
                  ) : (
                    <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full border border-border/60">
                      Digital Verification
                    </span>
                  )}
                </div>

                <div className="relative rounded-2xl border border-border/80 bg-muted/30 overflow-hidden shadow-xs">
                  {(viewingBossCert.fileUrl || viewingBossCert.worker.documentUrl) ? (
                    <div className="relative aspect-video w-full max-h-56 bg-black/5 flex items-center justify-center overflow-hidden group">
                      <img
                        src={viewingBossCert.fileUrl || viewingBossCert.worker.documentUrl}
                        alt="Certificate Evidence"
                        className="w-full h-full object-contain cursor-pointer transition-transform duration-200 group-hover:scale-102"
                        onClick={() => {
                          const url = viewingBossCert.fileUrl || viewingBossCert.worker.documentUrl
                          if (url) window.open(url, "_blank")
                        }}
                      />
                      <div className="absolute bottom-2 right-2">
                        <Button
                          size="xs"
                          variant="secondary"
                          className="h-7 text-[10px] font-semibold bg-background/90 backdrop-blur-xs shadow-xs gap-1 hover:bg-background cursor-pointer"
                          onClick={() => {
                            const url = viewingBossCert.fileUrl || viewingBossCert.worker.documentUrl
                            if (url) window.open(url, "_blank")
                          }}
                        >
                          <ExternalLink className="size-3" />
                          <span>Full Photo</span>
                        </Button>
                      </div>
                    </div>
                  ) : (
                    /* Realistic Physical Wallet Card Graphic */
                    <div className="p-4 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white rounded-2xl border border-slate-700/80 shadow-md space-y-3 font-sans relative overflow-hidden">
                      <div className="absolute -right-8 -bottom-8 size-32 rounded-full bg-primary/10 blur-xl pointer-events-none" />
                      <div className="flex items-center justify-between border-b border-slate-700/80 pb-2.5">
                        <div className="flex items-center gap-2">
                          <div className="size-6 rounded bg-primary text-white flex items-center justify-center font-black text-[10px]">
                            OSHA
                          </div>
                          <span className="text-[11px] font-bold tracking-wider uppercase text-slate-200">
                            Official Safety Credential
                          </span>
                        </div>
                        <span className="text-[9.5px] font-mono text-emerald-400 bg-emerald-950/80 border border-emerald-500/40 px-2 py-0.5 rounded font-bold">
                          Active Card
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 py-1 items-center">
                        <div className="col-span-2 space-y-1">
                          <p className="text-[9.5px] uppercase tracking-wider text-slate-400">Cardholder Name</p>
                          <p className="text-sm font-black text-white tracking-tight">{viewingBossCert.worker.name}</p>
                          <p className="text-[10px] text-slate-300 font-medium truncate">{viewingBossCert.name}</p>
                        </div>
                        <div className="col-span-1 flex flex-col items-center justify-center bg-slate-800/80 p-2 rounded-xl border border-slate-700">
                          <QrCode className="size-8 text-white/90" />
                          <span className="text-[8px] font-mono text-slate-400 mt-1">VERIFIED</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-slate-700/80 text-[9.5px] text-slate-400 font-mono">
                        <span>ID: CERT-{(viewingBossCert.worker.id || "").replace(/\D/g, "") || "ACTIVE"}</span>
                        <span>Expires: {viewingBossCert.expiresDate}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Verified Metadata Specs */}
              <div className="p-3.5 rounded-2xl border border-border/80 bg-muted/20 space-y-2.5">
                <div className="flex items-center justify-between text-xs pb-2 border-b border-border/60">
                  <span className="text-muted-foreground font-semibold">Worker:</span>
                  <span className="font-bold text-foreground">{viewingBossCert.worker.name}</span>
                </div>
                <div className="flex items-center justify-between text-xs pb-2 border-b border-border/60">
                  <span className="text-muted-foreground font-semibold">Role / Trade:</span>
                  <span className="font-semibold text-foreground">{viewingBossCert.worker.role} • {viewingBossCert.worker.trade}</span>
                </div>
                <div className="flex items-center justify-between text-xs pb-2 border-b border-border/60">
                  <span className="text-muted-foreground font-semibold">Issue Date:</span>
                  <span className="font-mono font-semibold text-foreground">{viewingBossCert.issuedDate || "2024-01-10"}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground font-semibold">Expiration Date:</span>
                  <span className="font-mono font-bold text-primary">{viewingBossCert.expiresDate || "2026-11-30"}</span>
                </div>
              </div>
            </div>

            {/* Action Footer */}
            <div className="pt-2 border-t border-border/70 space-y-2 shrink-0">
              {viewingBossCert.status === "pending_verification" && (
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    onClick={async () => {
                      await reviewCertificationRecord(
                        viewingBossCert.worker.id,
                        viewingBossCert.name,
                        "approve"
                      )
                      setViewingBossCert(null)
                    }}
                    className="h-10 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 cursor-pointer shadow-xs"
                  >
                    <CheckCircle2 className="size-3.5" />
                    <span>Approve & Verify</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={async () => {
                      const reason = window.prompt("Enter reason for rejection (e.g. Blurry photo, Expired, Wrong Name):", "Photo illegible or mismatched details")
                      if (reason !== null) {
                        await reviewCertificationRecord(
                          viewingBossCert.worker.id,
                          viewingBossCert.name,
                          "reject",
                          reason
                        )
                        setViewingBossCert(null)
                      }
                    }}
                    className="h-10 text-xs font-bold rounded-xl border-rose-500/50 text-rose-600 hover:bg-rose-500/10 gap-1.5 cursor-pointer"
                  >
                    <X className="size-3.5" />
                    <span>Reject</span>
                  </Button>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => setViewingBossCert(null)}
                  className="flex-1 h-10 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Close
                </Button>
                <Button
                  onClick={() => {
                    const targetWorker = viewingBossCert.worker
                    setViewingBossCert(null)
                    openEditWorkerModal(targetWorker)
                  }}
                  className="flex-1 h-10 text-xs font-bold rounded-xl bg-primary text-white hover:bg-primary/90 gap-1.5 cursor-pointer"
                >
                  <Edit2 className="size-3.5" />
                  <span>Renew Expiry</span>
                </Button>
              </div>
            </div>
          </div>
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

      {/* 🔍 CHECKLIST INSPECTION DETAIL MODAL / SHEET (BOSS REVIEW) */}
      <Sheet
        open={!!selectedChecklistSub}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedChecklistSub(null)
            setChecklistItemsFilter("all")
          }
        }}
        side="bottom"
      >
        {selectedChecklistSub && (
          <div className="space-y-4 pb-6 max-h-[85vh] flex flex-col">
            <SheetHeader className="mb-2">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge className="bg-primary text-white text-[10px] font-bold">
                  {getAuditPhaseMeta(selectedChecklistSub).label.toUpperCase()} AUDIT
                </Badge>
                <Badge variant="outline" className="text-[10px] font-mono">
                  ID: #{String(selectedChecklistSub.id).slice(-8)}
                </Badge>
              </div>
              <SheetTitle className="text-base sm:text-lg font-black text-foreground pt-1 leading-snug">
                {selectedChecklistSub.title}
              </SheetTitle>
              <SheetDescription className="text-xs text-muted-foreground">
                Inspected by <strong className="text-foreground">{selectedChecklistSub.foremanName}</strong> ({selectedChecklistSub.foremanEmail || "Site Lead"}) on {selectedChecklistSub.timestamp}
              </SheetDescription>
            </SheetHeader>

            <div className="space-y-3.5 overflow-y-auto pr-1">
              {/* Project & Jobsite Details Card */}
              <div className="p-3 rounded-2xl bg-muted/40 border border-border/60 text-xs space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-muted-foreground">Active Jobsite</span>
                    <p className="font-bold text-foreground flex items-center gap-1 mt-0.5">
                      <Building2 className="size-3.5 text-primary shrink-0" />
                      {selectedChecklistSub.jobSiteName}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-muted-foreground">Inspected Area</span>
                    <p className="font-bold text-foreground mt-0.5">
                      {selectedChecklistSub.data?.inspectingArea || "Main Structural Zone"}
                    </p>
                  </div>
                </div>
                {(Array.isArray(selectedChecklistSub.data?.activeTrades) && selectedChecklistSub.data.activeTrades.length > 0) ||
                 (Array.isArray(selectedChecklistSub.data?.activeOperations) && selectedChecklistSub.data.activeOperations.length > 0) ? (
                  <div className="pt-1.5 border-t border-border/50 flex flex-wrap gap-1">
                    {(selectedChecklistSub.data?.activeTrades as string[] | undefined)?.map((tr) => (
                      <Badge
                        key={tr}
                        variant="outline"
                        className="text-[9.5px] font-bold border-indigo-500/30 bg-indigo-500/10 text-indigo-700"
                      >
                        {tr}
                      </Badge>
                    ))}
                    {(selectedChecklistSub.data?.activeOperations as string[] | undefined)?.map((op) => (
                      <Badge
                        key={op}
                        variant="outline"
                        className="text-[9px] font-mono border-amber-500/30 bg-amber-500/10 text-amber-700"
                      >
                        {V4_OPERATION_TRIGGER_OPTIONS.find((o) => o.key === op)?.labelEn || op}
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </div>

              {/* 4-Box Scorecard */}
              {(() => {
                const passed = selectedChecklistSub.data?.passedCount ?? 0
                const failed = selectedChecklistSub.data?.failedCount ?? 0
                const na = selectedChecklistSub.data?.naCount ?? 0
                const total = selectedChecklistSub.data?.totalItems || (selectedChecklistSub.data?.items ? selectedChecklistSub.data.items.length : 20)
                const score = total > 0 ? Math.round((passed / (total - na || 1)) * 100) : 100

                return (
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="p-2.5 rounded-2xl bg-muted/40 border border-border/60">
                      <span className="text-base font-black text-foreground">{total}</span>
                      <p className="text-[10px] font-bold text-muted-foreground">Standards</p>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30">
                      <span className="text-base font-black text-emerald-700">{passed}</span>
                      <p className="text-[10px] font-bold text-emerald-700">Passed</p>
                    </div>
                    <div className={`p-2.5 rounded-2xl border ${failed > 0 ? "bg-rose-500/10 border-rose-500/40 text-rose-700" : "bg-muted/40 border-border/60 text-muted-foreground"}`}>
                      <span className="text-base font-black">{failed}</span>
                      <p className="text-[10px] font-bold">Deficiencies</p>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-primary/10 border border-primary/30">
                      <span className="text-base font-black text-primary">{score}%</span>
                      <p className="text-[10px] font-bold text-primary">Compliance</p>
                    </div>
                  </div>
                )
              })()}

              {/* Deficiency Callout Banner if any */}
              {selectedChecklistSub.data?.failedCount > 0 && (
                <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 space-y-1 text-xs text-rose-900">
                  <div className="flex items-center gap-1.5 font-black text-rose-700">
                    <AlertTriangle className="size-4 shrink-0 text-rose-600" />
                    <span>Deficiencies Flagged for Corrective Action ({selectedChecklistSub.data.failedCount})</span>
                  </div>
                  <p className="text-[11px] text-rose-800">
                    Site foreman flagged the following checkpoints during safety walk. Immediate abatement or supervisor follow-up required.
                  </p>
                </div>
              )}

              {/* Checkpoint Item List Header & Filters */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase tracking-wider text-foreground">
                    Verified Checkpoints
                  </h4>
                  <div className="flex items-center gap-1 bg-muted/60 p-0.5 rounded-lg border border-border/60 text-[10.5px]">
                    <button
                      type="button"
                      onClick={() => setChecklistItemsFilter("all")}
                      className={`px-2 py-0.5 rounded-md font-bold transition-all cursor-pointer ${
                        checklistItemsFilter === "all" ? "bg-background text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      All
                    </button>
                    <button
                      type="button"
                      onClick={() => setChecklistItemsFilter("fail")}
                      className={`px-2 py-0.5 rounded-md font-bold transition-all cursor-pointer ${
                        checklistItemsFilter === "fail" ? "bg-rose-500/20 text-rose-700 shadow-2xs" : "text-muted-foreground hover:text-rose-600"
                      }`}
                    >
                      Flagged
                    </button>
                    <button
                      type="button"
                      onClick={() => setChecklistItemsFilter("pass")}
                      className={`px-2 py-0.5 rounded-md font-bold transition-all cursor-pointer ${
                        checklistItemsFilter === "pass" ? "bg-emerald-500/20 text-emerald-700 shadow-2xs" : "text-muted-foreground hover:text-emerald-600"
                      }`}
                    >
                      Passed
                    </button>
                  </div>
                </div>

                {/* Checkpoints Scrollable Container */}
                <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                  {(() => {
                    const items: any[] = selectedChecklistSub.data?.items || []
                    const filtered = items.filter((it) => {
                      if (checklistItemsFilter === "pass") return it.status === "pass"
                      if (checklistItemsFilter === "fail") return it.status === "fail"
                      if (checklistItemsFilter === "na") return it.status === "na"
                      return true
                    })

                    if (filtered.length === 0) {
                      return (
                        <p className="text-xs text-muted-foreground text-center py-4">
                          No checkpoints match selected filter.
                        </p>
                      )
                    }

                    return filtered.map((item, index) => {
                      const isFail = item.status === "fail"
                      const isPass = item.status === "pass"
                      const isNA = item.status === "na"

                      return (
                        <div
                          key={item.id || index}
                          className={`p-2.5 rounded-xl border text-xs space-y-2 transition-all ${
                            isFail
                              ? "bg-rose-500/5 border-rose-500/40 ring-1 ring-rose-500/20"
                              : "bg-card border-border/70"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[10px] font-mono font-bold text-muted-foreground">
                                  #{index + 1}
                                </span>
                                {item.tradeSpecific && (
                                  <Badge variant="outline" className="text-[9px] font-bold py-0 h-4 border-indigo-500/30 text-indigo-700 bg-indigo-500/10">
                                    {item.tradeSpecific}
                                  </Badge>
                                )}
                                {item.checklistPhase && (
                                  <Badge variant="outline" className="text-[9px] font-semibold py-0 h-4 border-amber-500/30 text-amber-700 bg-amber-500/10">
                                    {item.checklistPhase === "one_time_setup" ? "One-Time Setup" : "Daily Check"}
                                  </Badge>
                                )}
                                {item.triggerType && (
                                  <Badge variant="outline" className="text-[9px] font-medium py-0 h-4 text-muted-foreground">
                                    {CHECKLIST_TRIGGER_LABELS[item.triggerType as keyof typeof CHECKLIST_TRIGGER_LABELS]?.shortLabel || item.triggerType}
                                  </Badge>
                                )}
                                <Badge variant="outline" className="text-[9px] uppercase font-bold py-0 h-4">
                                  {item.category?.replace("_", " ")}
                                </Badge>
                              </div>
                              <p className="text-xs font-bold text-foreground leading-snug">
                                {item.labelEn}
                              </p>
                            </div>

                            <div className="shrink-0">
                              {isPass && (
                                <Badge className="bg-emerald-500/15 text-emerald-700 border-emerald-500/30 text-[10px] font-bold">
                                  PASS
                                </Badge>
                              )}
                              {isFail && (
                                <Badge className="bg-rose-500/20 text-rose-700 border-rose-500/40 text-[10px] font-black animate-pulse">
                                  FLAGGED
                                </Badge>
                              )}
                              {isNA && (
                                <Badge variant="secondary" className="text-[10px] font-bold">
                                  N/A
                                </Badge>
                              )}
                            </div>
                          </div>

                          {/* Notes / Corrective Actions */}
                          {item.notes && (
                            <div className="p-2 rounded-lg bg-muted/60 border border-border/50 text-[11px] text-foreground">
                              <span className="font-bold text-muted-foreground mr-1">Action / Remediation:</span>
                              {item.notes}
                            </div>
                          )}

                          {/* Photo Thumbnail if attached */}
                          {item.photoUri && (
                            <div className="flex items-center gap-2 pt-1">
                              <div
                                onClick={() => setLightboxPhoto({ uri: item.photoUri, label: item.labelEn })}
                                className="group relative size-16 rounded-lg overflow-hidden border border-border cursor-pointer shadow-2xs hover:ring-2 hover:ring-primary transition-all shrink-0"
                              >
                                <img
                                  src={item.photoUri}
                                  alt="Inspection checkpoint evidence"
                                  className="size-full object-cover group-hover:scale-105 transition-transform"
                                />
                                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white">
                                  <ZoomIn className="size-4" />
                                </div>
                              </div>
                              <span className="text-[10.5px] text-muted-foreground">
                                Click photo to inspect full resolution evidence
                              </span>
                            </div>
                          )}
                        </div>
                      )
                    })
                  })()}
                </div>
              </div>

              {/* Foreman Digital Sign-Off Display */}
              <div className="p-3 rounded-2xl bg-muted/30 border border-border/60 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground flex items-center gap-1.5">
                    <ShieldCheck className="size-4 text-emerald-600" />
                    Foreman Digital Attestation
                  </span>
                  <span className="text-[10px] text-muted-foreground font-mono">
                    {selectedChecklistSub.timestamp}
                  </span>
                </div>

                {selectedChecklistSub.signatureUri || selectedChecklistSub.data?.signatureUri ? (
                  <div className="p-2 rounded-xl bg-background border border-border/70 flex items-center justify-center min-h-[64px]">
                    <img
                      src={selectedChecklistSub.signatureUri || selectedChecklistSub.data?.signatureUri}
                      alt="Foreman Digital Signature"
                      className="max-h-16 object-contain"
                    />
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-background border border-border/70 text-center font-serif italic text-base text-foreground">
                    {selectedChecklistSub.foremanName}
                  </div>
                )}
                <p className="text-[10.5px] text-muted-foreground text-center">
                  Signed by <strong className="text-foreground">{selectedChecklistSub.foremanName}</strong> • Legally binding Cal/OSHA field attestation
                </p>
              </div>

              {/* Boss Executive Review & Revision Actions */}
              <div className="p-3 rounded-2xl border border-primary/25 bg-primary/[0.04] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-foreground">
                    Boss / Office Review Decision
                  </span>
                  <Badge variant="outline" className="text-[9.5px] font-bold">
                    {selectedChecklistSub.approvalStatus === "approved"
                      ? "Approved"
                      : selectedChecklistSub.approvalStatus === "revision_requested"
                        ? "Revision Requested"
                        : "Pending Review"}
                  </Badge>
                </div>
                <Input
                  value={bossAuditNote}
                  onChange={(e) => setBossAuditNote(e.target.value)}
                  placeholder="Optional approval or revision note for Foreman..."
                  className="h-9 text-xs rounded-xl bg-background"
                />
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="xs"
                    disabled={isUpdatingAuditApproval}
                    onClick={() => void handleBossChecklistReview(selectedChecklistSub, "approved")}
                    className="flex-1 h-8.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer gap-1"
                  >
                    <CheckCircle2 className="size-3.5" />
                    <span>Approve &amp; Certify</span>
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    disabled={isUpdatingAuditApproval}
                    onClick={() => void handleBossChecklistReview(selectedChecklistSub, "revision_requested")}
                    className="flex-1 h-8.5 rounded-xl text-xs font-bold border-amber-500/40 text-amber-700 hover:bg-amber-500/10 cursor-pointer gap-1"
                  >
                    <RotateCcw className="size-3.5" />
                    <span>Request Revision</span>
                  </Button>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedChecklistSub(null)
                  setChecklistItemsFilter("all")
                }}
                className="text-xs font-bold h-9 px-4 rounded-xl cursor-pointer"
              >
                Close
              </Button>

              <Button
                size="sm"
                onClick={() => {
                  const job = jobsites.find((j) => j.id === selectedChecklistSub.jobSiteId)
                  downloadComplianceReportPDF(
                    selectedChecklistSub,
                    job,
                    selectedChecklistSub.signatureUri || selectedChecklistSub.data?.signatureUri
                  )
                }}
                className="text-xs font-bold h-9 px-4 gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl shadow-xs cursor-pointer active:scale-95 transition-all"
              >
                <Download className="size-3.5" />
                <span>Download Signed PDF</span>
              </Button>
            </div>
          </div>
        )}
      </Sheet>

      {/* V4 SITE SETUP & TRADE OVERSIGHT SHEET (BOSS CONSOLE) */}
      <Sheet open={isBossSetupSheetOpen} onOpenChange={setIsBossSetupSheetOpen} side="bottom">
        <div className="space-y-4 pb-6 max-h-[85vh] overflow-y-auto pr-1">
          <SheetHeader className="space-y-1 pb-2 border-b border-border/60">
            <SheetTitle className="text-base font-black text-foreground flex items-center gap-2">
              <HardHat className="size-4 text-indigo-600" />
              <span>Site Trade Activity &amp; Setup Oversight</span>
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground">
              {activeJob.name} • Two-way sync with Foreman devices. Toggle Active Today trades, operations, or flag completed items for field revisit.
            </SheetDescription>
          </SheetHeader>

          {/* 1. Active Trades & Operations Toggles */}
          <div className="rounded-2xl border border-indigo-500/25 bg-indigo-500/[0.04] p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-foreground">
                Assigned Trades (Tap to Toggle Active Today)
              </span>
              <span className="text-[10.5px] font-bold text-indigo-700">
                {bossV4Oversight.activeTradesCount}/{bossV4Oversight.totalAssignedTrades} Active
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {bossV4Oversight.tradesList.map((ta) => (
                <button
                  key={ta.trade}
                  type="button"
                  onClick={() => void handleBossToggleTradeToday(ta.trade, ta.isActiveToday)}
                  className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                    ta.isActiveToday
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                      : "bg-card text-muted-foreground border-border hover:text-foreground"
                  }`}
                >
                  {ta.trade} {ta.isActiveToday ? "• Active" : "• Standby"}
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-indigo-500/20 space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                Active Operations &amp; Event Triggers
              </span>
              <div className="flex flex-wrap gap-1.5">
                {V4_OPERATION_TRIGGER_OPTIONS.map((op) => {
                  const active = bossV4Oversight.activeOpsSet.has(op.key)
                  return (
                    <button
                      key={op.key}
                      type="button"
                      onClick={() => void handleBossToggleOperation(op.key)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-semibold border transition-all cursor-pointer ${
                        active
                          ? "bg-amber-500 text-white border-amber-500 shadow-2xs"
                          : "bg-background text-muted-foreground border-border/80 hover:text-foreground"
                      }`}
                    >
                      {op.labelEn}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* 2. Flag for Revisit Controls */}
          <div className="rounded-2xl border border-violet-500/30 bg-violet-500/[0.04] p-3.5 space-y-2">
            <span className="text-xs font-black text-foreground flex items-center gap-1.5">
              <RotateCcw className="size-3.5 text-violet-600" />
              <span>Revisit Reason &amp; Office Note (For Reopened Setup Items)</span>
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={bossReopenReason}
                onChange={(e) => setBossReopenReason(e.target.value as SetupReopenReason)}
                className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs font-medium text-foreground"
              >
                {SETUP_REOPEN_REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.labelEn}
                  </option>
                ))}
              </select>
              <Input
                value={bossReopenNotes}
                onChange={(e) => setBossReopenNotes(e.target.value)}
                placeholder="Reason / note shown to Foreman..."
                className="h-9 text-xs rounded-xl bg-background"
              />
            </div>
          </div>

          {/* 3. Per-Trade Setup Items & Audit History */}
          {(() => {
            const tradeNames = bossV4Oversight.tradesList.map((t) => normalizeTradeToV4(t.trade))
            const selectedTab =
              bossSetupTradeTab && tradeNames.includes(bossSetupTradeTab)
                ? bossSetupTradeTab
                : tradeNames[0] || "General Contractor"

            const tradeItems = bossV4Oversight.setupTemplates.filter(
              (tpl) => normalizeTradeToV4(tpl.tradeSpecific || "General Contractor") === selectedTab
            )

            return (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {tradeNames.map((tr) => {
                    const trItems = bossV4Oversight.setupTemplates.filter(
                      (tpl) => normalizeTradeToV4(tpl.tradeSpecific || "General Contractor") === tr
                    )
                    const trDone = trItems.filter(
                      (tpl) => bossV4Oversight.stateMap.get(tpl.id)?.status === "completed"
                    ).length
                    const isCurrent = tr === selectedTab
                    return (
                      <button
                        key={tr}
                        type="button"
                        onClick={() => setBossSetupTradeTab(tr)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 border cursor-pointer ${
                          isCurrent
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-card text-foreground border-border"
                        }`}
                      >
                        {tr} ({trDone}/{trItems.length})
                      </button>
                    )
                  })}
                </div>

                {tradeItems.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
                    No One-Time Setup or Renewal items assigned for {selectedTab}.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {tradeItems.map((tpl) => {
                      const st = bossV4Oversight.stateMap.get(tpl.id) || null
                      const status = st ? st.status : "pending"
                      const isDone = status === "completed"
                      return (
                        <div
                          key={tpl.id}
                          className="rounded-2xl border border-border/80 bg-card p-3 space-y-2 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {tpl.sectionTitle && (
                                  <Badge variant="outline" className="text-[9px] font-bold">
                                    {tpl.sectionTitle}
                                  </Badge>
                                )}
                                {tpl.renewalIntervalDays && (
                                  <Badge variant="outline" className="text-[9px] font-mono border-sky-500/30 text-sky-700 bg-sky-500/10 gap-1">
                                    <CalendarClock className="size-2.5" />
                                    Every {tpl.renewalIntervalDays}d
                                  </Badge>
                                )}
                              </div>
                              <p className="font-bold text-foreground leading-snug">{tpl.labelEn}</p>
                            </div>
                            <Badge
                              variant="outline"
                              className={`text-[9.5px] font-bold shrink-0 ${
                                isDone
                                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700"
                                  : status === "renewal_due"
                                    ? "border-rose-500/40 bg-rose-500/15 text-rose-700"
                                    : status === "reopened"
                                      ? "border-violet-500/40 bg-violet-500/15 text-violet-700"
                                      : "border-amber-500/40 bg-amber-500/15 text-amber-700"
                              }`}
                            >
                              {isDone
                                ? "Verified"
                                : status === "renewal_due"
                                  ? "Renewal Due"
                                  : status === "reopened"
                                    ? "Revisited"
                                    : "Pending"}
                            </Badge>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-muted-foreground pt-1 border-t border-border/50">
                            <div className="flex items-center gap-2">
                              {st?.completedBy && (
                                <span>
                                  Verified by <strong>{st.completedBy}</strong>
                                  {st.completedAt ? ` (${new Date(st.completedAt).toLocaleDateString()})` : ""}
                                </span>
                              )}
                              {st?.nextDueAt && (
                                <span className="font-mono text-foreground">
                                  • Next Due: {new Date(st.nextDueAt).toLocaleDateString()}
                                </span>
                              )}
                              {st?.history && st.history.length > 0 && (
                                <span className="inline-flex items-center gap-0.5 text-primary font-semibold">
                                  <History className="size-3" />
                                  {st.history.length} events
                                </span>
                              )}
                            </div>

                            {isDone && (
                              <Button
                                type="button"
                                size="xs"
                                variant="outline"
                                disabled={reopeningBossItemId === tpl.id}
                                onClick={() => void handleBossFlagRevisit(tpl)}
                                className="h-7 text-[10.5px] font-bold border-violet-500/40 text-violet-700 hover:bg-violet-500/10 gap-1 cursor-pointer"
                              >
                                <RotateCcw className="size-3" />
                                <span>
                                  {reopeningBossItemId === tpl.id ? "Reopening..." : "Flag for Revisit"}
                                </span>
                              </Button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })()}

          <div className="pt-2 border-t border-border/60 flex justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsBossSetupSheetOpen(false)}
              className="text-xs font-bold rounded-xl cursor-pointer"
            >
              Close
            </Button>
          </div>
        </div>
      </Sheet>

      {/* 🚨 BOSS DEDICATED CLAIM ALERT REVIEW & TRIAGE SHEET */}
      <Sheet open={Boolean(selectedClaimSub)} onOpenChange={(open) => !open && setSelectedClaimSub(null)}>
        {selectedClaimSub && (
          <div className="p-4 space-y-4 max-h-[85vh] overflow-y-auto">
            <SheetHeader className="space-y-1 pb-3 border-b border-border/60">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-[9px] font-bold bg-rose-500/15 text-rose-700 px-2 py-0.5 rounded-full border border-rose-500/30">
                  CAL/OSHA FIRST NOTICE OF LOSS
                </span>
                <span className="font-mono text-[10px] text-muted-foreground font-semibold">
                  {selectedClaimSub.id}
                </span>
              </div>
              <SheetTitle className="text-base font-black text-foreground tracking-tight">
                {selectedClaimSub.title}
              </SheetTitle>
              <SheetDescription className="text-xs text-muted-foreground">
                Emergency claim dispatch forwarded to Carrier, Broker &amp; Company Executive.
              </SheetDescription>
            </SheetHeader>

            <div className="space-y-3 text-xs">
              {/* Jobsite & Foreman Block */}
              <div className="p-3 rounded-2xl bg-muted/30 border border-border/60 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-foreground flex items-center gap-1.5">
                    <Building2 className="size-4 text-primary" />
                    <span>Project Location</span>
                  </div>
                  <span className="text-[10px] text-muted-foreground font-mono font-semibold">
                    {selectedClaimSub.timestamp}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-border/50 text-[11px]">
                  <div>
                    <span className="text-muted-foreground block text-[10px]">Jobsite:</span>
                    <span className="font-bold text-foreground">{selectedClaimSub.jobSiteName}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px]">Reporting Lead:</span>
                    <span className="font-bold text-foreground">{selectedClaimSub.foremanName}</span>
                  </div>
                </div>
              </div>

              {/* Medical & Affected Entity Block */}
              <div className="p-3.5 rounded-2xl bg-card border border-rose-500/30 shadow-xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                    <ShieldAlert className="size-4 text-rose-600" />
                    Incident Scope &amp; Medical Triage
                  </span>
                  <Badge variant="outline" className="text-[9.5px] font-bold text-emerald-700 bg-emerald-500/10 border-emerald-500/30">
                    {selectedClaimSub.data?.lostTime || "First-Aid Treated / No Lost Time"}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-border/50">
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold">Affected Individual:</span>
                    <span className="font-bold text-foreground text-xs">
                      {selectedClaimSub.data?.injuredWorker ||
                        selectedClaimSub.data?.companyDriver ||
                        selectedClaimSub.data?.affectedParty?.name ||
                        "Field Team Member"}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold">Body Part / Property:</span>
                    <span className="font-semibold text-foreground">
                      {selectedClaimSub.data?.bodyPart ||
                        selectedClaimSub.data?.companyVehicle ||
                        selectedClaimSub.data?.damagedProperty ||
                        "Injury evaluation"}
                    </span>
                  </div>
                </div>

                {/* Direct Call Clinic Block */}
                {selectedClaimSub.data?.clinic && (
                  <div className="p-2.5 rounded-xl bg-muted/40 border border-border/60 flex items-center justify-between gap-2 mt-1">
                    <div>
                      <span className="text-[10px] text-muted-foreground block">Designated Medical Clinic:</span>
                      <span className="font-bold text-foreground text-xs">{selectedClaimSub.data.clinic}</span>
                    </div>
                    {selectedClaimSub.data.clinicPhone && (
                      <a
                        href={`tel:${selectedClaimSub.data.clinicPhone}`}
                        className="h-7 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1 shrink-0 shadow-2xs"
                      >
                        <Phone className="size-3" />
                        <span>Call Clinic</span>
                      </a>
                    )}
                  </div>
                )}
              </div>

              {/* Factual Narrative Statement */}
              <div className="p-3 rounded-2xl bg-card border border-border/70 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                  Foreman's On-Site Factual Statement:
                </span>
                <p className="text-xs text-foreground/90 leading-relaxed bg-muted/30 p-2.5 rounded-xl border border-border/50 italic">
                  "{selectedClaimSub.data?.description || selectedClaimSub.data?.immediateAction || "Standard first report incident logged under OSHA protocols."}"
                </p>
              </div>

              {/* Statutory Legal Affirmations Verified */}
              <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-1.5 text-[11px]">
                <span className="font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5 text-xs">
                  <CheckCircle2 className="size-3.5 text-amber-600" /> Statutory Safety Affirmations Verified
                </span>
                <div className="space-y-1 text-muted-foreground">
                  <p className="flex items-center gap-1.5 text-foreground">
                    <span className="text-emerald-600">✓</span> EMS / Site First-Aid offered to injured personnel
                  </p>
                  <p className="flex items-center gap-1.5 text-foreground">
                    <span className="text-emerald-600">✓</span> General Contractor supervision notified on-site
                  </p>
                  <p className="flex items-center gap-1.5 text-foreground">
                    <span className="text-emerald-600">✓</span> Broker Notice of Claim Disclaimer accepted
                  </p>
                </div>
              </div>

              {/* Evidence Photos */}
              {((Array.isArray(selectedClaimSub.data?.photos) && selectedClaimSub.data.photos.length > 0) ||
                (Array.isArray(selectedClaimSub.data?.photosList) && selectedClaimSub.data.photosList.length > 0)) && (
                <div className="p-3 rounded-2xl bg-card border border-border/60 space-y-2">
                  <span className="font-bold text-foreground text-xs flex items-center gap-1.5">
                    <Camera className="size-3.5 text-primary" />
                    Attached Incident Photos (
                    {selectedClaimSub.data?.photos?.length || selectedClaimSub.data?.photosList?.length || 0})
                  </span>
                  {Array.isArray(selectedClaimSub.data?.photos) && selectedClaimSub.data.photos.length > 0 ? (
                    <div className="grid grid-cols-2 gap-2">
                      {selectedClaimSub.data.photos.map((photoUri: string, idx: number) => {
                        const label = selectedClaimSub.data?.photosList?.[idx] || `Evidence Photo #${idx + 1}`
                        return (
                          <a
                            key={idx}
                            href={photoUri}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-xl bg-muted/40 border border-border/50 overflow-hidden block group"
                          >
                            <img
                              src={photoUri}
                              alt={label}
                              className="w-full h-24 object-cover group-hover:scale-105 transition-transform"
                            />
                            <p className="p-1.5 text-[10px] text-muted-foreground truncate">{label}</p>
                          </a>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {selectedClaimSub.data.photosList.map((photo: string, idx: number) => (
                        <div
                          key={idx}
                          className="p-2 rounded-xl bg-muted/40 border border-border/50 text-[10.5px] text-muted-foreground flex items-center gap-1.5 truncate"
                        >
                          <FileCheck className="size-3 text-primary shrink-0" />
                          <span className="truncate">{photo}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Boss Action Footer */}
            <div className="flex items-center justify-between gap-2 pt-3 border-t border-border/60">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedClaimSub(null)}
                className="text-xs font-bold h-9 px-4 rounded-xl cursor-pointer"
              >
                Close
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => {
                    showToast(
                      "Claim Verified by Executive",
                      "Management review logged. Cal/OSHA notification packet active.",
                      "success"
                    )
                    setSelectedClaimSub(null)
                  }}
                  className="text-xs font-bold h-9 px-4 gap-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-xs cursor-pointer active:scale-95 transition-all"
                >
                  <ShieldCheck className="size-3.5" />
                  <span>Acknowledge as Boss</span>
                </Button>
              </div>
            </div>
          </div>
        )}
      </Sheet>

      {/* 🖼️ LIGHTBOX MODAL FOR FULL-RES EVIDENCE PHOTOS */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="relative max-w-2xl w-full bg-card rounded-2xl overflow-hidden shadow-2xl border border-border"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-3 border-b border-border bg-muted/40">
              <p className="text-xs font-bold text-foreground truncate pr-2">
                {lightboxPhoto.label}
              </p>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="p-1 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="p-2 bg-black flex items-center justify-center max-h-[75vh]">
              <img
                src={lightboxPhoto.uri}
                alt={lightboxPhoto.label}
                className="max-h-[70vh] w-auto object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
