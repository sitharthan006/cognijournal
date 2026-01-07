"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { MobileShell } from "@/components/shared/mobile-shell"
import { useAuth } from "@/lib/auth-context"
import { useApp } from "@/lib/app-context"

export default function SplashPage() {
  const router = useRouter()
  const [phase, setPhase] = useState<"logo" | "tagline" | "exit">("logo")

  const { user, loading: authLoading } = useAuth()
  const { state } = useApp()

  useEffect(() => {
    if (authLoading) return

    const timer1 = setTimeout(() => setPhase("tagline"), 1200)
    const timer2 = setTimeout(() => setPhase("exit"), 2800)

    const timer3 = setTimeout(() => {
      if (user) {
        if (state.isOnboarded) {
          router.push("/home")
        } else {
          router.push("/onboarding/hook")
        }
      } else {
        router.push("/login")
      }
    }, 3500)

    return () => {
      clearTimeout(timer1)
      clearTimeout(timer2)
      clearTimeout(timer3)
    }
  }, [router, user, authLoading, state.isOnboarded])

  return (
    <MobileShell hideStatusBar bgGradient="linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%)">
      <div className="h-full flex flex-col items-center justify-center px-8">
        <AnimatePresence mode="wait">
          {phase !== "exit" && (
            <motion.div
              key="content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex flex-col items-center"
            >
              {/* Logo */}
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="relative mb-6"
              >
                {/* Ethereal glow */}
                <div className="absolute inset-0 blur-3xl bg-gradient-to-br from-blue-500/30 via-purple-500/20 to-amber-500/30 rounded-full scale-150" />
                {/* Logo mark */}
                <div className="relative w-24 h-24 rounded-3xl bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center border border-slate-700/50 shadow-2xl">
                  <svg viewBox="0 0 48 48" className="w-14 h-14" fill="none">
                    {/* Brain/journal hybrid icon */}
                    <path
                      d="M24 4C13 4 6 12 6 22c0 8 5 14 12 17v5l6-4 6 4v-5c7-3 12-9 12-17 0-10-7-18-18-18z"
                      className="fill-slate-600 stroke-slate-400"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M18 18h12M18 24h8M18 30h10"
                      className="stroke-blue-400"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <circle cx="32" cy="14" r="3" className="fill-amber-400/80" />
                    <circle cx="36" cy="22" r="2" className="fill-purple-400/60" />
                  </svg>
                </div>
              </motion.div>

              {/* Brand name */}
              <motion.h1
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3, duration: 0.5 }}
                className="text-3xl font-light tracking-wide text-white mb-2"
              >
                Cogni<span className="font-semibold">Journal</span>
              </motion.h1>

              {/* Tagline */}
              <AnimatePresence>
                {phase === "tagline" && (
                  <motion.p
                    initial={{ y: 10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5 }}
                    className="text-slate-400 text-sm text-center max-w-[200px]"
                  >
                    Advanced Cognitive Synthesis
                  </motion.p>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MobileShell>
  )
}
