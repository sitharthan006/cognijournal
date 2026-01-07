"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { MobileShell } from "@/components/shared/mobile-shell"
import { useApp } from "@/lib/app-context"
import { Button } from "@/components/ui/button"
import { AIThinkingIndicator } from "@/components/shared/ai-thinking-indicator"

const moods = [
  { emoji: "😊", label: "Great", color: "#22c55e" },
  { emoji: "😌", label: "Calm", color: "#3b82f6" },
  { emoji: "😔", label: "Low", color: "#6b7280" },
  { emoji: "😰", label: "Anxious", color: "#f59e0b" },
  { emoji: "🤔", label: "Reflective", color: "#8b5cf6" },
]

const aiResponses: Record<string, string> = {
  Great: "Signal Detected: High-performance baseline confirmed. Optimizing for maximum output.",
  Calm: "Signal Detected: Optimal homeostasis achieved. System ready for deep-layer processing.",
  Low: "Signal Detected: Energy deficit identified. Initiating resource conservation protocols.",
  Anxious: "Signal Detected: High entropy surge. Executing rational triage and stabilization.",
  Reflective: "Signal Detected: Pattern recognition active. Preparing for structural deconstruction.",
}

export default function HookPage() {
  const router = useRouter()
  const { setCurrentMood } = useApp()
  const [selectedMood, setSelectedMood] = useState<string | null>(null)
  const [phase, setPhase] = useState<"greeting" | "mood" | "response">("greeting")
  const [isThinking, setIsThinking] = useState(false)

  const handleMoodSelect = (mood: string) => {
    setSelectedMood(mood)
    setCurrentMood(mood)
    setIsThinking(true)

    // Simulate AI processing
    setTimeout(() => {
      setIsThinking(false)
      setPhase("response")
    }, 1500)
  }

  const handleContinue = () => {
    router.push("/onboarding/niches")
  }

  return (
    <MobileShell>
      <div className="h-full flex flex-col px-6 pt-8 pb-20 bg-gradient-to-b from-slate-50 to-white">
        <AnimatePresence mode="wait">
          {phase === "greeting" && (
            <motion.div
              key="greeting"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex-1 flex flex-col justify-center"
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center mb-6 shadow-lg"
              >
                <span className="text-2xl">✨</span>
              </motion.div>

              <motion.h1
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="text-2xl font-semibold text-foreground mb-3"
              >
                Synthetic Intelligence Initialized
              </motion.h1>

              <motion.p
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="text-muted-foreground leading-relaxed mb-8"
              >
                CogniJournal is now online. I am your Master Analytical Engine. Together, we will optimize your cognitive architecture for absolute performance.
              </motion.p>

              <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.6 }}>
                <Button onClick={() => setPhase("mood")} className="w-full h-12 text-base">
                  Commence Analysis
                </Button>
              </motion.div>
            </motion.div>
          )}

          {phase === "mood" && (
            <motion.div
              key="mood"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col pt-8"
            >
              <motion.p
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="text-lg text-foreground mb-2"
              >
                How are you feeling right now?
              </motion.p>
              <motion.p
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.1 }}
                className="text-sm text-muted-foreground mb-8"
              >
                This helps me calibrate my logic-layers to your current neurological state.
              </motion.p>

              <div className="grid grid-cols-3 gap-3">
                {moods.map((mood, i) => (
                  <motion.button
                    key={mood.label}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.2 + i * 0.05 }}
                    onClick={() => handleMoodSelect(mood.label)}
                    disabled={isThinking}
                    className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all ${selectedMood === mood.label
                        ? "border-primary bg-primary/5"
                        : "border-transparent bg-secondary hover:bg-secondary/80"
                      }`}
                  >
                    <span className="text-3xl">{mood.emoji}</span>
                    <span className="text-xs font-medium text-muted-foreground">{mood.label}</span>
                  </motion.button>
                ))}
              </div>

              {isThinking && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-8">
                  <AIThinkingIndicator message="Understanding..." />
                </motion.div>
              )}
            </motion.div>
          )}

          {phase === "response" && selectedMood && (
            <motion.div
              key="response"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex-1 flex flex-col pt-8"
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl p-5 mb-6 border border-blue-100"
              >
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center flex-shrink-0">
                    <span className="text-white text-[10px] font-bold">CORE</span>
                  </div>
                  <p className="text-foreground leading-relaxed pt-1">{aiResponses[selectedMood]}</p>
                </div>
              </motion.div>

              <motion.p
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="text-muted-foreground text-sm mb-8"
              >
                Now, let's configure your domain layers to optimize specific operational clusters.
              </motion.p>

              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="mt-auto"
              >
                <Button onClick={handleContinue} className="w-full h-12 text-base">
                  Configure Domain Layers
                </Button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MobileShell>
  )
}
