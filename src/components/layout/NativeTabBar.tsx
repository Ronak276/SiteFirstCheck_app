import { useNavigate, useLocation } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import {
  LayoutDashboard,
  ClipboardCheck,
  MessageSquare,
  LayoutGrid,
  RefreshCw,
  Users,
  Truck,
} from "lucide-react"

export function NativeTabBar() {
  const navigate = useNavigate()
  const location = useLocation()
  const { language, role, pendingCount: totalPending, submissions, foremanEmail } = useApp()
  const pendingCount = role === "superintendent"
    ? submissions.filter(s => s.foremanEmail === foremanEmail && s.syncStatus !== "synced").length
    : totalPending

  const searchParams = new URLSearchParams(location.search)
  const currentTab = searchParams.get("tab") || "home"
  const pathname = location.pathname

  // 1. BOSS / MANAGEMENT TABS (ROLE-BASED ON MAIN URL)
  if (role === "boss") {
    const bossTabs = [
      {
        id: "crew",
        label: language === "es" ? "Cuadrilla" : "Crew Roster",
        icon: Users,
        path: "/?tab=crew",
        isActive: pathname === "/" && (currentTab === "crew" || currentTab === "home" || !currentTab),
      },
      {
        id: "equipment",
        label: language === "es" ? "Equipos" : "Fleet & Units",
        icon: Truck,
        path: "/?tab=equipment",
        isActive: pathname === "/" && currentTab === "equipment",
      },
      {
        id: "checklists",
        label: language === "es" ? "Listas" : "Checklists",
        icon: ClipboardCheck,
        path: "/?tab=checklists",
        isActive: pathname === "/" && currentTab === "checklists",
      },
      {
        id: "compliance",
        label: language === "es" ? "Pláticas" : "Toolbox Talks",
        icon: MessageSquare,
        path: "/?tab=toolbox",
        isActive: pathname === "/" && (currentTab === "toolbox" || currentTab === "feed"),
      },
      {
        id: "modules",
        label: language === "es" ? "Módulos" : "Modules",
        icon: LayoutGrid,
        path: "/?tab=modules",
        isActive:
          (pathname === "/" && currentTab === "modules") ||
          (pathname.startsWith("/modules") &&
            pathname !== "/modules/daily-checklist" &&
            pathname !== "/modules/toolbox-talk"),
      },
    ]

    return (
      <nav className="shrink-0 z-30 w-full border-t border-border/60 bg-background/95 backdrop-blur-md px-2 pt-1.5 pb-2.5 shadow-lg safe-area-bottom">
        <div className="flex items-center justify-around gap-1 w-full max-w-lg mx-auto">
          {bossTabs.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigate(tab.path)}
                className={`relative flex flex-1 min-w-0 flex-col items-center justify-center py-1.5 px-1 transition-all rounded-2xl active:scale-95 cursor-pointer ${
                  tab.isActive
                    ? "text-primary font-bold bg-primary/10 shadow-2xs"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/40 font-medium"
                }`}
              >
                <Icon
                  className={`size-5 transition-transform duration-200 ${
                    tab.isActive ? "scale-105 stroke-[2.4]" : "stroke-[1.8]"
                  }`}
                />
                <span className="mt-1 text-[10px] tracking-tight leading-none truncate w-full text-center">
                  {tab.label}
                </span>
              </button>
            )
          })}
        </div>
      </nav>
    )
  }

  // 2. FOREMAN (FIELD WORKER) TABS - CONNECTED DIRECTLY TO NEW MODULE PAGES
  const foremanTabs = [
    {
      id: "home",
      label: language === "es" ? "Inicio" : "Home",
      icon: LayoutDashboard,
      path: "/?tab=home",
      isActive: pathname === "/" && (currentTab === "home" || !currentTab),
    },
    {
      id: "checklist",
      label: language === "es" ? "Checklist" : "Checklist",
      icon: ClipboardCheck,
      path: "/modules/daily-checklist",
      isActive: pathname === "/modules/daily-checklist",
    },
    {
      id: "talks",
      label: language === "es" ? "Pláticas" : "Toolbox Talks",
      icon: MessageSquare,
      path: "/modules/toolbox-talk",
      isActive: pathname === "/modules/toolbox-talk",
    },
    {
      id: "modules",
      label: language === "es" ? "Módulos" : "Modules",
      icon: LayoutGrid,
      path: "/?tab=modules",
      isActive:
        (pathname === "/" &&
          (currentTab === "modules" ||
            currentTab === "safety" ||
            currentTab === "operations" ||
            currentTab === "requests")) ||
        (pathname.startsWith("/modules") &&
          pathname !== "/modules/daily-checklist" &&
          pathname !== "/modules/toolbox-talk"),
    },
    {
      id: "sync",
      label: language === "es" ? "Sincronizar" : "Sync",
      icon: RefreshCw,
      path: "/sync",
      badge: pendingCount > 0 ? pendingCount : null,
      isActive: pathname === "/sync",
    },
  ]

  return (
    <nav className="shrink-0 z-30 w-full border-t border-border/60 bg-background/95 backdrop-blur-md px-2 pt-1.5 pb-2.5 shadow-lg safe-area-bottom">
      <div className="flex items-center justify-around gap-1 w-full max-w-lg mx-auto">
        {foremanTabs.map((tab) => {
          const Icon = tab.icon

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigate(tab.path)}
              className={`relative flex flex-1 min-w-0 flex-col items-center justify-center py-1.5 px-1 transition-all rounded-2xl active:scale-95 cursor-pointer ${
                tab.isActive
                  ? "text-primary font-bold bg-primary/10 shadow-2xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/40 font-medium"
              }`}
            >
              <div className="relative shrink-0">
                <Icon
                  className={`size-5 transition-transform duration-200 ${
                    tab.isActive ? "scale-105 stroke-[2.4]" : "stroke-[1.8]"
                  }`}
                />
                {tab.badge && (
                  <span className="absolute -top-1 -right-2 flex size-4 items-center justify-center rounded-full bg-primary text-[8.5px] font-bold text-primary-foreground shadow-xs animate-pulse">
                    {tab.badge}
                  </span>
                )}
              </div>
              <span className="mt-1 text-[10px] tracking-tight leading-none truncate w-full text-center">
                {tab.label}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
