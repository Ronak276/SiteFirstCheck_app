import * as React from "react"
import { useSupport } from "@/context/SupportContext"
import { useApp } from "@/context/AppContext"
import { LifeBuoy } from "lucide-react"

export function SupportFAB() {
  const { openListSheet, unreadCount } = useSupport()
  const { role } = useApp()

  // Always show on mobile screens for quick 1-tap support access
  return (
    <div className="fixed bottom-20 right-4 z-40 sm:bottom-20 sm:right-6">
      <button
        type="button"
        onClick={openListSheet}
        aria-label="Open Field Support Desk"
        className="group relative flex items-center gap-2 pl-3.5 pr-4 py-2.5 rounded-full bg-slate-900 text-white shadow-xl hover:bg-slate-800 active:scale-95 transition-all border border-slate-700/80 cursor-pointer dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90"
      >
        <div className="relative flex items-center justify-center">
          <LifeBuoy className="size-4.5 transition-transform group-hover:rotate-45 duration-300" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex size-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex rounded-full size-2.5 bg-rose-500" />
            </span>
          )}
        </div>

        <span className="text-xs font-bold tracking-tight">
          {role === "boss" ? "Support Desk" : "Need Help?"}
        </span>

        {unreadCount > 0 && (
          <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-mono font-black bg-rose-600 text-white">
            {unreadCount}
          </span>
        )}
      </button>
    </div>
  )
}
