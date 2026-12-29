import { BROKER_NAME, BROKER_AGENCY, BROKER_DISPLAY, BROKER_EMAIL } from "@/config/broker"
import React, { useContext, useState, useEffect } from "react"
import { AppContext } from "./appContextInstance"
import { useNavigate, useLocation } from "react-router-dom"
import type { User } from "@supabase/supabase-js"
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
  CertStatus,
} from "@/types"
import {
  MOCK_JOBSITES,
  MOCK_CREW,
  MOCK_EQUIPMENT_FLEET,
} from "@/data/mockData"
import { TRANSLATIONS } from "@/locales/translations"
import { ToastNotification, type ToastMessage } from "@/components/common/ToastNotification"
import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import { authService, submissionsService, crewService, jobsitesService, equipmentService, sendClaimAlertSms } from "@/services"
import { sendBrandedAuditEmail, sendSubcontractorCoiExpiryAlert } from "@/services/brandedEmailService"
import { checklistV4Service } from "@/services/checklistV4Service"
import { getSubCoiExpiryStatus } from "@/lib/subcontractorCoiUtils"
import { store } from "@/store"
import { fetchSiteV4State } from "@/store/checklistSlice"

type AppFontSize = "small" | "medium" | "large"

export interface AppContextType {
  role: UserRole
  setRole: (role: UserRole) => void
  language: Language
  setLanguage: (lang: Language) => void
  t: typeof TRANSLATIONS.en

  // Company and User Context
  companyName: string
  setCompanyName: (name: string) => void
  companyId: string | null
  foremanName: string
  setForemanName: (name: string) => void
  foremanEmail: string
  setForemanEmail: (email: string) => void
  toolboxPreferredDay: string
  setToolboxPreferredDay: (day: string) => Promise<void>
  updateProfile: (data: { foremanName?: string; companyName?: string; foremanEmail?: string }) => void
  bossEmail: string
  brokerName: string
  brokerAgency: string
  brokerDisplay: string
  brokerEmail: string

  // Jobsites
  jobsites: JobSite[]
  activeJob: JobSite
  setActiveJobId: (id: string) => void
  saveJobsite: (site: JobSite) => Promise<boolean>
  isJobSheetOpen: boolean
  setIsJobSheetOpen: (open: boolean) => void

  // Crew Management
  crew: Worker[]
  activeCrewIds: string[]
  setActiveCrewIds: React.Dispatch<React.SetStateAction<string[]>>
  toggleWorkerActive: (workerId: string) => void
  repeatLastCrew: () => void
  addWorkerToCrew: (
    name: string,
    role: string,
    phone?: string,
    cert?: { name: string; expiresDate?: string; credentialNumber?: string },
    documentUrl?: string | null,
    jobSiteId?: string | null,
    isActive?: boolean
  ) => void
  updateWorkerInCrew: (worker: Worker) => Promise<boolean>
  deleteWorkerFromCrew: (workerId: string) => Promise<boolean>
  toggleWorkerActiveStatus: (workerId: string) => Promise<boolean>
  bulkAddWorkersToCrew: (newWorkers: Worker[]) => Promise<{ count: number; error?: string }>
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
  ) => Promise<SubmissionRecord & { emailDispatched?: boolean }>
  syncSingleItem: (id: string) => Promise<void>
  syncAllPending: () => Promise<void>
  retrySubmissionEmail: (id: string) => Promise<boolean>
  updateSubmission: (id: string, updatedFields: Partial<SubmissionRecord>) => Promise<void>
  removeSubmission: (id: string) => void
  pendingCount: number

  // Equipment & Certs
  equipmentFleet: EquipmentFleetItem[]
  addEquipmentFleetItem: (item: Omit<EquipmentFleetItem, "id" | "dateAdded" | "insuranceStatus">) => void
  certifications: CertificationRecord[]
  addCertificationRecord: (cert: Omit<CertificationRecord, "id">) => void
  reviewCertificationRecord: (
    workerId: string,
    certName: string,
    decision: "approve" | "reject",
    rejectionReason?: string
  ) => Promise<boolean>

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
  fontSize: AppFontSize
  setFontSize: (fontSize: AppFontSize) => void

  // Voice Input Helper
  isVoiceModalOpen: boolean
  voiceContextField: string
  openVoiceModal: (
    fieldName: string,
    onSpeechResult: (text: string, audioUri?: string, duration?: number) => void
  ) => void
  closeVoiceModal: () => void
  onSpeechResultCallback: ((text: string, audioUri?: string, duration?: number) => void) | null

  // Email & Alert Preview modal
  isEmailModalOpen: boolean
  latestDispatchedEmail: EmailDispatchLog | null
  emailLogs: EmailDispatchLog[]
  closeEmailModal: () => void
  showEmailDispatch: (email: EmailDispatchLog) => void

  // Authentication & Session
  isAuthenticated: boolean
  isAuthChecking: boolean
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



export function AppProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()

  // Local Storage Session & Identity Persistence
  const savedSession = React.useMemo(() => {
    try {
      const raw = localStorage.getItem("service_safety_session")
      if (raw) return JSON.parse(raw)
    } catch { }
    return null
  }, [])

  const [role, setRoleState] = useState<UserRole>(() => savedSession?.role || "foreman")
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const savedLang = localStorage.getItem("service-safety:lang")
      if (savedLang === "en" || savedLang === "es") return savedLang
    } catch { }
    return "en"
  })
  const setLanguage = (lang: Language) => {
    setLanguageState(lang)
    try {
      localStorage.setItem("service-safety:lang", lang)
    } catch { }
  }
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false)
  const [fontSize, setFontSize] = useState<AppFontSize>(() => {
    try {
      const savedFontSize = localStorage.getItem("service-safety:font-size")
      if (savedFontSize === "small" || savedFontSize === "medium" || savedFontSize === "large") {
        return savedFontSize
      }
    } catch {
      console.warn("[AppContext] Unable to read saved font size preference.")
    }
    return "large"
  })
  const [companyName, setCompanyNameState] = useState<string>(() => savedSession?.companyName || "Titan Concrete & Masonry Contractors LLC")
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [foremanName, setForemanNameState] = useState<string>(() => savedSession?.foremanName || "Carlos Vance")
  const [foremanEmail, setForemanEmailState] = useState<string>(() => savedSession?.foremanEmail || "carlos.foreman@titanconcrete-ca.com")
  const [toolboxPreferredDay, setToolboxPreferredDayState] = useState<string>(() => {
    try {
      const key = `service-safety:toolbox-talk-day:${(savedSession?.foremanEmail || savedSession?.foremanName || "default").trim().toLowerCase()}`
      const savedDay = localStorage.getItem(key)
      if (savedDay) return savedDay
    } catch { }
    return new Date().toLocaleDateString("en-US", { weekday: "long" }) || "Monday"
  })

  const setCompanyName = (name: string) => {
    setCompanyNameState(name)
  }

  const setForemanName = (name: string) => {
    setForemanNameState(name)
  }

  const setForemanEmail = (email: string) => {
    setForemanEmailState(email)
  }

  const updateProfile = async (data: { foremanName?: string; companyName?: string; foremanEmail?: string }) => {
    if (data.foremanName) setForemanName(data.foremanName)
    if (data.companyName) setCompanyName(data.companyName)
    if (data.foremanEmail) setForemanEmail(data.foremanEmail)

    // Persist directly to Supabase profiles table
    try {
      const session = await authService.getCurrentSession()
      if (session?.user) {
        await authService.updateProfile(session.user.id, {
          fullName: data.foremanName,
          companyName: data.companyName,
        })
      }
    } catch (err) {
      console.warn("[AppContext] Profile cloud update:", err)
    }

    showToast("Profile Updated", "Name and company details saved to database", "success")
  }

  const setToolboxPreferredDay = async (day: string) => {
    const userId = liveUser.current
    const savedRemote = userId && await authService.saveToolboxDay(userId, day)
    if (liveUser.current !== userId) return
    if (savedRemote) {
      setToolboxPreferredDayState(day)
      try {
        const key = "service-safety:toolbox-talk-day:" + (foremanEmail || foremanName || "default").trim().toLowerCase()
        localStorage.setItem(key, day)
      } catch { /* The server already confirmed the preference. */ }
      showToast(
        language === "es" ? "Día Guardado" : "Toolbox Day Saved",
        language === "es"
          ? `La charla semanal aparecerá en Tareas de Hoy cada ${day}.`
          : `Toolbox Talk will appear in Today’s Tasks on ${day}.`,
        "success"
      )
    } else {
      showToast(
        language === "es" ? "No se guardó el día" : "Day not saved",
        language === "es" ? "Comprueba tu conexión e inténtalo de nuevo." : "Your previous day is unchanged. Check your connection and try again.",
        "error"
      )
    }
  }
  const [bossEmail] = useState("mvance.boss@titanconcrete-ca.com")
  const brokerName = BROKER_NAME
  const brokerAgency = BROKER_AGENCY
  const brokerDisplay = BROKER_DISPLAY
  const [brokerEmail] = useState(BROKER_EMAIL)

  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false)
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(true)
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false)

  const [jobsites, setJobsites] = useState<JobSite[]>(MOCK_JOBSITES)
  const [activeJobId, setActiveJobId] = useState<string>(() => MOCK_JOBSITES[0]?.id || "")
  const [isJobSheetOpen, setIsJobSheetOpen] = useState<boolean>(false)

  const [crew, setCrew] = useState<Worker[]>([])
  const [activeCrewIds, setActiveCrewIds] = useState<string[]>([])

  // Dark Mode State (kept in sync with ThemeProvider's "theme" storageKey)
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const savedTheme = localStorage.getItem("theme") || localStorage.getItem("service-safety:theme")
      if (savedTheme === "dark") return true
      if (savedTheme === "light") return false
    } catch { }
    return document.documentElement.classList.contains("dark")
  })

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.remove("light")
      document.documentElement.classList.add("dark")
    } else {
      document.documentElement.classList.remove("dark")
      document.documentElement.classList.add("light")
    }
    try {
      const val = isDarkMode ? "dark" : "light"
      localStorage.setItem("theme", val)
      localStorage.setItem("service-safety:theme", val)
    } catch { }
  }, [isDarkMode])

  useEffect(() => {
    document.documentElement.dataset.fontSize = fontSize
    try {
      localStorage.setItem("service-safety:font-size", fontSize)
    } catch {
      console.warn("[AppContext] Unable to save font size preference.")
    }
  }, [fontSize])

  const [supervisorKey, setSupervisorKey] = useState("")
  const supervisor = role === "superintendent"
  const liveUser = React.useRef("")
  // Supabase Auth Session & Cloud Submissions Sync
  useEffect(() => {
    if (!isSupabaseConfigured) {
      if (savedSession?.foremanEmail && savedSession.role !== "superintendent") {
        setIsAuthenticated(true)
      }
      setIsAuthChecking(false)
      return
    }

    let isActive = true
    let generation = 0

    // 1. Helper to apply profile & load company scoped crew
    const applyProfileAndLoadData = async (user: User) => {
      try {
        const request = ++generation
        let profile = await authService.getUserProfile(user.id)
        if (!isActive || request !== generation) return
        if (!profile && typeof navigator !== "undefined" && !navigator.onLine && savedSession?.foremanEmail === user.email) {
          profile = {
            id: user.id,
            email: user.email || savedSession.foremanEmail,
            fullName: savedSession.foremanName || user.email?.split("@")[0] || "Foreman",
            role: (savedSession.role as UserRole) || "foreman",
            companyId: undefined,
            companyName: savedSession.companyName || "",
            status: "active",
          } as any
        }
        if (!profile || !["boss", "foreman", "superintendent", "super_admin"].includes(profile.role)) {
          setIsAuthenticated(false)
          return
        }
        liveUser.current = user.id
        if (profile?.role === "super_admin") {
          console.warn("[AppContext] Super Admin cannot access mobile app. Logging out.")
          await authService.signOut()
          if (isActive) setIsAuthenticated(false)
          return
        }

        // Check if user is deactivated or access revoked
        const profileStatus = (profile as any)?.status
        if (profileStatus === "inactive" || profileStatus === "deactivated") {
          console.warn("[AppContext] User profile is deactivated. Logging out immediately.")
          await authService.signOut()
          if (isActive) {
            setIsAuthenticated(false)
            try { localStorage.removeItem("service_safety_session") } catch { }
            showToast(
              "Access Revoked",
              "Your account has been deactivated. Please contact your administrator.",
              "error"
            )
            navigate("/login", { replace: true })
          }
          return
        }

        // Realtime instant revocation listener on this user's profile
        try {
          const chName = 'user_revocation_watch_' + user.id
          supabase.removeChannel(supabase.channel(chName))
          supabase.channel(chName)
            .on(
              'postgres_changes',
              {
                event: 'UPDATE',
                schema: 'public',
                table: 'profiles',
                filter: 'id=eq.' + user.id,
              },
              async (payload: any) => {
                if (profile.role === "superintendent" || payload.new?.role !== profile.role) {
                  if (isActive) window.location.reload()
                  return
                }
                const newStatus = payload.new?.status
                if (newStatus === 'inactive' || newStatus === 'deactivated') {
                  console.warn('[AppContext] Realtime: User account revoked by Admin!')
                  await authService.signOut()
                  try { localStorage.removeItem('service_safety_session') } catch { }
                  setIsAuthenticated(false)
                  showToast(
                    'Access Revoked',
                    'Your account has been deactivated. Please contact your administrator.',
                    'error'
                  )
                  navigate('/login', { replace: true })
                }
              }
            )
            .subscribe()
        } catch (e) {
          console.warn('[AppContext] Could not set up Realtime revocation listener:', e)
        }
        if (!isActive) return
        // Restore the signed-in user's schedule before the role-specific branches.
        const dayKey = "service-safety:toolbox-talk-day:" + (profile.email || user.email || profile.fullName || "default").trim().toLowerCase()
        let preferred = profile.toolboxPreferredDay
        try {
          if (preferred) localStorage.setItem(dayKey, preferred)
          else if (preferred === undefined) preferred = localStorage.getItem(dayKey)
          else localStorage.removeItem(dayKey)
        } catch { /* Storage may be disabled. */ }
        setToolboxPreferredDayState(preferred || new Date().toLocaleDateString("en-US", { weekday: "long" }))
        if (profile.role === "superintendent") {
          const key = "sfc:supervisor:" + user.id + ":" + profile.companyId
          const [sites, roster, fleet, records] = await Promise.all([
            jobsitesService.fetchAll(), supabase.rpc("supervisor_crew"),
            equipmentService.fetchFleet(profile.companyName), submissionsService.fetchAll()
          ])
          if (!isActive || request !== generation || liveUser.current !== user.id) return
          const ids = new Set(profile.assignedJobsites || [])
          const allowed = sites.filter(j => profile.companyId && j.companyName === profile.companyName && ids.has(j.id))
          let saved: SubmissionRecord[] = []
          try {
            const local = JSON.parse(localStorage.getItem(key) || "[]")
            if (Array.isArray(local)) saved = local.filter(r => r?.foremanEmail === user.email && ["draft", "pending", "failed"].includes(r.syncStatus))
          } catch { /* Ignore malformed local cache. */ }
          setSupervisorKey(key)
          setRoleState("superintendent")
          setCompanyId(profile.companyId || null)
          setCompanyNameState(profile.companyName)
          setForemanNameState(profile.fullName || user.email || "Superintendent")
          setForemanEmailState(user.email || profile.email)
          setJobsites(allowed)
          setActiveJobId(prev => allowed.some(j => j.id === prev) ? prev : allowed[0]?.id || "")
          const workers: Worker[] = (roster.data || []).map((row: { id: string; name: string; role: string; trade: string; job_site_id: string }) => ({
            id: row.id, name: row.name, role: row.role, trade: row.trade, jobSiteId: row.job_site_id,
            companyName: profile.companyName, phone: "", active: true, certifications: []
          }))
          setCrew(workers.filter(w => ids.has(w.jobSiteId || "")))
          setEquipmentFleet(fleet.filter(item => ids.has(item.jobSiteId || "") && !MOCK_EQUIPMENT_FLEET.some(m => m.id === item.id)))
          setSubmissions([...saved.filter(r => !records.some(c => c.id === r.id)), ...records])
          setIsAuthenticated(true)
          return
        }
        setSupervisorKey("")
        setIsAuthenticated(true)
        const compName = profile?.companyName || ""
        try {
          const emailKey = (user.email || profile?.email || "").trim().toLowerCase()
          const localKey = `sfc:submissions:${emailKey}:${compName.trim().toLowerCase()}`
          const scopedRaw = localStorage.getItem(localKey)
          const legacyRaw = localStorage.getItem("service_safety_submissions")
          const parsedScoped = scopedRaw ? JSON.parse(scopedRaw) : []
          const parsedLegacy = legacyRaw ? JSON.parse(legacyRaw) : []
          const combined = [
            ...(Array.isArray(parsedScoped) ? parsedScoped : []),
            ...(Array.isArray(parsedLegacy) ? parsedLegacy : []),
          ]
          const seen = new Set<string>()
          const filtered = combined.filter((r: any) => {
            if (!r || typeof r.id !== "string" || seen.has(r.id)) return false
            if (r.foremanEmail?.toLowerCase() !== emailKey) return false
            if (compName && r.companyName && r.companyName !== compName) return false
            if (!["pending", "draft", "failed"].includes(r.syncStatus)) return false
            seen.add(r.id)
            return true
          })
          setSubmissions(filtered)
        } catch { /* Skip malformed cache */ }
        if (profile) {
          setRoleState(profile.role)
          setForemanName(profile.fullName || user.email?.split("@")[0] || "Foreman")
          setForemanEmail(profile.email || user.email || "")
          setCompanyId(profile.companyId || null)
          if (profile.companyName) setCompanyName(profile.companyName)
          if (profile.assignedJobsites && profile.assignedJobsites.length > 0) {
            setActiveJobId(profile.assignedJobsites[0])
          }
        }

        // Fetch submissions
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

        // Load jobsites from Supabase scoped to user's company
        try {
          const cloudJobsites = await jobsitesService.fetchAll()
          if (cloudJobsites && cloudJobsites.length > 0) {
            const userAssigned = Array.isArray(profile?.assignedJobsites) ? profile.assignedJobsites : []

            let userJobsites: JobSite[] = []
            if (userAssigned.length > 0) {
              userJobsites = cloudJobsites.filter((j: any) =>
                userAssigned.includes(j.id) ||
                userAssigned.includes(j.jobNumber) ||
                userAssigned.some((aid: string) => aid && aid.trim().toLowerCase() === (j.name || '').trim().toLowerCase())
              )
            }

            if (userJobsites.length === 0) {
              if (userAssigned.length > 0) {
                userJobsites = userAssigned.map((idOrName: string, idx: number) => ({
                  id: idOrName.startsWith('job-') ? idOrName : ('job-' + (idx + 1)),
                  name: idOrName,
                  jobNumber: 'JOB-' + String(idx + 1).padStart(3, '0'),
                  address: '',
                  cityStateZip: '',
                  superintendent: profile?.fullName || 'Site Lead',
                  superPhone: '',
                  gcCompany: '',
                  gcContact: '',
                  gcPhone: '',
                  gcEmail: '',
                  trade: 'General Construction',
                  status: 'active',
                  emergencyHospital: { name: '', address: '', phone: '', distanceMiles: 0 },
                  urgentCare: { name: '', address: '', phone: '' },
                  musterPoint: '',
                  utilityEmergency: '',
                  accessGateInstructions: '',
                  activeCrewCount: 0,
                }))
              } else {
                const realJobs = cloudJobsites.filter((j) => !j.name?.startsWith('#') && !j.id?.startsWith('#'))
                userJobsites = [realJobs[0] || cloudJobsites[0]]
              }
            }

            setJobsites(userJobsites)
            setActiveJobId(userJobsites[0]?.id || '')
          }
        } catch (err) {
          console.warn("[AppContext] Could not fetch jobsites from cloud:", err)
        }

        // Load real crew/workers from Supabase scoped to user's company
        try {
          const cloudCrew = await crewService.fetchAll(compName)
          if (cloudCrew && cloudCrew.length > 0) {
            setCrew(cloudCrew)
          }
        } catch (err) {
          console.warn("[AppContext] Could not fetch real crew from cloud:", err)
        }
        try {
          const cloudFleet = await equipmentService.fetchFleet(compName)
          if (cloudFleet && cloudFleet.length > 0) {
            setEquipmentFleet(cloudFleet)
          }
        } catch (err) {
          console.warn("[AppContext] Could not fetch real fleet from cloud:", err)
        }

      } catch (e) {
        console.warn("[AppContext] Session init error:", e)
      } finally {
        if (isActive) setIsAuthChecking(false)
      }
    }

    // Read the persisted session explicitly; INITIAL_SESSION timing can vary
    // depending on when the Supabase client finishes restoring browser storage.
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") return

      if (session?.user) {
        window.setTimeout(() => {
          if (isActive) void applyProfileAndLoadData(session.user)
        }, 0)
      } else {
        if (isActive) {
          generation++
          liveUser.current = ""
          setIsAuthenticated(false)
          syncedIdsRef.current.clear()
          setSubmissions([])
          setJobsites([])
          setCrew([])
          setActiveCrewIds([])
          setIsAuthChecking(false)
        }
      }
    })

    void authService.getCurrentSession()
      .then((session) => {
        if (!isActive) return
        if (session?.user) {
          void applyProfileAndLoadData(session.user)
        } else {
          setIsAuthChecking(false)
        }
      })
      .catch((error) => {
        console.error("[AppContext] Failed to restore auth session:", error)
        if (isActive) setIsAuthChecking(false)
      })

    return () => {
      isActive = false
      authListener?.subscription.unsubscribe()
    }
  }, [])

  const toggleDarkMode = (enable?: boolean) => {
    setIsDarkMode((prev) => (typeof enable === "boolean" ? enable : !prev))
  }

  const [isOnline, setIsOnline] = useState<boolean>(() => {
    try {
      if (localStorage.getItem("sfc:sim_offline") === "1") return false
    } catch { }
    return typeof navigator !== "undefined" ? navigator.onLine : true
  })
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>(() => {
    if (isSupabaseConfigured) return []
    try {
      const emailKey = (savedSession?.foremanEmail || "").trim().toLowerCase()
      const compKey = (savedSession?.companyName || "").trim().toLowerCase()
      if (!emailKey) return []
      const scopedKey = `sfc:submissions:${emailKey}:${compKey}`
      const raw = localStorage.getItem(scopedKey) || localStorage.getItem("service_safety_submissions")
      if (!raw) return []
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed)) return []
      return parsed.filter(
        (s): s is SubmissionRecord =>
          Boolean(
            s &&
            typeof s.id === "string" &&
            ["draft", "pending", "failed"].includes(s.syncStatus) &&
            s.foremanEmail?.toLowerCase() === emailKey &&
            (!compKey || !s.companyName || s.companyName.toLowerCase() === compKey)
          )
      )
    } catch {
      return []
    }
  })

  // Keep local drafts, offline-pending, and failed submissions persisted per user & company
  useEffect(() => {
    try {
      if (supervisor) {
        if (supervisorKey && isAuthenticated) localStorage.setItem(supervisorKey, JSON.stringify(
          submissions.filter(s => s.foremanEmail === foremanEmail && ["draft", "pending", "failed"].includes(s.syncStatus))))
        return
      }
      if (isSupabaseConfigured && !isAuthenticated) return
      const emailKey = foremanEmail.trim().toLowerCase()
      const compKey = companyName.trim().toLowerCase()
      const localItems = submissions.filter(
        (s) =>
          ["draft", "pending", "failed"].includes(s.syncStatus) &&
          (!emailKey || s.foremanEmail?.toLowerCase() === emailKey) &&
          (!compKey || !s.companyName || s.companyName.toLowerCase() === compKey)
      )
      if (emailKey) {
        localStorage.setItem(`sfc:submissions:${emailKey}:${compKey}`, JSON.stringify(localItems))
      }
      const stored = JSON.parse(localStorage.getItem("service_safety_submissions") || "[]")
      const others = isSupabaseConfigured && Array.isArray(stored) ? stored.filter(r => r?.foremanEmail?.toLowerCase() !== emailKey) : []
      localStorage.setItem("service_safety_submissions", JSON.stringify([...others, ...localItems]))
    } catch (err) {
      console.warn("[AppContext] Failed to persist local submissions:", err)
    }
  }, [submissions, supervisor, supervisorKey, isAuthenticated, foremanEmail, companyName])

  // Cloud sync of submissions: Uses Supabase Realtime instead of aggressive 4s polling
  useEffect(() => {
    if (!isSupabaseConfigured || !isAuthenticated) return

    let mounted = true
    let debounceTimer: any = null

    const syncSubmissions = async () => {
      try {
        const cloudRecords = await submissionsService.fetchAll()
        if (mounted && cloudRecords && cloudRecords.length > 0) {
          setSubmissions((prev) => {
            const localUnsynced = prev.filter(
              (p) => p.syncStatus === "draft" || p.syncStatus === "pending" || p.syncStatus === "failed"
            )
            const cloudIds = new Set(cloudRecords.map((c) => c.id))
            const uniqueLocal = localUnsynced.filter((d) => !cloudIds.has(d.id))
            return [...cloudRecords, ...uniqueLocal]
          })
        }
      } catch (err) {
        console.warn("[AppContext] Submissions sync warning:", err)
      }
    }

    void syncSubmissions()

    // Realtime channel updates when a submission is created, updated, or deleted
    const chName = "submissions_live_sync"
    try {
      supabase.removeChannel(supabase.channel(chName))
      supabase
        .channel(chName)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "submissions" },
          () => {
            // Debounce sync calls to avoid rapid successive queries
            clearTimeout(debounceTimer)
            debounceTimer = setTimeout(() => {
              void syncSubmissions()
            }, 1000)
          }
        )
        .subscribe()
    } catch (e) {
      console.warn("[AppContext] Realtime submissions channel error:", e)
    }

    // Refresh when user returns to window tab (tab focus), but NO periodic setInterval loop
    const handleFocus = () => {
      clearTimeout(debounceTimer)
      debounceTimer = setTimeout(() => {
        void syncSubmissions()
      }, 500)
    }
    window.addEventListener("focus", handleFocus)

    return () => {
      mounted = false
      clearTimeout(debounceTimer)
      window.removeEventListener("focus", handleFocus)
      try {
        supabase.removeChannel(supabase.channel(chName))
      } catch { }
    }
  }, [isAuthenticated, supervisorKey])

  const [equipmentFleet, setEquipmentFleet] = useState<EquipmentFleetItem[]>(MOCK_EQUIPMENT_FLEET)
  const [certifications, setCertifications] = useState<CertificationRecord[]>([])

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
  const [onSpeechResultCallback, setOnSpeechResultCallback] = useState<
    ((text: string, audioUri?: string, duration?: number) => void) | null
  >(null)

  // Email Preview Modal State
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false)
  const [latestDispatchedEmail, setLatestDispatchedEmail] = useState<EmailDispatchLog | null>(null)
  const [emailLogs, setEmailLogs] = useState<EmailDispatchLog[]>([])

  // Splash & Onboarding State
  const [isSplashShowing, setIsSplashShowing] = useState<boolean>(false)
  const [isOnboardingOpen, setIsOnboardingOpen] = useState<boolean>(false)

  const finishSplash = () => {
    setIsSplashShowing(false)
  }

  const completeOnboarding = () => {
    setIsOnboardingOpen(false)
    if (!isAuthenticated) {
      navigate("/login", { replace: true })
    }
  }

  const restartOnboarding = (resetAuth = false) => {
    if (resetAuth) {
      setIsAuthenticated(false)
      try {
        localStorage.removeItem("service_safety_session")
      } catch { }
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
    userRole?: UserRole,
    name?: string,
    company?: string,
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
        if (!profile) throw new Error("Could not verify user permissions.")
        const finalRole = profile.role

        // Check if user is deactivated or revoked
        const profileStatus = (profile as any)?.status
        if (profileStatus === "inactive" || profileStatus === "deactivated") {
          await authService.signOut()
          setIsAuthenticated(false)
          try { localStorage.removeItem("service_safety_session") } catch { }
          showToast(
            "Account Deactivated",
            "Your account has been deactivated. Please contact your administrator.",
            "error"
          )
          throw new Error("Your account has been deactivated. Please contact your administrator.")
        }

        // Restrict Super-Admin from Mobile App
        if (finalRole === "super_admin") {
          await authService.signOut()
          setIsAuthenticated(false)
          showToast(
            "Access Restricted",
            "Super-Admin accounts must access the Web Admin Dashboard. This mobile app is for Foremen and Bosses only.",
            "error"
          )
          throw new Error("Super-Admin accounts cannot log into the mobile app.")
        }

        if (finalRole === "superintendent") {
          // Only the verified auth listener may load supervisor data.
          return
        }
        const finalName = profile?.fullName || name || (finalRole === "boss" ? "Dan Vance" : "Carlos Vance")
        const finalCompany = profile?.companyName || company || "Titan Concrete & Masonry Contractors LLC"
        setRoleState(finalRole)
        setForemanName(finalName)
        setForemanEmail(email)
        setCompanyName(finalCompany)
        try {
          const emailKey = email.trim().toLowerCase()
          const compKey = finalCompany.trim().toLowerCase()
          const raw = localStorage.getItem(`sfc:submissions:${emailKey}:${compKey}`)
          const parsed = raw ? JSON.parse(raw) : []
          setSubmissions(
            Array.isArray(parsed)
              ? parsed.filter((r: any) => r?.foremanEmail?.toLowerCase() === emailKey && ["draft", "pending", "failed"].includes(r.syncStatus))
              : []
          )
        } catch {
          syncedIdsRef.current.clear()
          setSubmissions([])
        }
        setIsAuthenticated(true)

        localStorage.setItem("service_safety_session", JSON.stringify({
          role: finalRole,
          foremanName: finalName,
          foremanEmail: email,
          companyName: finalCompany
        }))

        showToast("Signed In", `Welcome back, ${finalName}! (${finalRole === "boss" ? "Management Console" : "Field Foreman"})`, "success")
        navigate("/")
        return
      }
    }

    if (isSupabaseConfigured || userRole === "superintendent") throw new Error("A verified login is required")
    // Auto-determine role based on email/profile for demo or offline mode
    const isBoss = email.toLowerCase().includes("boss") || email.toLowerCase().includes("dan") || email.toLowerCase().includes("mvance")
    const finalRole: UserRole = userRole || (isBoss ? "boss" : "foreman")
    const finalName = name || (finalRole === "boss" ? "Dan Vance" : "Carlos Vance")
    const finalCompany = company || "Titan Concrete & Masonry Contractors LLC"

    setIsAuthenticated(true)
    setRoleState(finalRole)
    setForemanName(finalName)
    setForemanEmail(email)
    setCompanyName(finalCompany)
    try {
      const emailKey = email.trim().toLowerCase()
      const compKey = finalCompany.trim().toLowerCase()
      const raw = localStorage.getItem(`sfc:submissions:${emailKey}:${compKey}`)
      const parsed = raw ? JSON.parse(raw) : []
      setSubmissions(
        Array.isArray(parsed)
          ? parsed.filter((r: any) => r?.foremanEmail?.toLowerCase() === emailKey && ["draft", "pending", "failed"].includes(r.syncStatus))
          : []
      )
    } catch {
      syncedIdsRef.current.clear()
      setSubmissions([])
    }

    localStorage.setItem("service_safety_session", JSON.stringify({
      role: finalRole,
      foremanName: finalName,
      foremanEmail: email,
      companyName: finalCompany
    }))

    showToast(
      language === "es" ? "Sesión Iniciada" : "Signed In Successfully",
      `${language === "es" ? "Bienvenido de nuevo" : "Welcome back"}, ${finalName}! (${finalRole === "boss" ? "Management Console" : "Field Foreman"})`,
      "success"
    )
    navigate("/")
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
    if (data.role === "super_admin" || data.role === "superintendent") {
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
        setRoleState(data.role)
        setForemanName(data.name)
        setForemanEmail(data.email)
        setCompanyName(data.company)
        showToast(
          language === "es" ? "Cuenta Creada" : "Account Created",
          `Welcome to the safety portal, ${data.name}!`,
          "success"
        )
        navigate("/")
        return
      }
    }

    setIsAuthenticated(true)
    setRoleState(data.role)
    setForemanName(data.name)
    setForemanEmail(data.email)
    setCompanyName(data.company)
    try {
      localStorage.setItem(
        "service_safety_session",
        JSON.stringify({
          role: data.role,
          foremanName: data.name,
          foremanEmail: data.email,
          companyName: data.company,
        })
      )
    } catch { }
    showToast(
      language === "es" ? "Cuenta Creada" : "Account Created",
      `${language === "es" ? "Bienvenido al equipo" : "Welcome to the safety portal"}, ${data.name}!`,
      "success"
    )
    navigate("/")
  }

  const logout = async () => {
    try {
      await authService.signOut()
    } catch (e) {
      console.warn("Sign out error", e)
    }
    try {
      localStorage.removeItem("service_safety_session")
    } catch { }
    syncedIdsRef.current.clear()
    setSubmissions([])
    setEmailLogs([])
    setCrew([])
    setActiveCrewIds([])
    setIsAuthenticated(false)
    setIsSettingsOpen(false)
    navigate("/login")
    showToast(
      language === "es" ? "Sesión Cerrada" : "Signed Out",
      language === "es" ? "Has cerrado sesión de forma segura" : "You have been logged out securely",
      "info"
    )
  }

  // const activeJob = jobsites.find((j) => j.id === activeJobId) || jobsites[0]
  const EMPTY_JOB: JobSite = {
    id: "",
    name: "No jobsite assigned",
    jobNumber: "",
    address: "",
    cityStateZip: "",
    superintendent: "",
    superPhone: "",
    gcCompany: "",
    gcContact: "",
    gcPhone: "",
    gcEmail: "",
    trade: "",
    status: "active",
    emergencyHospital: { name: "", address: "", phone: "", distanceMiles: 0 },
    urgentCare: { name: "", address: "", phone: "" },
    musterPoint: "",
    utilityEmergency: "",
    accessGateInstructions: "",
    activeCrewCount: 0,
  }
  const activeJob = jobsites.find((j) => j.id === activeJobId) || jobsites[0] || EMPTY_JOB

  useEffect(() => {
    if (!isAuthenticated || !activeJob?.id) return
    void store.dispatch(
      fetchSiteV4State({
        jobsiteId: activeJob.id,
        assignedTrades: activeJob.assignedTrades,
        legacyTrade: activeJob.trade,
      })
    )
  }, [isAuthenticated, activeJob?.id, activeJob?.trade, activeJob?.assignedTrades])

  const saveJobsite = async (site: JobSite): Promise<boolean> => {
    setJobsites((prev) => {
      const exists = prev.some((j) => j.id === site.id)
      return exists ? prev.map((j) => (j.id === site.id ? site : j)) : [site, ...prev]
    })
    if (isSupabaseConfigured) {
      const ok = await jobsitesService.insertJobsite(site)
      if (!ok) {
        showToast("Cloud Sync Warning", "Jobsite saved locally, but failed to sync to cloud.", "warning")
        return false
      }
      if (site.assignedTrades && site.assignedTrades.length > 0) {
        await checklistV4Service.syncJobsiteTrades(site.id, site.assignedTrades)
      }
    }
    if (site.id === activeJobId) {
      void store.dispatch(
        fetchSiteV4State({
          jobsiteId: site.id,
          assignedTrades: site.assignedTrades,
          legacyTrade: site.trade,
        })
      )
    }
    return true
  }




  const t = TRANSLATIONS[language]
  const pendingCount = submissions.filter((s) => s.syncStatus === "pending" || s.syncStatus === "failed").length

  // Determine activeTab from route pathname or query
  const getActiveTab = () => {
    if (location.pathname === "/sync") return "sync"
    if (location.pathname === "/boss-portal" || location.pathname === "/admin-portal") return "admin_portal"
    if (location.pathname.startsWith("/modules/")) return "modules"
    const params = new URLSearchParams(location.search)
    const tab = params.get("tab")
    if (!tab || tab === "home") return "home"
    if (tab === "today" || tab === "safety") return "safety"
    if (tab === "request") return "requests"
    if (tab === "company") return "operations"
    return tab
  }
  const activeTab = getActiveTab()

  const setRole = (newRole: UserRole) => {
    if (isSupabaseConfigured || newRole === "superintendent") return
    setRoleState(newRole)
    if (newRole === "super_admin") {
      navigate("/admin-portal")
    } else {
      navigate("/")
    }
  }

  const setActiveTab = (tab: string) => {
    if (tab === "sync") {
      navigate("/sync")
    } else if (tab === "admin_portal") {
      if (role === "boss") navigate("/")
      else navigate("/admin-portal")
    } else if (tab === "crew_management") {
      navigate("/?tab=crew")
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
    if (crew.length === 0) {
      showToast("No Crew Registered", "Please add crew workers in the Boss Portal first.", "warning")
      return
    }
    const allIds = crew.filter(w => !supervisor || w.jobSiteId === activeJob.id).map((w) => w.id)
    setActiveCrewIds(allIds)
    showToast("Crew Loaded", `Populated all ${allIds.length} active workers from company roster`, "info")
  }

  const addWorkerToCrew = (
    name: string,
    workerRole: string,
    phone?: string,
    cert?: { name: string; expiresDate?: string; credentialNumber?: string },
    documentUrl?: string | null,
    jobSiteId?: string | null,
    isActive: boolean = true
  ) => {
    const certName = cert?.name || "OSHA 10 Construction"
    const certExpires = cert?.expiresDate || "2029-12-31"
    const today = new Date().toISOString().split("T")[0]
    const isExpired = certExpires < today

    const newWorker: Worker = {
      id: `w-${Date.now()}`,
      name,
      role: workerRole || "Craft Laborer",
      phone: phone || "(555) 000-0000",
      trade: activeJob.trade,
      companyName,
      jobSiteId: jobSiteId !== undefined ? jobSiteId : activeJob.id,
      active: isActive,
      documentUrl: documentUrl || null,
      certifications: [
        {
          name: certName,
          issuedDate: today,
          expiresDate: certExpires,
          status: isExpired ? "expired" : "valid",
        },
      ],
    }
    setCrew((prev) => [...prev, newWorker])
    setActiveCrewIds((prev) => [...prev, newWorker.id])

    // Persist to Supabase workers table
    crewService.insertWorker(newWorker, companyName).catch((err) => {
      console.warn("[AppContext] Could not persist worker to database:", err)
    })

    showToast("Worker Registered", `${name} added to company roster (${workerRole})`, "success")
  }

  const updateWorkerInCrew = async (updatedWorker: Worker): Promise<boolean> => {
    setCrew((prev) => prev.map((w) => (w.id === updatedWorker.id ? updatedWorker : w)))
    const success = await crewService.updateWorker(updatedWorker)
    if (success) {
      showToast("Worker Updated", `${updatedWorker.name} details saved successfully`, "success")
    }
    return success
  }

  const deleteWorkerFromCrew = async (workerId: string): Promise<boolean> => {
    const workerToDelete = crew.find((w) => w.id === workerId)
    setCrew((prev) => prev.filter((w) => w.id !== workerId))
    setActiveCrewIds((prev) => prev.filter((id) => id !== workerId))
    const success = await crewService.deleteWorker(workerId)
    showToast("Worker Removed", `${workerToDelete?.name || "Worker"} removed from roster`, "info")
    return success
  }

  const toggleWorkerActiveStatus = async (workerId: string): Promise<boolean> => {
    const targetWorker = crew.find((w) => w.id === workerId)
    if (!targetWorker) return false

    const newActive = !targetWorker.active
    const updatedWorker: Worker = {
      ...targetWorker,
      active: newActive,
    }

    // Immediately update local crew state
    setCrew((prev) => prev.map((w) => (w.id === workerId ? updatedWorker : w)))

    // Also update activeCrewIds if deactivated
    if (!newActive) {
      setActiveCrewIds((prev) => prev.filter((id) => id !== workerId))
    }

    // Persist active status change to Supabase
    const success = await crewService.updateWorker(updatedWorker)
    if (success) {
      showToast(
        newActive ? "Worker Activated" : "Worker Inactive",
        `${targetWorker.name} is now marked as ${newActive ? "Active" : "Inactive"}`,
        newActive ? "success" : "info"
      )
    }
    return success
  }

  const bulkAddWorkersToCrew = async (
    newWorkers: Worker[]
  ): Promise<{ count: number; error?: string }> => {
    if (!newWorkers || newWorkers.length === 0) {
      return { count: 0 }
    }

    // 1. Update local state immediately
    setCrew((prev) => [...prev, ...newWorkers])
    const activeNewIds = newWorkers.filter((w) => w.active !== false).map((w) => w.id)
    setActiveCrewIds((prev) => [...prev, ...activeNewIds])

    // 2. Persist to Supabase
    const result = await crewService.bulkInsertWorkers(newWorkers, companyName)
    if (result.count > 0) {
      showToast(
        "Bulk Import Complete",
        `Successfully imported ${result.count} workers into company roster`,
        "success"
      )
    } else if (result.error) {
      showToast("Import Notice", result.error, "error")
    }
    return result
  }

  const toggleOnlineStatus = () => {
    setIsOnline((prev) => {
      const next = !prev
      try {
        if (next) localStorage.removeItem("sfc:sim_offline")
        else localStorage.setItem("sfc:sim_offline", "1")
      } catch { }
      if (next) {
        showToast("Connected Online", "Cloud sync active. Uploading pending records...", "success")
        setTimeout(() => syncAllPending(), 800)
      } else {
        showToast("Offline Mode Active", "Submissions will be saved securely to local phone memory.", "warning")
      }
      return next
    })
  }

  const dispatchSubmissionEmail = async (
    record: SubmissionRecord,
    targetJob: JobSite,
    showSuccessModal = true
  ): Promise<boolean> => {
    let emailDispatched = false
    try {
      emailDispatched = await sendBrandedAuditEmail(record, targetJob)
    } catch (err) {
      console.warn("[AppContext] Failed to send branded email:", err)
      emailDispatched = false
    }

    setSubmissions((prev) =>
      prev.map((s) =>
        s.id === record.id
          ? { ...s, emailStatus: emailDispatched ? "sent" : "failed" }
          : s
      )
    )

    if (emailDispatched) {
      const titleClean = record.title.includes(targetJob.name)
        ? record.title
        : `${record.title} - ${targetJob.name}`

      const dispatchLog: EmailDispatchLog = {
        id: `email-${Date.now()}`,
        submissionId: record.id,
        to: record.recipients.length ? record.recipients : [bossEmail],
        cc: [brokerEmail],
        subject: `[SAFETY COMPLIANCE] ${titleClean}`,
        bodySummary: `Foreman ${record.foremanName || foremanName} submitted safety audit for project ${targetJob.name}. Certified digital report dispatched.`,
        timestamp: "Just now",
        priority: record.moduleType === "claim_alert" ? "critical" : "normal",
        type: record.moduleType,
      }
      setEmailLogs((prev) => [dispatchLog, ...prev])
      if (showSuccessModal) {
        setLatestDispatchedEmail(dispatchLog)
        setIsEmailModalOpen(true)
      }
    } else {
      showToast(
        language === "es" ? "Error al Enviar Correo" : "Email Dispatch Failed",
        language === "es"
          ? "El registro se guardó, pero el correo falló. Puede reintentar desde Sync."
          : "Record saved, but email delivery failed. You can retry from Sync.",
        "warning"
      )
    }

    return emailDispatched
  }

  const smsInFlightRef = React.useRef(new Set<string>())

  const triggerClaimSms = (record: SubmissionRecord) => {
    if (record.moduleType !== "claim_alert" || !isSupabaseConfigured) return
    if (record.smsStatus === "sent" || record.data?.smsStatus === "sent") return
    if (smsInFlightRef.current.has(record.id)) return

    smsInFlightRef.current.add(record.id)
    void sendClaimAlertSms({
      submissionId: record.id,
      claimType: String(record.data?.claimType || "claim"),
      companyId,
      companyName: record.companyName,
      jobSiteName: record.jobSiteName,
      foremanName: record.foremanName,
    })
      .then((res) => {
        if (res.skipped) {
          setSubmissions((prev) =>
            prev.map((s) =>
              s.id === record.id
                ? {
                  ...s,
                  smsStatus: "skipped",
                  data: { ...(s.data || {}), smsStatus: "skipped" },
                }
                : s
            )
          )
          return
        }

        if (res.success) {
          setSubmissions((prev) =>
            prev.map((s) =>
              s.id === record.id
                ? {
                  ...s,
                  smsStatus: "sent",
                  smsSid: res.sid,
                  smsSentAt: res.sentAt,
                  smsError: undefined,
                  data: {
                    ...(s.data || {}),
                    smsStatus: "sent",
                    smsSid: res.sid,
                    smsSentAt: res.sentAt,
                    smsError: undefined,
                  },
                }
                : s
            )
          )
          return
        }

        const errMsg = res.error || "Unable to send Claim SMS alert"
        console.warn("[AppContext] Claim SMS dispatch failed (non-blocking):", errMsg, res.code)
        setSubmissions((prev) =>
          prev.map((s) =>
            s.id === record.id
              ? {
                ...s,
                smsStatus: "failed",
                smsError: errMsg,
                data: {
                  ...(s.data || {}),
                  smsStatus: "failed",
                  smsError: errMsg,
                },
              }
              : s
          )
        )
        showToast(
          language === "es" ? "Alerta SMS no enviada" : "SMS Alert Warning",
          language === "es"
            ? "El reclamo se guardó, pero falló la notificación por SMS."
            : `Claim saved, but SMS alert failed: ${errMsg}`,
          "warning"
        )
      })
      .catch((err) => {
        const errMsg = err instanceof Error ? err.message : "Unable to send Claim SMS alert"
        console.warn("[AppContext] Unexpected Claim SMS error (non-blocking):", errMsg)
      })
      .finally(() => {
        smsInFlightRef.current.delete(record.id)
      })
  }

  const addSubmission = async (
    recordData: Omit<
      SubmissionRecord,
      "id" | "timestamp" | "companyName" | "foremanName" | "foremanEmail" | "jobSiteId" | "jobSiteName" | "syncStatus"
    >,
    isDraft = false
  ): Promise<SubmissionRecord & { emailDispatched?: boolean }> => {
    if (supervisor && !jobsites.some(j => j.id === activeJob.id)) throw new Error("No assigned site")
    const actuallyOnline = isOnline && (typeof navigator === "undefined" || navigator.onLine)
    const newRecord: SubmissionRecord = {
      ...recordData,
      id: (recordData as any).id || `sub-${Date.now()}`,
      companyName,
      foremanName,
      foremanEmail,
      jobSiteId: activeJob.id,
      jobSiteName: activeJob.name,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", month: "short", day: "numeric" }),
      syncStatus: isDraft ? "draft" : "pending",
      emailStatus: isDraft ? undefined : "pending",
      pdfGenerated: true,
      createdAt: (recordData as any).createdAt || new Date().toISOString(),
    }

    setSubmissions((prev) => {
      const idx = prev.findIndex((s) => s.id === newRecord.id)
      if (idx >= 0) {
        const copy = [...prev]
        copy[idx] = newRecord
        return copy
      }
      return [newRecord, ...prev]
    })

    let emailDispatched: boolean | undefined

    if (actuallyOnline && !isDraft) {
      let insertOk = false
      try {
        insertOk = await submissionsService.insertSubmission(newRecord, supervisor)
      } catch (err) {
        console.warn("[AppContext] Supabase insertion error:", err)
        insertOk = false
      }

      if (!insertOk) {
        setSubmissions((prev) =>
          prev.map((r) => (r.id === newRecord.id ? { ...r, syncStatus: "failed" } : r))
        )
        if (supervisor) {
          throw new Error("Upload failed. Check your assignment and retry from Queue.")
        }
        showToast(
          "Upload Failed",
          `${newRecord.title} saved locally as Failed. Retry from Sync Queue.`,
          "error"
        )
        return { ...newRecord, syncStatus: "failed", emailDispatched: false }
      }

      const syncedRecord: SubmissionRecord = { ...newRecord, syncStatus: "synced" }
      setSubmissions((prev) =>
        prev.map((r) => (r.id === newRecord.id ? syncedRecord : r))
      )

      triggerClaimSms(syncedRecord)

      emailDispatched = await dispatchSubmissionEmail(syncedRecord, activeJob, true)
      if (emailDispatched) {
        showToast("Submission Processed", `${newRecord.title} recorded successfully`, "success")
      }
      return { ...syncedRecord, emailStatus: emailDispatched ? "sent" : "failed", emailDispatched }
    } else if (isDraft) {
      showToast("Draft Saved", `${newRecord.title} saved to local storage`, "info")
    } else {
      showToast(
        language === "es" ? "Guardado sin conexión" : "Saved Offline (Pending Sync)",
        language === "es"
          ? `${newRecord.title} se guardó en este dispositivo y se enviará automáticamente al volver el internet.`
          : `${newRecord.title} is saved on this device. It will upload automatically when internet returns (see Sync tab).`,
        "warning"
      )
    }

    return { ...newRecord, emailDispatched }
  }

  const syncing = React.useRef(new Set<string>())
  const syncedIdsRef = React.useRef(new Set<string>())
  const syncSingleItem = async (id: string) => {
    const item = submissions.find((s) => s.id === id)
    if (!item || !["pending", "failed"].includes(item.syncStatus)) return
    if (supervisor && (item.jobSiteId !== activeJob.id || item.foremanEmail?.toLowerCase() !== foremanEmail?.toLowerCase())) return
    if (syncing.current.has(id) || syncedIdsRef.current.has(id)) return

    syncing.current.add(id)
    try {
      if (supervisor) {
        let profile = await authService.getUserProfile(liveUser.current)
        if (!profile && typeof navigator !== "undefined" && navigator.onLine) {
          await new Promise((r) => setTimeout(r, 1200))
          profile = await authService.getUserProfile(liveUser.current)
        }
        const allowed =
          profile?.role === "superintendent" &&
          profile.status === "active" &&
          profile.companyId === companyId &&
          profile.assignedJobsites?.includes(item.jobSiteId)
        if (!allowed) {
          setSubmissions((prev) => prev.map((r) => (r.id === id ? { ...r, syncStatus: "failed" } : r)))
          showToast("Upload blocked", "Check site access and connection.", "error")
          return
        }
      }

      let ok = false
      try {
        ok = await submissionsService.insertSubmission({ ...item, syncStatus: "synced" }, supervisor)
      } catch (err) {
        console.warn("[AppContext] Sync upload failed:", err)
        ok = false
      }

      if (!ok) {
        setSubmissions((prev) => prev.map((r) => (r.id === id ? { ...r, syncStatus: "failed" } : r)))
        showToast("Upload Failed", `${item.title} failed to upload. Tap Retry in Sync Queue.`, "error")
        return
      }

      syncedIdsRef.current.add(id)
      const syncedRecord: SubmissionRecord = { ...item, syncStatus: "synced" }
      setSubmissions((prev) => prev.map((r) => (r.id === id ? syncedRecord : r)))

      triggerClaimSms(syncedRecord)

      if (item.emailStatus !== "sent") {
        const targetJob = jobsites.find((j) => j.id === item.jobSiteId) || activeJob
        const emailOk = await dispatchSubmissionEmail(syncedRecord, targetJob, false)
        if (emailOk) {
          showToast("Record Synced", `${item.title} uploaded and emailed`, "success")
        }
      } else {
        showToast("Record Synced", `${item.title} uploaded to cloud server`, "success")
      }
    } finally {
      syncing.current.delete(id)
    }
  }

  const syncAllPending = async () => {
    const pendingItems = submissions.filter((s) => s.syncStatus === "pending")
    for (const item of pendingItems) {
      await syncSingleItem(item.id)
    }
  }

  const retrySubmissionEmail = async (id: string): Promise<boolean> => {
    const item = submissions.find((s) => s.id === id)
    if (!item || item.syncStatus !== "synced") return false
    const targetJob = jobsites.find((j) => j.id === item.jobSiteId) || activeJob
    const ok = await dispatchSubmissionEmail(item, targetJob, true)
    if (ok) {
      showToast("Email Sent", `PDF report for ${item.title} dispatched`, "success")
    }
    return ok
  }

  useEffect(() => {
    if (!isAuthenticated) return
    let lastNavOnline = navigator.onLine
    const syncFromNavigator = () => {
      if (navigator.onLine !== lastNavOnline) {
        lastNavOnline = navigator.onLine
        setIsOnline(lastNavOnline)
      }
    }
    const handleOnline = () => {
      const wasOffline = !lastNavOnline
      lastNavOnline = true
      if (wasOffline) {
        try { localStorage.removeItem("sfc:sim_offline") } catch { }
        setIsOnline(true)
      }
    }
    const handleOffline = () => {
      lastNavOnline = false
      setIsOnline(false)
    }
    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)
    window.addEventListener("focus", syncFromNavigator)
    document.addEventListener("visibilitychange", syncFromNavigator)
    const netTimer = window.setInterval(syncFromNavigator, 1500)
    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
      window.removeEventListener("focus", syncFromNavigator)
      document.removeEventListener("visibilitychange", syncFromNavigator)
      window.clearInterval(netTimer)
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (!supervisor || !isAuthenticated) return
    const refresh = async () => {
      if (!navigator.onLine) return
      const profile = await authService.getUserProfile(liveUser.current)
      if (
        !profile ||
        profile.status !== "active" ||
        profile.role !== "superintendent" ||
        profile.companyId !== companyId ||
        jobsites.some((j) => !profile.assignedJobsites?.includes(j.id))
      ) {
        setJobsites([])
        setActiveCrewIds([])
        showToast("Access changed", "Sign in again to verify assigned sites.", "warning")
      }
    }
    window.addEventListener("focus", refresh)
    window.addEventListener("online", refresh)
    return () => {
      window.removeEventListener("focus", refresh)
      window.removeEventListener("online", refresh)
    }
  }, [supervisor, isAuthenticated, jobsites, companyId])

  useEffect(() => {
    if (!isAuthenticated || !isOnline || (typeof navigator !== "undefined" && !navigator.onLine)) return
    if (supervisor && !activeJob.id) return
    const hasPending = submissions.some((s) => s.syncStatus === "pending")
    if (!hasPending) return
    const timer = window.setTimeout(() => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        void syncAllPending()
      }
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [supervisor, isAuthenticated, isOnline, activeJob.id, submissions])
  const updateSubmission = async (id: string, updatedFields: Partial<SubmissionRecord>) => {
    const item = submissions.find((s) => s.id === id)
    if (!item) return
    const updated: SubmissionRecord = {
      ...item,
      ...updatedFields,
      data: {
        ...(item.data || {}),
        ...((updatedFields as any).data || {}),
      },
    }
    await submissionsService.insertSubmission(updated)
    setSubmissions((prev) => prev.map((s) => (s.id === id ? updated : s)))
  }

  const removeSubmission = (id: string) => {
    setSubmissions((prev) => prev.filter((s) => s.id !== id))
  }

  // Boss-only automatic expiration alert check for Subcontractor COIs
  const dispatchedCoiAlertsRef = React.useRef<Set<string>>(new Set())

  useEffect(() => {
    if (role !== "boss" || !isAuthenticated || !isOnline || submissions.length === 0) return

    let active = true
    const rawSubCois = submissions.filter((s) => s.moduleType === "subcontractor_coi")
    if (rawSubCois.length === 0) return

    const latestBySub = new Map<string, SubmissionRecord>()
    rawSubCois.forEach((rec) => {
      const key = String(rec.data?.subcontractorName || rec.title || rec.id)
        .trim()
        .toLowerCase()
      if (!latestBySub.has(key)) latestBySub.set(key, rec)
    })

    const runAlerts = async () => {
      const recipients = Array.from(new Set([bossEmail, brokerEmail].filter(Boolean)))
      if (recipients.length === 0) return

      for (const rec of latestBySub.values()) {
        if (!active) break
        const d = rec.data || {}
        if (!d.policyExpDate) continue

        const info = getSubCoiExpiryStatus(d.policyExpDate, d.complianceStatus, d.documentUrl)
        if (info.state !== "expiring_soon" && info.state !== "expired") continue
        if (d.lastExpiryAlertState === info.state) continue

        const memKey = `${rec.id}:${info.state}`
        if (dispatchedCoiAlertsRef.current.has(memKey)) continue
        dispatchedCoiAlertsRef.current.add(memKey)

        const sent = await sendSubcontractorCoiExpiryAlert(rec, info, recipients)
        if (sent && active) {
          await updateSubmission(rec.id, {
            data: {
              lastExpiryAlertState: info.state,
              lastExpiryAlertAt: new Date().toISOString(),
            },
          })
        }
      }
    }

    void runAlerts()
    return () => {
      active = false
    }
  }, [role, isAuthenticated, isOnline, submissions, bossEmail, brokerEmail])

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
      status: cert.status || "pending_verification",
      verificationStatus: cert.verificationStatus || "pending",
    }
    // 1. Update standalone certifications array
    setCertifications((prev) => [newCert, ...prev])

    // 2. Synchronize directly into targeted worker's certifications array
    if (cert.workerId) {
      setCrew((prevCrew) => {
        const target = prevCrew.find((w) => w.id === cert.workerId)
        if (!target) return prevCrew

        const todayStr = new Date().toISOString().split("T")[0]
        const expDate = cert.expirationDate || "2029-01-01"
        const diffDays = Math.ceil((new Date(expDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
        const computedStatus: CertStatus =
          cert.status ||
          (diffDays < 0 ? "expired" : "pending_verification")

        const newWorkerCert: any = {
          name: cert.certType,
          issuedDate: cert.issueDate || todayStr,
          expiresDate: expDate,
          status: computedStatus,
          verificationStatus: cert.verificationStatus || "pending",
          verifiedBy: cert.verifiedBy || null,
          verifiedAt: cert.verifiedAt || null,
          rejectionReason: cert.rejectionReason || null,
        }
        if (cert.cardPhotoUri) {
          newWorkerCert.fileUrl = cert.cardPhotoUri
        }

        const existingCerts = target.certifications || []
        // Replace existing cert of same name if present, or prepend
        const existingIdx = existingCerts.findIndex(
          (c) => c.name.toLowerCase().trim() === cert.certType.toLowerCase().trim()
        )
        let updatedCerts = [...existingCerts]
        if (existingIdx >= 0) {
          updatedCerts[existingIdx] = newWorkerCert
        } else {
          updatedCerts = [newWorkerCert, ...updatedCerts]
        }

        const updatedWorker: Worker = {
          ...target,
          certifications: updatedCerts,
        }

        // Persist to Supabase in background
        crewService.updateWorker(updatedWorker).catch((err) => {
          console.warn("[AppContext] Failed to update worker cert in Supabase:", err)
        })

        return prevCrew.map((w) => (w.id === cert.workerId ? updatedWorker : w))
      })
    }

    showToast(
      "Certification Submitted",
      `${cert.certType} recorded for ${cert.workerName} (Pending Boss Verification)`,
      "info"
    )
  }

  const reviewCertificationRecord = async (
    workerId: string,
    certName: string,
    decision: "approve" | "reject",
    rejectionReason?: string
  ): Promise<boolean> => {
    let success = false
    const reviewerRole = role === "boss" ? "Boss" : "Admin"
    const nowIso = new Date().toISOString()

    setCrew((prevCrew) => {
      const target = prevCrew.find((w) => w.id === workerId)
      if (!target) return prevCrew

      const updatedCerts = (target.certifications || []).map((c) => {
        if (c.name.toLowerCase().trim() === certName.toLowerCase().trim()) {
          const diffDays = Math.ceil((new Date(c.expiresDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
          const validOrExpiring: CertStatus = diffDays <= 30 ? "expiring_soon" : "valid"

          return {
            ...c,
            status: decision === "approve" ? validOrExpiring : ("rejected" as CertStatus),
            verificationStatus: decision === "approve" ? ("verified" as const) : ("rejected" as const),
            verifiedBy: reviewerRole,
            verifiedAt: nowIso,
            rejectionReason: decision === "reject" ? (rejectionReason || "Photo illegible or mismatched details") : null,
          }
        }
        return c
      })

      const updatedWorker: Worker = {
        ...target,
        certifications: updatedCerts,
      }

      crewService.updateWorker(updatedWorker).then((res) => {
        if (!res) console.warn("[AppContext] Failed to sync verification to Supabase")
      })

      success = true
      return prevCrew.map((w) => (w.id === workerId ? updatedWorker : w))
    })

    // Update standalone certifications list if exists
    setCertifications((prev) =>
      prev.map((c) => {
        if (c.workerId === workerId && c.certType.toLowerCase().trim() === certName.toLowerCase().trim()) {
          const diffDays = Math.ceil((new Date(c.expirationDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
          const validOrExpiring: CertStatus = diffDays <= 30 ? "expiring_soon" : "valid"
          return {
            ...c,
            status: decision === "approve" ? validOrExpiring : "rejected",
            verificationStatus: decision === "approve" ? "verified" : "rejected",
            verifiedBy: reviewerRole,
            verifiedAt: nowIso,
            rejectionReason: decision === "reject" ? (rejectionReason || "Photo illegible or mismatched details") : null,
          }
        }
        return c
      })
    )

    if (decision === "approve") {
      showToast("Certificate Verified", `${certName} has been approved and cleared for field operation.`, "success")
    } else {
      showToast("Certificate Rejected", `${certName} was rejected. Foreman notified to rescan.`, "error")
    }

    return success
  }

  const openVoiceModal = (
    fieldName: string,
    onSpeechResult: (text: string, audioUri?: string, duration?: number) => void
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
        setCompanyName,
        companyId,
        foremanName,
        setForemanName,
        foremanEmail,
        setForemanEmail,
        toolboxPreferredDay,
        setToolboxPreferredDay,
        updateProfile,
        bossEmail,
        brokerName,
        brokerAgency,
        brokerDisplay,
        brokerEmail,
        jobsites,
        activeJob,
        setActiveJobId: supervisor ? id => { if (jobsites.some(j => j.id === id)) { setActiveCrewIds([]); setActiveJobId(id) } } : setActiveJobId,
        saveJobsite,
        isJobSheetOpen,
        setIsJobSheetOpen,
        crew: supervisor ? crew.filter(w => w.jobSiteId === activeJob.id) : crew,
        activeCrewIds: supervisor ? activeCrewIds.filter(id => crew.some(w => w.id === id && w.jobSiteId === activeJob.id)) : activeCrewIds,
        setActiveCrewIds,
        toggleWorkerActive,
        repeatLastCrew,
        addWorkerToCrew,
        updateWorkerInCrew,
        deleteWorkerFromCrew,
        toggleWorkerActiveStatus,
        bulkAddWorkersToCrew,
        isOnline,
        toggleOnlineStatus,
        submissions: supervisor ? submissions.filter(r => r.jobSiteId === activeJob.id && (r.foremanEmail === foremanEmail || (r.syncStatus === "synced" && ["near_miss", "daily_checklist", "toolbox_talk", "equipment_inspection"].includes(r.moduleType)))) : submissions,
        addSubmission,
        syncSingleItem,
        syncAllPending,
        retrySubmissionEmail,
        updateSubmission,
        removeSubmission,
        pendingCount,
        equipmentFleet: supervisor ? equipmentFleet.filter(e => e.jobSiteId === activeJob.id) : equipmentFleet,
        addEquipmentFleetItem,
        certifications,
        addCertificationRecord,
        reviewCertificationRecord,
        activeTab,
        setActiveTab,
        openModule,
        closeModule,
        isSettingsOpen,
        setIsSettingsOpen,
        isDarkMode,
        toggleDarkMode,
        fontSize,
        setFontSize,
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
        isAuthChecking,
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

export function useOptionalApp() {
  return useContext(AppContext)
}
