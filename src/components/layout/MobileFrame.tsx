import * as React from "react"
import { NativeHeader } from "./NativeHeader"
import { NativeTabBar } from "./NativeTabBar"
import { JobSelectorSheet } from "@/components/common/JobSelectorSheet"
import { VoiceInputModal } from "@/components/common/VoiceInputModal"
import { EmailDispatchModal } from "@/components/common/EmailDispatchModal"

export function MobileFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen w-full bg-background text-foreground flex flex-col justify-between font-sans selection:bg-primary/20">
      <div className="w-full max-w-2xl mx-auto flex-1 flex flex-col min-h-screen bg-background border-x border-border/30 shadow-xs relative">
        {/* Global Native App Header */}
        <NativeHeader />

        {/* App Main Body View */}
        <main className="flex-1 overflow-y-auto bg-background/50 pb-8 relative">
          {children}
        </main>

        {/* Global Bottom Tab Bar */}
        <NativeTabBar />
      </div>

      {/* Global Modals & Sheets */}
      <JobSelectorSheet />
      <VoiceInputModal />
      <EmailDispatchModal />
    </div>
  )
}
