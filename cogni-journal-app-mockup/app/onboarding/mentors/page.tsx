"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { MobileShell } from "@/components/shared/mobile-shell"
import { useApp, AI_AGENTS } from "@/lib/app-context"
import { AIAgentAvatar } from "@/components/shared/mentor-avatar"
import { NicheBadge } from "@/components/shared/niche-badge"
import { Button } from "@/components/ui/button"
import { Check, Cpu, ChevronLeft, ChevronRight } from "lucide-react"

export default function AIAgentsOnboardingPage() {
  const router = useRouter()
  const { state, updatePreferences, setOnboarded } = useApp()
  const [selected, setSelected] = useState<string[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)

  // Filter agents by selected niches
  const availableAgents = AI_AGENTS.filter((m) => state.userPreferences.selectedNiches.includes(m.niche))

  const currentAgent = availableAgents[currentIndex]

  const toggleAgent = (agentId: string) => {
    setSelected((prev) => (prev.includes(agentId) ? prev.filter((id) => id !== agentId) : [...prev, agentId]))
  }

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? availableAgents.length - 1 : prev - 1))
  }

  const handleNext = () => {
    setCurrentIndex((prev) => (prev === availableAgents.length - 1 ? 0 : prev + 1))
  }

  const handleContinue = () => {
    updatePreferences({
      activeAIAgents: selected,
      primaryAgent: selected[0] || null,
    })
    // Mark as onboarded since this is now the end of the flow
    setOnboarded(true)
    router.push("/home")
  }

  if (!currentAgent) {
    return null
  }

  return (
    <MobileShell>
      <div className="h-full flex flex-col px-6 pt-8 pb-20">
        {/* Header */}
        <motion.div initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mb-6">
          <p className="text-sm text-muted-foreground mb-1">Step 2 of 3</p>
          <h1 className="text-2xl font-semibold text-foreground">Deploy AI Agents</h1>
          <p className="text-muted-foreground mt-1">Select the specialized logic units for your profile</p>
        </motion.div>

        {/* Mentor Carousel */}
        <div className="flex-1 flex flex-col items-center justify-center">
          <div className="relative w-full">
            {/* Navigation arrows */}
            <button
              onClick={handlePrev}
              className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white shadow-lg flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={handleNext}
              className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white shadow-lg flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
            >
              <ChevronRight size={20} />
            </button>

            {/* Agent Card */}
            <AnimatePresence mode="wait">
              <motion.div
                key={currentAgent.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="mx-12"
              >
                <div
                  className="relative p-6 rounded-3xl border-2 transition-all"
                  style={{
                    borderColor: selected.includes(currentAgent.id) ? currentAgent.color : "transparent",
                    backgroundColor: selected.includes(currentAgent.id) ? currentAgent.accentColor : "#f5f5f5",
                  }}
                >
                  {/* Selection indicator */}
                  {selected.includes(currentAgent.id) && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute top-4 right-4 w-7 h-7 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: currentAgent.color }}
                    >
                      <Check size={16} className="text-white" />
                    </motion.div>
                  )}

                  <div className="flex flex-col items-center text-center">
                    <AIAgentAvatar
                      src={currentAgent.avatar}
                      name={currentAgent.name}
                      color={currentAgent.color}
                      size="xl"
                      showRing={selected.includes(currentAgent.id)}
                    />

                    <h3 className="text-xl font-semibold mt-4 mb-1">{currentAgent.name}</h3>

                    <NicheBadge niche={currentAgent.niche} size="sm" />

                    <p className="text-muted-foreground text-sm mt-3 mb-4">{currentAgent.tagline}</p>

                    {/* Tech spec */}
                    <div className="w-full p-4 rounded-xl mb-4" style={{ backgroundColor: "rgba(255,255,255,0.7)" }}>
                      <div className="flex items-center gap-2 mb-2">
                        <Cpu size={14} className="text-muted-foreground" />
                        <span className="text-xs text-muted-foreground uppercase tracking-wide">Technical Spec</span>
                      </div>
                      <p className="text-sm font-medium italic text-foreground">"{currentAgent.technicalSpec}"</p>
                    </div>

                    <p className="text-xs text-muted-foreground">Logic: {currentAgent.logicFramework}</p>
                  </div>
                </div>

                {/* Select button */}
                <Button
                  onClick={() => toggleAgent(currentAgent.id)}
                  variant={selected.includes(currentAgent.id) ? "default" : "outline"}
                  className="w-full mt-4 h-11"
                  style={selected.includes(currentAgent.id) ? { backgroundColor: currentAgent.color } : undefined}
                >
                  {selected.includes(currentAgent.id) ? "Active" : "Deploy Agent"}
                </Button>
              </motion.div>
            </AnimatePresence>

            {/* Dots indicator */}
            <div className="flex justify-center gap-2 mt-6">
              {availableAgents.map((agent, i) => (
                <button
                  key={agent.id}
                  onClick={() => setCurrentIndex(i)}
                  className={`w-2 h-2 rounded-full transition-all ${i === currentIndex
                    ? "w-6 bg-primary"
                    : selected.includes(agent.id)
                      ? "bg-primary/50"
                      : "bg-muted-foreground/30"
                    }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Continue Button */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="pt-4"
        >
          <Button onClick={handleContinue} disabled={selected.length === 0} className="w-full h-12 text-base">
            Continue ({selected.length} agent{selected.length !== 1 ? "s" : ""})
          </Button>
        </motion.div>
      </div>
    </MobileShell>
  )
}
