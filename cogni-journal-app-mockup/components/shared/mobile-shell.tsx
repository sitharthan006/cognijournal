"use client"

import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

interface MobileShellProps {
  children: ReactNode
  className?: string
  hideStatusBar?: boolean
  bgGradient?: string
}

export function MobileShell({ children, className, hideStatusBar = false, bgGradient }: MobileShellProps) {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-neutral-50 dark:bg-neutral-950 p-4 transition-colors duration-500">
      <div
        className={cn(
          "relative w-full max-w-[390px] h-[844px] bg-background rounded-[44px] shadow-2xl overflow-hidden",
          "border-[12px] border-neutral-900 dark:border-neutral-800",
          className,
        )}
        style={bgGradient ? { background: bgGradient } : undefined}
      >
        {/* Status bar */}
        {!hideStatusBar && (
          <div className="absolute top-0 left-0 right-0 h-10 flex items-center justify-between px-10 z-50 pointer-events-none">
            <span className="text-[12px] font-bold text-foreground">9:41</span>
            <div className="flex items-center gap-1.5 pt-0.5">
              <div className="flex gap-0.5">
                <div className="w-0.5 h-1.5 bg-foreground rounded-full opacity-40" />
                <div className="w-0.5 h-2 bg-foreground rounded-full opacity-40" />
                <div className="w-0.5 h-2.5 bg-foreground rounded-full" />
              </div>
              <div className="w-[18px] h-[9px] border border-foreground/30 rounded-[2px] relative">
                <div className="h-full bg-foreground rounded-[1px] m-[1px] w-[12px]" />
                <div className="absolute -right-[3px] top-1/2 -translate-y-1/2 w-[2px] h-[3px] bg-foreground/30 rounded-r-sm" />
              </div>
            </div>
          </div>
        )}
        {/* Dynamic Island */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-28 h-7 bg-neutral-900 dark:bg-black rounded-full z-50 shadow-inner" />
        {/* Content */}
        <div className={cn("h-full overflow-auto", !hideStatusBar && "pt-10")}>{children}</div>
        {/* Home indicator */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-32 h-1 bg-neutral-900/20 dark:bg-white/20 rounded-full pointer-events-none" />
      </div>
    </div>
  )
}
