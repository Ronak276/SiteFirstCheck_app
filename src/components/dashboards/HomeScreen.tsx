import * as React from "react"
import { useSearchParams } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { HomeDashboardView } from "@/components/views/HomeDashboardView"
import { SafetyView } from "@/components/views/SafetyView"
import { TalksView } from "@/components/views/TalksView"
import { RequestsView } from "@/components/views/RequestsView"
import { OperationsView } from "@/components/views/OperationsView"

export function HomeScreen() {
  const [searchParams] = useSearchParams()
  const currentTab = searchParams.get("tab") || "home"

  switch (currentTab) {
    case "talks":
      return <TalksView />
    case "requests":
    case "request":
      return <RequestsView />
    case "operations":
    case "company":
      return <OperationsView />
    case "safety":
    case "today":
      return <SafetyView />
    case "home":
    default:
      return <HomeDashboardView />
  }
}
