import { useApp } from "@/context/AppContext"
import {
  ClipboardCheck,
  AlertOctagon,
  FileSpreadsheet,
  Building,
  RefreshCw,
  LayoutDashboard,
} from "lucide-react"

export function NativeTabBar() {
  const { activeTab, setActiveTab, t, role, pendingCount } = useApp()

  const tabs = [
    {
      id: "today",
      label: t.navToday,
      icon: ClipboardCheck,
    },
    {
      id: "report",
      label: t.navReport,
      icon: AlertOctagon,
    },
    {
      id: "request",
      label: t.navRequest,
      icon: FileSpreadsheet,
    },
    {
      id: "company",
      label: t.navCompany,
      icon: Building,
    },
    {
      id: "sync",
      label: t.navSync,
      icon: RefreshCw,
      badge: pendingCount > 0 ? pendingCount : null,
    },
  ]

  // If Boss or Admin, add management quick tab
  if (role === "boss" || role === "super_admin") {
    tabs.push({
      id: "admin_portal",
      label: role === "boss" ? "Boss Portal" : "Admin Hub",
      icon: LayoutDashboard,
      badge: null,
    })
  }

  return (
    <nav className="shrink-0 z-30 w-full border-t border-border/70 bg-background/95 backdrop-blur-md px-1.5 py-1.5 shadow-lg safe-area-bottom">
      <div className="flex items-center justify-around gap-0.5 w-full max-w-lg mx-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex flex-1 min-w-0 flex-col items-center justify-center py-1 px-0.5 transition-all rounded-xl active:scale-95 ${
                isActive
                  ? "text-primary font-bold"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
              }`}
            >
              <div className="relative shrink-0">
                <Icon
                  className={`size-4.5 transition-transform duration-200 ${
                    isActive ? "scale-110 stroke-[2.4]" : "stroke-[1.7]"
                  }`}
                />
                {tab.badge && (
                  <span className="absolute -top-1 -right-2 flex size-3.5 items-center justify-center rounded-full bg-primary text-[8px] font-bold text-primary-foreground shadow-xs animate-pulse">
                    {tab.badge}
                  </span>
                )}
              </div>
              <span className="mt-0.5 text-[9.5px] tracking-tight leading-none truncate w-full text-center">
                {tab.label}
              </span>
              {isActive && (
                <span className="absolute bottom-0 h-0.5 w-5 rounded-full bg-primary animate-in zoom-in-75 duration-200" />
              )}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
