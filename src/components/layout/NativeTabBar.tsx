import { useNavigate, useLocation } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import {
  Shield,
  MessageSquare,
  FileSpreadsheet,
  LayoutGrid,
  RefreshCw,
  LayoutDashboard,
  Users,
} from "lucide-react"

export function NativeTabBar() {
  const navigate = useNavigate()
  const location = useLocation()
  const { activeTab, setActiveTab, t, role, pendingCount } = useApp()

  // 1. If user is a BOSS / CONTRACTOR:
  if (role === "boss") {
    const bossTabs = [
      {
        id: "crew_management",
        label: "Crew Roster",
        icon: Users,
      },
      {
        id: "safety",
        label: "Field View",
        icon: Shield,
      },
      {
        id: "talks",
        label: t.navTalks,
        icon: MessageSquare,
      },
      {
        id: "requests",
        label: t.navRequests,
        icon: FileSpreadsheet,
      },
      {
        id: "operations",
        label: t.navOperations,
        icon: LayoutGrid,
      },
    ]

    const isBossPortal = location.pathname === "/boss-portal"

    return (
      <nav className="shrink-0 z-30 w-full border-t border-border/60 bg-background/95 backdrop-blur-md px-2 pt-2 pb-2.5 shadow-lg safe-area-bottom">
        <div className="flex items-center justify-around gap-1 w-full max-w-lg mx-auto">
          {bossTabs.map((tab) => {
            const Icon = tab.icon
            const isActive =
              tab.id === "crew_management"
                ? isBossPortal
                : tab.id === "safety"
                ? location.pathname === "/" && (activeTab === "safety" || !activeTab)
                : tab.id === "talks"
                ? location.pathname === "/" && activeTab === "talks"
                : tab.id === "requests"
                ? location.pathname === "/" && activeTab === "requests"
                : tab.id === "operations"
                ? location.pathname === "/" && activeTab === "operations"
                : false

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  if (tab.id === "crew_management") {
                    navigate("/boss-portal?tab=crew")
                  } else if (tab.id === "safety") {
                    navigate("/?tab=safety")
                  } else if (tab.id === "talks") {
                    navigate("/?tab=talks")
                  } else if (tab.id === "requests") {
                    navigate("/?tab=requests")
                  } else if (tab.id === "operations") {
                    navigate("/?tab=operations")
                  } else {
                    setActiveTab(tab.id)
                  }
                }}
                className={`relative flex flex-1 min-w-0 flex-col items-center justify-center py-1.5 px-1 transition-all rounded-2xl active:scale-95 cursor-pointer ${
                  isActive
                    ? "text-primary font-bold bg-primary/10 shadow-2xs"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/40 font-medium"
                }`}
              >
                <Icon
                  className={`size-5 transition-transform duration-200 ${
                    isActive ? "scale-105 stroke-[2.4]" : "stroke-[1.8]"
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

  // 2. If user is FOREMAN (Field Worker):
  // Complete field mobile tabs preserved intact!
  const foremanTabs = [
    {
      id: "safety",
      label: t.navSafety,
      icon: Shield,
    },
    {
      id: "talks",
      label: t.navTalks,
      icon: MessageSquare,
    },
    {
      id: "requests",
      label: t.navRequests,
      icon: FileSpreadsheet,
    },
    {
      id: "operations",
      label: t.navOperations,
      icon: LayoutGrid,
    },
    {
      id: "sync",
      label: t.navSync,
      icon: RefreshCw,
      badge: pendingCount > 0 ? pendingCount : null,
    },
  ]

  return (
    <nav className="shrink-0 z-30 w-full border-t border-border/60 bg-background/95 backdrop-blur-md px-2 pt-2 pb-2.5 shadow-lg safe-area-bottom">
      <div className="flex items-center justify-around gap-1 w-full max-w-lg mx-auto">
        {foremanTabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex flex-1 min-w-0 flex-col items-center justify-center py-1.5 px-1 transition-all rounded-2xl active:scale-95 cursor-pointer ${
                isActive
                  ? "text-primary font-bold bg-primary/10 shadow-2xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/40 font-medium"
              }`}
            >
              <div className="relative shrink-0">
                <Icon
                  className={`size-5 transition-transform duration-200 ${
                    isActive ? "scale-105 stroke-[2.4]" : "stroke-[1.8]"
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
