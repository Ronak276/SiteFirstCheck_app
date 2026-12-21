import { SupervisorRoute } from "./SupervisorRoute"
import * as React from "react"
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { AppProvider, useApp } from "@/context/AppContext"
import { MobileFrame } from "@/components/layout/MobileFrame"
import { HomeScreen } from "@/components/dashboards/HomeScreen"
import { BossDashboard } from "@/components/dashboards/BossDashboard"
import { AdminPortal } from "@/components/dashboards/AdminPortal"
import { SyncQueueScreen } from "@/components/dashboards/SyncQueueScreen"
import { ProfileSettingsScreen } from "@/components/dashboards/ProfileSettingsScreen"
import { SupportDeskScreen } from "@/components/dashboards/SupportDeskScreen"
import { AuthScreen } from "@/components/common/AuthScreen"

// 14 Functional Modules
import { ToolboxTalkModule } from "@/components/modules/ToolboxTalkModule"
import { DailyChecklistModule } from "@/components/modules/DailyChecklistModule"
import { CustomerCOIModule } from "@/components/modules/CustomerCOIModule"
import { SubcontractorCOIModule } from "@/components/modules/SubcontractorCOIModule"
import { AddEquipmentModule } from "@/components/modules/AddEquipmentModule"
import { ClaimAlertModule } from "@/components/modules/ClaimAlertModule"
import { LossControlModule } from "@/components/modules/LossControlModule"
import { ScheduleMeetingModule } from "@/components/modules/ScheduleMeetingModule"
import { ReferralModule } from "@/components/modules/ReferralModule"
import { NearMissModule } from "@/components/modules/NearMissModule"
import { JHAModule } from "@/components/modules/JHAModule"
import { CertificationsModule } from "@/components/modules/CertificationsModule"
import { EquipmentInspectionModule } from "@/components/modules/EquipmentInspectionModule"
import { EmergencyInfoModule } from "@/components/modules/EmergencyInfoModule"
import { FAQKnowledgeModule } from "@/components/modules/FAQKnowledgeModule"
import { WorkerAttendanceCalendarModule } from "@/components/modules/WorkerAttendanceCalendarModule"
import { MyCrewModule } from "@/components/modules/MyCrewModule"
import { MyJobsitesModule } from "@/components/modules/MyJobsitesModule"
import { CompanyContactsModule } from "@/components/modules/CompanyContactsModule"
import { JobsiteSetupModule } from "@/components/modules/JobsiteSetupModule"

import type { UserRole } from "@/types"
import { SupportProvider } from "@/context/SupportContext"
import { CreateTicketSheet } from "@/components/support/CreateTicketSheet"
import { TicketListSheet } from "@/components/support/TicketListSheet"
import { TicketChatSheet } from "@/components/support/TicketChatSheet"
import { SupportFAB } from "@/components/support/SupportFAB"

function ProtectedRoute({ 
  children,
  allowedRoles,
}: { 
  children: React.ReactNode
  allowedRoles?: UserRole[]
}) {
  let appState: any = null
  try {
    appState = useApp()
  } catch {
    appState = null
  }
  const isAuthenticated = appState?.isAuthenticated ?? false
  const isAuthChecking = appState?.isAuthChecking ?? false
  const isOnboardingOpen = appState?.isOnboardingOpen ?? false
  const role = appState?.role ?? "foreman"

  if (isAuthChecking) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-500 border-t-transparent" />
          <p className="text-xs text-muted-foreground font-mono">Restoring session...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated && !isOnboardingOpen) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/" replace />
  }

  if (role === "superintendent") return <SupervisorRoute key={appState.activeJob.id}>{children}</SupervisorRoute>
  return <>{children}</>
}

export function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <SupportProvider>
          <MobileFrame>
          <Routes>
            {/* Main App Dashboard (Protected) */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <HomeScreen />
                </ProtectedRoute>
              }
            />

            {/* Authentication (Login / Sign Up) */}
            <Route path="/login" element={<AuthScreen />} />

            {/* Offline Sync Queue */}
            <Route
              path="/sync"
              element={
                <ProtectedRoute>
                  <SyncQueueScreen />
                </ProtectedRoute>
              }
            />

            {/* Profile & Settings Screen */}

            {/* Dedicated Support Desk Route */}
            <Route
              path="/support"
              element={
                <ProtectedRoute>
                  <SupportDeskScreen />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <ProfileSettingsScreen />
                </ProtectedRoute>
              }
            />

            {/* Management & Admin Portals */}
            <Route
              path="/boss-portal"
              element={<Navigate to="/" replace />}
            />
            <Route
              path="/admin-portal"
              element={
                <ProtectedRoute allowedRoles={["super_admin"]}>
                  <AdminPortal />
                </ProtectedRoute>
              }
            />

            {/* Core Functional Modules with Clean URLs */}
            <Route
              path="/modules/toolbox-talk"
              element={
                <ProtectedRoute>
                  <ToolboxTalkModule />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/daily-checklist"
              element={
                <ProtectedRoute>
                  <DailyChecklistModule />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/jobsite-setup"
              element={
                <ProtectedRoute>
                  <JobsiteSetupModule />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/customer-coi"
              element={
                <ProtectedRoute>
                  <CustomerCOIModule />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/subcontractor-coi"
              element={
                <ProtectedRoute>
                  <SubcontractorCOIModule />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/add-equipment"
              element={
                <ProtectedRoute>
                  <AddEquipmentModule />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/claim-alert"
              element={
                <ProtectedRoute>
                  <ClaimAlertModule />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/loss-control"
              element={
                <ProtectedRoute>
                  <LossControlModule />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/schedule-meeting"
              element={
                <ProtectedRoute>
                  <ScheduleMeetingModule />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/referral"
              element={
                <ProtectedRoute>
                  <ReferralModule />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/near-miss"
              element={
                <ProtectedRoute>
                  <NearMissModule />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/jha"
              element={
                <ProtectedRoute>
                  <JHAModule />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/certifications"
              element={
                <ProtectedRoute>
                  <CertificationsModule />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/equipment-inspection"
              element={
                <ProtectedRoute>
                  <EquipmentInspectionModule />
                </ProtectedRoute>
              }
            />
            <Route
              path="/modules/emergency-info"
                element={
                  <ProtectedRoute>
                    <EmergencyInfoModule />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/modules/faq-knowledge"
                element={
                  <ProtectedRoute>
                    <FAQKnowledgeModule />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/modules/faq"
                element={
                  <ProtectedRoute>
                    <FAQKnowledgeModule />
                  </ProtectedRoute>
                }
            />

            {/* Fallback Redirect */}
                        <Route
                path="/modules/worker-attendance"
                element={
                  <ProtectedRoute>
                    <WorkerAttendanceCalendarModule />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/modules/attendance"
                element={
                  <ProtectedRoute>
                    <WorkerAttendanceCalendarModule />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/modules/my-crew"
                element={
                  <ProtectedRoute>
                    <MyCrewModule />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/modules/my-jobsites"
                element={
                  <ProtectedRoute>
                    <MyJobsitesModule />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/modules/company-contacts"
                element={
                  <ProtectedRoute>
                    <CompanyContactsModule />
                  </ProtectedRoute>
                }
              />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </MobileFrame>
        </SupportProvider>
      </AppProvider>
    </BrowserRouter>
  )
}

export default App


