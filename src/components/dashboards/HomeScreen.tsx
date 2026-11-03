import * as React from "react"
import { useSearchParams, Navigate } from "react-router-dom"
import { HomeDashboardView } from "@/components/views/HomeDashboardView"
import { ModulesView } from "@/components/views/ModulesView"

export function HomeScreen() {
  const [searchParams] = useSearchParams()
  const currentTab = searchParams.get("tab") || "home"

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
