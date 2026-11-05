import * as React from "react"
import { useSearchParams, Navigate } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { HomeDashboardView } from "@/components/views/HomeDashboardView"
import { ModulesView } from "@/components/views/ModulesView"
import { BossDashboard } from "@/components/dashboards/BossDashboard"

export function HomeScreen() {
  const { role } = useApp()
  const [searchParams] = useSearchParams()
  const currentTab = searchParams.get("tab") || "home"

  // Role-based conversion: If the logged-in email/user is assigned the Boss role,
  // the entire home interface converts directly to BossDashboard without needing a separate URL
  if (role === "boss") {
    if (currentTab === "modules" || currentTab === "operations" || currentTab === "requests") {
      return <ModulesView />
    }
    return <BossDashboard />
  }

  // Site Foreman experience
  switch (currentTab) {
    case "talks":
      return <Navigate to="/modules/toolbox-talk" replace />
    case "checklist":
      return <Navigate to="/modules/daily-checklist" replace />
    case "modules":
    case "safety":
    case "operations":
    case "requests":
      return <ModulesView />
    case "home":
    default:
      return <HomeDashboardView />
  }
}
