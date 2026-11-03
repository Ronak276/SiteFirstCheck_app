import * as React from "react"
import { useSearchParams } from "react-router-dom"
import { HomeDashboardView } from "@/components/views/HomeDashboardView"
import { ModulesView } from "@/components/views/ModulesView"
import { TalksView } from "@/components/views/TalksView"

export function HomeScreen() {
  const [searchParams] = useSearchParams()
  const currentTab = searchParams.get("tab") || "home"

  switch (currentTab) {
    case "talks":
      return <TalksView />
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
