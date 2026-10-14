import React, { createContext, useContext, useState, useEffect } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import type {
  JobSite,
  Worker,
  SubmissionRecord,
  SyncStatus,
  UserRole,
  Language,
  EmailDispatchLog,
  EquipmentFleetItem,
  CertificationRecord,
} from "@/types"
import {
  MOCK_JOBSITES,
  MOCK_CREW,
  MOCK_EQUIPMENT_FLEET,
} from "@/data/mockData"
import { TRANSLATIONS } from "@/locales/translations"
import { ToastNotification, type ToastMessage } from "@/components/common/ToastNotification"
import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import { authService, submissionsService, crewService } from "@/services"

interface AppContextType {
  role: UserRole
  setRole: (role: UserRole) => void
  language: Language
  setLanguage: (lang: Language) => void
  t: typeof TRANSLATIONS.en

  // Company and User Context
  companyName: string
  foremanName: string
  foremanEmail: string
  bossEmail: string
  brokerEmail: string

  // Jobsites
  jobsites: JobSite[]
  activeJob: JobSite
  setActiveJobId: (id: string) => void
  isJobSheetOpen: boolean
  setIsJobSheetOpen: (open: boolean) => void

  // Crew Management
  crew: Worker[]
  activeCrewIds: string[]
  toggleWorkerActive: (workerId: string) => void
  repeatLastCrew: () => void
  addWorkerToCrew: (name: string, role: string, phone: string) => void

  // Offline & Submissions
  isOnline: boolean
  toggleOnlineStatus: () => void
  submissions: SubmissionRecord[]
  addSubmission: (
    record: Omit<
      SubmissionRecord,
      "id" | "timestamp" | "companyName" | "foremanName" | "foremanEmail" | "jobSiteId" | "jobSiteName" | "syncStatus"
    >,
    isDraft?: boolean
  ) => Promise<SubmissionRecord>
  syncSingleItem: (id: string) => void
  syncAllPending: () => void
  pendingCount: number

  // Equipment & Certs
  equipmentFleet: EquipmentFleetItem[]
  addEquipmentFleetItem: (item: Omit<EquipmentFleetItem, "id" | "dateAdded" | "insuranceStatus">) => void
  certifications: CertificationRecord[]
  addCertificationRecord: (cert: Omit<CertificationRecord, "id">) => void

  // Navigation & Router Helpers
  activeTab: string
  setActiveTab: (tab: string) => void
  openModule: (mod: string) => void
  closeModule: () => void

  // Toast Notifications
  showToast: (title: string, message?: string, type?: "success" | "info" | "warning" | "error") => void

  // Settings & Profile Drawer
  isSettingsOpen: boolean
  setIsSettingsOpen: (open: boolean) => void
  isDarkMode: boolean
  toggleDarkMode: (enable?: boolean) => void

  // Voice Input Helper
  isVoiceModalOpen: boolean
  voiceContextField: string
  openVoiceModal: (fieldName: string, onSpeechResult: (text: string) => void) => void
  closeVoiceModal: () => void
  onSpeechResultCallback: ((text: string) => void) | null

  // Email & Alert Preview modal
  isEmailModalOpen: boolean
  latestDispatchedEmail: EmailDispatchLog | null
  emailLogs: EmailDispatchLog[]
  closeEmailModal: () => void
  showEmailDispatch: (email: EmailDispatchLog) => void

  // Authentication & Session
  isAuthenticated: boolean
  isAuthModalOpen: boolean
  openAuthModal: () => void
  closeAuthModal: () => void
  login: (email: string, userRole?: UserRole, name?: string, company?: string, password?: string) => Promise<void> | void
  signup: (data: { name: string; email: string; phone: string; company: string; role: UserRole; pin?: string; password?: string }) => Promise<void> | void
  logout: () => void

  // Splash & Onboarding State
  isSplashShowing: boolean
  finishSplash: () => void
  isOnboardingOpen: boolean
  setIsOnboardingOpen: (val: boolean) => void
  completeOnboarding: () => void
  restartOnboarding: (resetAuth?: boolean) => void
}

const AppContext = createContext<AppContextType | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()

  const [role, setRoleState] = useState<UserRole>("foreman")
  const [language, setLanguage] = useState<Language>("en")
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false)
  const [companyName, setCompanyName] = useState("Titan Concrete & Masonry Contractors LLC")
  const [foremanName, setForemanName] = useState("Carlos Vance")
  const [foremanEmail, setForemanEmail] = useState("cvance@titanconcrete-ca.com")
  const [bossEmail] = useState("mvance.boss@titanconcrete-ca.com")
  const [brokerEmail] = useState("service@reliableriskmgmt.com")

  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem("rrm_authenticated") === "true"
  })
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false)

  const [jobsites] = useState<JobSite[]>(MOCK_JOBSITES)
  const [activeJobId, setActiveJobId] = useState<string>("job-101")
  const [isJobSheetOpen, setIsJobSheetOpen] = useState<boolean>(false)

  const [crew, setCrew] = useState<Worker[]>(MOCK_CREW)
  const [activeCrewIds, setActiveCrewIds] = useState<string[]>([
    "w-01",
    "w-02",
    "w-03",
    "w-04",
    "w-05",
    "w-06",
  ])

  // Dark Mode State
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    return localStorage.getItem("rrm_dark_mode") === "true" || document.documentElement.classList.contains("dark")
  })

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark")
      localStorage.setItem("rrm_dark_mode", "true")
    } else {
      document.documentElement.classList.remove("dark")
      localStorage.setItem("rrm_dark_mode", "false")
    }
  }, [isDarkMode])

  // Supabase Auth Session & Cloud Submissions Sync
  useEffect(() => {
    if (!isSupabaseConfigured) return

    // 1. Check existing active session
    const initSession = async () => {
      try {
        const session = await authService.getCurrentSession()
        if (session?.user) {
          const profile = await authService.getUserProfile(session.user.id)
          if (profile?.role === "super_admin") {
            console.warn("[AppContext] Super Admin cannot access mobile app. Logging out.")
            await authService.signOut()
            setIsAuthenticated(false)
            localStorage.setItem("rrm_authenticated", "false")
            return
          }
          setIsAuthenticated(true)
          localStorage.setItem("rrm_authenticated", "true")
          if (profile) {
            setRoleState(profile.role)
            setForemanName(profile.fullName || session.user.email?.split("@")[0] || "Foreman")
            setForemanEmail(profile.email || session.user.email || "")
            if (profile.companyName) setCompanyName(profile.companyName)
          }
        }
      } catch (e) {
        console.warn("[AppContext] Session init error:", e)
      }
    }
    initSession()

    // 2. Auth state change listener
    const { data: authListener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        const profile = await authService.getUserProfile(session.user.id)
        if (profile?.role === "super_admin") {
          console.warn("[AppContext] Super Admin cannot access mobile app. Logging out.")
          await authService.signOut()
          setIsAuthenticated(false)
          localStorage.setItem("rrm_authenticated", "false")
          return
        }
        setIsAuthenticated(true)
        localStorage.setItem("rrm_authenticated", "true")
        if (profile) {
          setRoleState(profile.role)
          setForemanName(profile.fullName || session.user.email?.split("@")[0] || "Foreman")
          setForemanEmail(profile.email || session.user.email || "")
          if (profile.companyName) setCompanyName(profile.companyName)
        }
      }
    })

    // 3. Load cloud submissions & real crew from Supabase
    const loadCloudData = async () => {
      try {
        const cloudRecords = await submissionsService.fetchAll()
        if (cloudRecords && cloudRecords.length > 0) {
          setSubmissions((prev) => {
            const cloudIds = new Set(cloudRecords.map((c) => c.id))
            const localOnly = prev.filter((p) => !cloudIds.has(p.id))
            return [...localOnly, ...cloudRecords]
          })
        }
      } catch (err) {
        console.warn("[AppContext] Could not fetch cloud submissions:", err)
      }

      // Load real crew/workers from Supabase
      try {
        const cloudCrew = await crewService.fetchAll()
        if (cloudCrew && cloudCrew.length > 0) {
          setCrew(cloudCrew)
          setActiveCrewIds(cloudCrew.filter((w) => w.active).map((w) => w.id))
        }
      } catch (err) {
        console.warn("[AppContext] Could not fetch real crew:", err)
      }
    }
    loadCloudData()

    return () => {
      authListener?.subscription.unsubscribe()
    }
  }, [])

  const toggleDarkMode = (enable?: boolean) => {
    setIsDarkMode((prev) => (typeof enable === "boolean" ? enable : !prev))
  }

  const [isOnline, setIsOnline] = useState<boolean>(true)
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([
    {
      id: "sub-901",
      moduleType: "toolbox_talk",
      title: "Toolbox Talk: Safe Concrete Pump Line Handling",
      companyName: "Titan Concrete & Masonry Contractors LLC",
      foremanName: "Carlos Vance",
      foremanEmail: "cvance@titanconcrete-ca.com",
      jobSiteId: "job-101",
      jobSiteName: "Apex Tower Phase 2 - Downtown High-Rise",
      timestamp: "Yesterday at 6:45 AM",
      syncStatus: "synced",
      data: {
        topicTitle: "Safe Concrete Pump Line Handling & Blowout Hazards",
        attendees: ["Carlos Mendez", "Jose Luis Ramirez", "Mateo Gutierrez", "Alejandro Silva", "Diego Santos"],
      },
      recipients: ["mvance.boss@titanconcrete-ca.com", "safety@titanconcrete-ca.com"],
      pdfGenerated: true,
    },
    {
      id: "sub-902",
      moduleType: "daily_checklist",
      title: "Daily Safety Checklist - Level 3 Pour Area",
      companyName: "Titan Concrete & Masonry Contractors LLC",
      foremanName: "Carlos Vance",
      foremanEmail: "cvance@titanconcrete-ca.com",
      jobSiteId: "job-101",
      jobSiteName: "Apex Tower Phase 2 - Downtown High-Rise",
      timestamp: "Yesterday at 7:15 AM",
      syncStatus: "synced",
      data: {
        passedCount: 19,
        failedCount: 1,
        resolvedNotes: "Nails removed from stripping zone.",
      },
      recipients: ["mvance.boss@titanconcrete-ca.com"],
      pdfGenerated: true,
    },
  ])

  const [equipmentFleet, setEquipmentFleet] = useState<EquipmentFleetItem[]>(MOCK_EQUIPMENT_FLEET)
  const [certifications, setCertifications] = useState<CertificationRecord[]>([
    {
      id: "cert-01",
      workerId: "w-01",
      workerName: "Carlos Mendez",
      certType: "Rough Terrain Forklift (Telehandler)",
      certNumber: "FL-99214-CA",
      issueDate: "2023-10-20",
      expirationDate: "2026-10-20",
      issuer: "Safety Training Associates",
      status: "expiring_soon",
    },
    {
      id: "cert-02",
      workerId: "w-03",
      workerName: "Mateo Gutierrez",
      certType: "Competent Person: Fall Protection",
      certNumber: "CP-FP-4410",
      issueDate: "2024-06-01",
      expirationDate: "2026-06-01",
      issuer: "National Safety Council",
      status: "expiring_soon",
    },
    {
      id: "cert-03",
      workerId: "w-08",
      workerName: "Javier Ortiz",
      certType: "First Aid / CPR / AED",
      certNumber: "CPR-RED-8821",
      issueDate: "2023-09-15",
      expirationDate: "2025-09-15",
      issuer: "American Red Cross",
      status: "expired",
    },
    {
      id: "cert-04",
      workerId: "w-02",
      workerName: "Jose Luis Ramirez",
      certType: "Concrete Pump Safety Certified (ACPA)",
      certNumber: "ACPA-901844",
      issueDate: "2024-01-18",
      expirationDate: "2027-01-18",
      issuer: "American Concrete Pumping Association",
      status: "valid",
    },
  ])

  // Toast Notifications State
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const showToast = (
    title: string,
    message?: string,
    type: "success" | "info" | "warning" | "error" = "success"
  ) => {
    const id = "toast-" + Date.now() + "-" + Math.random().toString(36).substr(2, 4)
    setToasts((prev) => [...prev, { id, title, message, type }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3500)
  }

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  // Voice Modal State
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false)
  const [voiceContextField, setVoiceContextField] = useState("")
  const [onSpeechResultCallback, setOnSpeechResultCallback] = useState<((text: string) => void) | null>(null)

  // Email Preview Modal State
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false)
  const [latestDispatchedEmail, setLatestDispatchedEmail] = useState<EmailDispatchLog | null>(null)
  const [emailLogs, setEmailLogs] = useState<EmailDispatchLog[]>([])

  // Splash & Onboarding State
  const [isSplashShowing, setIsSplashShowing] = useState<boolean>(() => {
    return !sessionStorage.getItem("rrm_splash_shown")
  })
  const [isOnboardingOpen, setIsOnboardingOpen] = useState<boolean>(() => {
    try {
      const params = new URLSearchParams(window.location.search)
      if (params.get("tour") === "true" || params.get("onboarding") === "true") return true
    } catch {
      // ignore
    }
    return !localStorage.getItem("rrm_onboarding_completed")
  })

  const finishSplash = () => {
    sessionStorage.setItem("rrm_splash_shown", "true")
    setIsSplashShowing(false)
  }

  const completeOnboarding = () => {
    localStorage.setItem("rrm_onboarding_completed", "true")
    setIsOnboardingOpen(false)
    if (!isAuthenticated) {
      navigate("/login", { replace: true })
    }
  }

  const restartOnboarding = (resetAuth = false) => {
    localStorage.removeItem("rrm_onboarding_completed")
    if (resetAuth) {
      setIsAuthenticated(false)
      localStorage.setItem("rrm_authenticated", "false")
    }
    setIsOnboardingOpen(true)
  }

  // Authentication Handlers
  const openAuthModal = () => {
    navigate("/login")
  }

  const closeAuthModal = () => {
    navigate(-1)
  }

  const login = async (
    email: string,
    userRole: UserRole = "foreman",
    name = "Carlos Vance",
    company = "Titan Concrete & Masonry Contractors LLC",
    password?: string
  ) => {
    if (password && isSupabaseConfigured && !password.includes("••••")) {
      const { data, error } = await authService.signIn(email, password)
      if (error) {
        showToast("Login Failed", error.message, "error")
        throw error
      }
      if (data?.user) {
        const profile = await authService.getUserProfile(data.user.id)
        const finalRole = profile?.role || userRole

        // Restrict Super-Admin from Mobile App
        if (finalRole === "super_admin") {
          await authService.signOut()
          setIsAuthenticated(false)
          localStorage.setItem("rrm_authenticated", "false")
          showToast(
            "Access Restricted",
            "Super-Admin accounts must access the Web Admin Dashboard. This mobile app is for Foremen and Bosses only.",
            "error"
          )
          throw new Error("Super-Admin accounts cannot log into the mobile app.")
        }

        const finalName = profile?.fullName || name
        const finalCompany = profile?.companyName || company
        setRoleState(finalRole)
        setForemanName(finalName)
        setForemanEmail(email)
        setCompanyName(finalCompany)
        setIsAuthenticated(true)
        localStorage.setItem("rrm_authenticated", "true")
        showToast("Signed In", `Welcome back, ${finalName}!`, "success")
        if (finalRole === "boss") navigate("/boss-portal")
        else navigate("/")
        return
      }
    }

    if (userRole === "super_admin") {
      showToast(
        "Access Restricted",
        "Super-Admin accounts must use the Web Admin Dashboard.",
        "error"
      )
      return
    }

    setIsAuthenticated(true)
    localStorage.setItem("rrm_authenticated", "true")
    setRoleState(userRole)
    setForemanName(name)
    setForemanEmail(email)
    setCompanyName(company)
    showToast(
      language === "es" ? "Sesión Iniciada" : "Signed In Successfully",
      `${language === "es" ? "Bienvenido de nuevo" : "Welcome back"}, ${name}!`,
      "success"
    )
    if (userRole === "boss") {
      navigate("/boss-portal")
    } else {
      navigate("/")
    }
  }

  const signup = async (data: {
    name: string
    email: string
    phone: string
    company: string
    role: UserRole
    pin?: string
    password?: string
  }) => {
    if (data.role === "super_admin") {
      showToast(
        "Registration Restricted",
        "Super-Admin accounts cannot be registered from the mobile app.",
        "error"
      )
      throw new Error("Super-Admin cannot register in mobile app.")
    }

    if (data.password && isSupabaseConfigured) {
      const { data: suData, error } = await authService.signUp({
        email: data.email,
        password: data.password,
        fullName: data.name,
        companyName: data.company,
        role: data.role,
        phone: data.phone,
      })
      if (error) {
        if (error.message.toLowerCase().includes("rate limit")) {
          showToast(
            "Email Rate Limit Exceeded",
            "Disable 'Confirm email' in Supabase Dashboard (Authentication > Providers > Email) to allow instant account creation.",
            "error"
          )
        } else {
          showToast("Sign Up Failed", error.message, "error")
        }
        throw error
      }
      if (suData?.user) {
        setIsAuthenticated(true)
        localStorage.setItem("rrm_authenticated", "true")
        setRoleState(data.role)
        setForemanName(data.name)
        setForemanEmail(data.email)
        setCompanyName(data.company)
        showToast(
          language === "es" ? "Cuenta Creada" : "Account Created",
          `Welcome to the safety portal, ${data.name}!`,
          "success"
        )
        if (data.role === "boss") navigate("/boss-portal")
        else navigate("/")
        return
      }
    }

    setIsAuthenticated(true)
    localStorage.setItem("rrm_authenticated", "true")
    setRoleState(data.role)
    setForemanName(data.name)
    setForemanEmail(data.email)
    setCompanyName(data.company)
    showToast(
      language === "es" ? "Cuenta Creada" : "Account Created",
      `${language === "es" ? "Bienvenido al equipo" : "Welcome to the safety portal"}, ${data.name}!`,
      "success"
    )
    if (data.role === "boss") {
      navigate("/boss-portal")
    } else {
      navigate("/")
    }
  }

  const logout = async () => {
    try {
      await authService.signOut()
    } catch (e) {
      console.warn("Sign out error", e)
    }
    setIsAuthenticated(false)
    localStorage.setItem("rrm_authenticated", "false")
    setIsSettingsOpen(false)
    navigate("/login")
    showToast(
      language === "es" ? "Sesión Cerrada" : "Signed Out",
      language === "es" ? "Has cerrado sesión de forma segura" : "You have been logged out securely",
      "info"
    )
  }

  const activeJob = jobsites.find((j) => j.id === activeJobId) || jobsites[0]
  const t = TRANSLATIONS[language]
  const pendingCount = submissions.filter((s) => s.syncStatus === "pending" || s.syncStatus === "draft").length

  // Determine activeTab from route pathname or query
  const getActiveTab = () => {
    if (location.pathname === "/sync") return "sync"
    if (location.pathname === "/boss-portal" || location.pathname === "/admin-portal") return "admin_portal"
    if (location.pathname.startsWith("/modules/")) return "modules"
    const params = new URLSearchParams(location.search)
    const tab = params.get("tab")
    if (!tab || tab === "today" || tab === "safety") return "safety"
    if (tab === "request") return "requests"
    if (tab === "company") return "operations"
    return tab
  }
  const activeTab = getActiveTab()

  const setRole = (newRole: UserRole) => {
    setRoleState(newRole)
    if (newRole === "boss") {
      navigate("/boss-portal")
    } else if (newRole === "super_admin") {
      navigate("/admin-portal")
    } else {
      navigate("/")
    }
  }

  const setActiveTab = (tab: string) => {
    if (tab === "sync") {
      navigate("/sync")
    } else if (tab === "admin_portal") {
      if (role === "boss") navigate("/boss-portal")
      else navigate("/admin-portal")
    } else {
      navigate(`/?tab=${tab}`)
    }
  }

  const openModule = (modName: string) => {
    const slug = modName.replace(/_/g, "-")
    navigate(`/modules/${slug}`)
  }

  const closeModule = () => {
    if (window.history.length > 1) {
      navigate(-1)
    } else {
      navigate("/")
    }
  }

  const toggleWorkerActive = (workerId: string) => {
    setActiveCrewIds((prev) =>
      prev.includes(workerId) ? prev.filter((id) => id !== workerId) : [...prev, workerId]
    )
  }

  const repeatLastCrew = () => {
    setActiveCrewIds(["w-01", "w-02", "w-03", "w-04", "w-05", "w-06"])
    showToast("Crew Loaded", "Populated 6 active workers from previous shift", "info")
  }

  const addWorkerToCrew = (name: string, workerRole: string, phone: string) => {
    const newWorker: Worker = {
      id: `w-${Date.now()}`,
      name,
      role: workerRole || "Craft Laborer",
      phone: phone || "(555) 000-0000",
      trade: activeJob.trade,
      active: true,
      certifications: [
        {
          name: "OSHA 10 Construction",
          issuedDate: new Date().toISOString().split("T")[0],
          expiresDate: "2031-01-01",
          status: "valid",
        },
      ],
    }
    setCrew((prev) => [...prev, newWorker])
    setActiveCrewIds((prev) => [...prev, newWorker.id])

    // Persist to Supabase workers table
    crewService.insertWorker(newWorker).catch((err) => {
      console.warn("[AppContext] Could not persist worker to database:", err)
    })

    showToast("Worker Added", `${name} added to jobsite crew roster`, "success")
  }

  const toggleOnlineStatus = () => {
    setIsOnline((prev) => {
      const next = !prev
      if (next) {
        showToast("Connected Online", "Cloud sync active. Uploading pending records...", "success")
        setTimeout(() => syncAllPending(), 800)
      } else {
        showToast("Offline Mode Active", "Submissions will be saved securely to local phone memory.", "warning")
      }
      return next
    })
  }

  const addSubmission = async (
    recordData: Omit<
      SubmissionRecord,
      "id" | "timestamp" | "companyName" | "foremanName" | "foremanEmail" | "jobSiteId" | "jobSiteName" | "syncStatus"
    >,
    isDraft = false
  ): Promise<SubmissionRecord> => {
    const newRecord: SubmissionRecord = {
      ...recordData,
      id: `sub-${Date.now()}`,
      companyName,
      foremanName,
      foremanEmail,
      jobSiteId: activeJob.id,
      jobSiteName: activeJob.name,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", month: "short", day: "numeric" }),
      syncStatus: isDraft ? "draft" : isOnline ? "synced" : "pending",
      pdfGenerated: true,
    }

    setSubmissions((prev) => [newRecord, ...prev])

    if (isOnline && !isDraft) {
      // Persist to Supabase in the background
      submissionsService.insertSubmission(newRecord).catch((err) => {
        console.warn("[AppContext] Supabase insertion error:", err)
      })

      const dispatchLog: EmailDispatchLog = {
        id: `email-${Date.now()}`,
        to: newRecord.recipients.length ? newRecord.recipients : [bossEmail],
        cc: [brokerEmail],
        subject: `[SAFETY COMPLIANCE] ${newRecord.title} - ${activeJob.name}`,
        bodySummary: `Foreman ${foremanName} submitted '${newRecord.title}' for project ${activeJob.name} (${activeJob.jobNumber}). Attached signed PDF report and digital field timestamp.`,
        timestamp: "Just now",
        priority: newRecord.moduleType === "claim_alert" ? "critical" : "normal",
        type: newRecord.moduleType,
      }
      setEmailLogs((prev) => [dispatchLog, ...prev])
      setLatestDispatchedEmail(dispatchLog)
      setIsEmailModalOpen(true)
      showToast("Submission Processed", `${newRecord.title} recorded successfully`, "success")
    } else if (isDraft) {
      showToast("Draft Saved", `${newRecord.title} saved to local storage`, "info")
    } else {
      showToast("Queued Offline", `${newRecord.title} queued for cloud upload`, "warning")
    }

    return newRecord
  }

  const syncSingleItem = async (id: string) => {
    const item = submissions.find((s) => s.id === id)
    if (item) {
      const updated = { ...item, syncStatus: "synced" as SyncStatus }
      await submissionsService.insertSubmission(updated)
      setSubmissions((prev) =>
        prev.map((s) => (s.id === id ? updated : s))
      )
      showToast("Record Synced", "Item uploaded to cloud server", "success")
    }
  }

  const syncAllPending = async () => {
    const pendingItems = submissions.filter(
      (s) => s.syncStatus === "pending" || s.syncStatus === "draft"
    )
    for (const item of pendingItems) {
      await submissionsService.insertSubmission({ ...item, syncStatus: "synced" })
    }
    setSubmissions((prev) =>
      prev.map((s) =>
        s.syncStatus === "pending" || s.syncStatus === "draft"
          ? { ...s, syncStatus: "synced" as SyncStatus }
          : s
      )
    )
    showToast("Sync Complete", "All pending records uploaded", "success")
  }

  const addEquipmentFleetItem = (
    item: Omit<EquipmentFleetItem, "id" | "dateAdded" | "insuranceStatus">
  ) => {
    const newItem: EquipmentFleetItem = {
      ...item,
      id: `eq-${Date.now()}`,
      dateAdded: new Date().toISOString().split("T")[0],
      insuranceStatus: "pending_backoffice",
    }
    setEquipmentFleet((prev) => [newItem, ...prev])
  }

  const addCertificationRecord = (cert: Omit<CertificationRecord, "id">) => {
    const newCert: CertificationRecord = {
      ...cert,
      id: `cert-${Date.now()}`,
    }
    setCertifications((prev) => [newCert, ...prev])
  }

  const openVoiceModal = (
    fieldName: string,
    onSpeechResult: (text: string) => void
  ) => {
    setVoiceContextField(fieldName)
    setOnSpeechResultCallback(() => onSpeechResult)
    setIsVoiceModalOpen(true)
  }

  const closeVoiceModal = () => {
    setIsVoiceModalOpen(false)
    setOnSpeechResultCallback(null)
  }

  const showEmailDispatch = (email: EmailDispatchLog) => {
    setLatestDispatchedEmail(email)
    setIsEmailModalOpen(true)
  }

  const closeEmailModal = () => {
    setIsEmailModalOpen(false)
  }

  return (
    <AppContext.Provider
      value={{
        role,
        setRole,
        language,
        setLanguage,
        t,
        companyName,
        foremanName,
        foremanEmail,
        bossEmail,
        brokerEmail,
        jobsites,
        activeJob,
        setActiveJobId,
        isJobSheetOpen,
        setIsJobSheetOpen,
        crew,
        activeCrewIds,
        toggleWorkerActive,
        repeatLastCrew,
        addWorkerToCrew,
        isOnline,
        toggleOnlineStatus,
        submissions,
        addSubmission,
        syncSingleItem,
        syncAllPending,
        pendingCount,
        equipmentFleet,
        addEquipmentFleetItem,
        certifications,
        addCertificationRecord,
        activeTab,
        setActiveTab,
        openModule,
        closeModule,
        isSettingsOpen,
        setIsSettingsOpen,
        isDarkMode,
        toggleDarkMode,
        isVoiceModalOpen,
        voiceContextField,
        openVoiceModal,
        closeVoiceModal,
        onSpeechResultCallback,
        isEmailModalOpen,
        latestDispatchedEmail,
        emailLogs,
        closeEmailModal,
        showEmailDispatch,
        isSplashShowing,
        finishSplash,
        isOnboardingOpen,
        setIsOnboardingOpen,
        completeOnboarding,
        restartOnboarding,
        isAuthenticated,
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
        login,
        signup,
        logout,
        showToast,
      }}
    >
      <ToastNotification toasts={toasts} onDismiss={dismissToast} />
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) {
    throw new Error("useApp must be used within an AppProvider")
  }
  return ctx
}
