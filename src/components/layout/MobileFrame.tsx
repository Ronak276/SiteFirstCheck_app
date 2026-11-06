import * as React from "react"
import { useLocation } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { NativeHeader } from "./NativeHeader"
import { NativeTabBar } from "./NativeTabBar"
import { JobSelectorSheet } from "@/components/common/JobSelectorSheet"
import { VoiceInputModal } from "@/components/common/VoiceInputModal"
import { EmailDispatchModal } from "@/components/common/EmailDispatchModal"
import { SplashScreen } from "@/components/common/SplashScreen"
import { OnboardingScreen } from "@/components/common/OnboardingScreen"
import { GsapPageTransition } from "./GsapPageTransition"

export function MobileFrame({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const mainRef = React.useRef<HTMLElement>(null)
  
  // Safely retrieve App Context (guards against HMR / early hydration race conditions)
  let appState: any = null
  try {
    appState = useApp()
  } catch {
    appState = null
  }

  const isSplashShowing = appState?.isSplashShowing ?? false
  const finishSplash = appState?.finishSplash ?? (() => {})
  const isOnboardingOpen = appState?.isOnboardingOpen ?? false
  const completeOnboarding = appState?.completeOnboarding ?? (() => {})

  const isLoginPage = location.pathname === "/login"

  // Immediately scroll to the top of the view on any tab, menu, or module navigation
  React.useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTo({ top: 0, left: 0, behavior: "instant" })
    }
    window.scrollTo(0, 0)
  }, [location.pathname, location.search])

  return (
    <div className="fixed inset-0 h-[100dvh] w-full max-w-full bg-background text-foreground flex flex-col justify-between font-sans selection:bg-primary/20 overflow-hidden">
      <div className="w-full max-w-2xl md:max-w-4xl lg:max-w-6xl mx-auto flex-1 flex flex-col h-full max-h-[100dvh] bg-background border-x border-border/30 shadow-xs relative overflow-hidden">
        {/* Global Native App Header - Fixed Top (hidden on login) */}
        {!isLoginPage && <NativeHeader />}

        {/* App Main Body View - Scrollable Inner Content with Top Alignment */}
        <main
          ref={mainRef}
          className={`flex-1 min-h-0 overflow-y-auto overflow-x-hidden bg-background/50 relative w-full overscroll-contain ${
            isLoginPage ? "p-0" : "pb-1"
          }`}
        >
          <GsapPageTransition
            transitionKey={location.pathname + location.search}
            className="min-h-full flex flex-col w-full"
          >
            {children}
          </GsapPageTransition>
        </main>

        {/* Global Bottom Tab Bar - Permanently Fixed Bottom (hidden on login) */}
        {!isLoginPage && <NativeTabBar />}
      </div>

      {/* Global Modals & Sheets */}
      {appState && (
        <>
          <JobSelectorSheet />
          <VoiceInputModal />
          <EmailDispatchModal />
        </>
      )}

      {/* Onboarding Tour Screen (z-40) - mounted immediately behind Splash (z-50) with zero flicker */}
      {isOnboardingOpen && (
        <OnboardingScreen onComplete={completeOnboarding} />
      )}

      {/* Splash Screen (z-50) - smoothly fades out directly revealing Onboarding or Main App */}
      {isSplashShowing && <SplashScreen onFinish={finishSplash} />}
    </div>
  )
}
