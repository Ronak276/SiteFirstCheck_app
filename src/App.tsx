import * as React from "react"
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { AppProvider } from "@/context/AppContext"
import { MobileFrame } from "@/components/layout/MobileFrame"
import { HomeScreen } from "@/components/dashboards/HomeScreen"
import { BossDashboard } from "@/components/dashboards/BossDashboard"
import { AdminPortal } from "@/components/dashboards/AdminPortal"
import { SyncQueueScreen } from "@/components/dashboards/SyncQueueScreen"
import { ProfileSettingsScreen } from "@/components/dashboards/ProfileSettingsScreen"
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

export function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <MobileFrame>
          <Routes>
            {/* Main App Dashboard */}
            <Route path="/" element={<HomeScreen />} />

            {/* Authentication (Login / Sign Up) */}
            <Route path="/login" element={<AuthScreen />} />

            {/* Offline Sync Queue */}
            <Route path="/sync" element={<SyncQueueScreen />} />

            {/* Profile & Settings Screen */}
            <Route path="/settings" element={<ProfileSettingsScreen />} />

            {/* Management & Admin Portals */}
            <Route path="/boss-portal" element={<BossDashboard />} />
            <Route path="/admin-portal" element={<AdminPortal />} />

            {/* 14 Core Functional Modules with Clean URLs */}
            <Route path="/modules/toolbox-talk" element={<ToolboxTalkModule />} />
            <Route path="/modules/daily-checklist" element={<DailyChecklistModule />} />
            <Route path="/modules/customer-coi" element={<CustomerCOIModule />} />
            <Route path="/modules/subcontractor-coi" element={<SubcontractorCOIModule />} />
            <Route path="/modules/add-equipment" element={<AddEquipmentModule />} />
            <Route path="/modules/claim-alert" element={<ClaimAlertModule />} />
            <Route path="/modules/loss-control" element={<LossControlModule />} />
            <Route path="/modules/schedule-meeting" element={<ScheduleMeetingModule />} />
            <Route path="/modules/referral" element={<ReferralModule />} />
            <Route path="/modules/near-miss" element={<NearMissModule />} />
            <Route path="/modules/jha" element={<JHAModule />} />
            <Route path="/modules/certifications" element={<CertificationsModule />} />
            <Route path="/modules/equipment-inspection" element={<EquipmentInspectionModule />} />
            <Route path="/modules/emergency-info" element={<EmergencyInfoModule />} />

            {/* Fallback Redirect */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </MobileFrame>
      </AppProvider>
    </BrowserRouter>
  )
}

export default App
