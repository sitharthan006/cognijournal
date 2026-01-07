"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { MobileShell } from "@/components/shared/mobile-shell"
import { useApp, type NicheType, NICHE_THEMES } from "@/lib/app-context"
import { Button } from "@/components/ui/button"
import { Target, Heart, Sparkles, Check } from "lucide-react"

const niches = [
  {
    id: "productivity" as NicheType,
    icon: Target,
    title: "Structural Optimization",
    description: "Systemic triage of time, energy, and priority vectors for maximum output",
    features: ["Cycle-time reduction", "Resource allocation", "Milestone tracking"],
  },
  {
    id: "wellness" as NicheType,
    icon: Heart,
    title: "Resilience & Homeostasis",
    description: "Bio-mechanical stabilization and cognitive entropy reduction",
    features: ["Neurological resets", "Stress triage", "Recovery sync"],
  },
  {
    id: "creativity" as NicheType,
    icon: Sparkles,
    title: "Generative Logic",
    description: "Architectural deconstruction and lateral synthesis for innovation",
    features: ["Ideation protocols", "Pattern discovery", "Structural bypass"],
  },
]

export default function NichesPage() {
  const router = useRouter()
  const { updatePreferences } = useApp()
  const [selected, setSelected] = useState<NicheType[]>([])

  const toggleNiche = (niche: NicheType) => {
    setSelected((prev) => (prev.includes(niche) ? prev.filter((n) => n !== niche) : [...prev, niche]))
  }

  const handleContinue = () => {
    updatePreferences({ selectedNiches: selected })
    router.push("/onboarding/mentors")
  }

  return (
    <MobileShell>
      <div className="min-h-full flex flex-col px-6 pt-8 pb-20">
        {/* Header */}
        <motion.div initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mb-6">
          <p className="text-sm text-muted-foreground mb-1">Step 1 of 3</p>
          <h1 className="text-2xl font-semibold text-foreground">Initialize Domain Layers</h1>
          <p className="text-muted-foreground mt-1">Select the operational clusters you wish to optimize</p>
        </motion.div>

        {/* Niche Cards */}
        <div className="flex-1 flex flex-col gap-4">
          {niches.map((niche, i) => {
            const isSelected = selected.includes(niche.id)
            const theme = NICHE_THEMES[niche.id]
            const Icon = niche.icon

            return (
              <motion.button
                key={niche.id}
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: i * 0.1 }}
                onClick={() => toggleNiche(niche.id)}
                className={`relative text-left p-5 rounded-2xl border-2 transition-all ${isSelected ? "border-current shadow-lg" : "border-transparent bg-secondary"
                  }`}
                style={{
                  borderColor: isSelected ? theme.primary : undefined,
                  backgroundColor: isSelected ? theme.accent : undefined,
                }}
              >
                {/* Selection indicator */}
                {isSelected && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute top-4 right-4 w-6 h-6 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: theme.primary }}
                  >
                    <Check size={14} className="text-white" />
                  </motion.div>
                )}

                <div className="flex items-start gap-4">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: isSelected ? theme.primary : "#e5e5e5" }}
                  >
                    <Icon size={24} className={isSelected ? "text-white" : "text-muted-foreground"} />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground mb-1">{niche.title}</h3>
                    <p className="text-sm text-muted-foreground mb-3">{niche.description}</p>
                    <div className="flex flex-wrap gap-2">
                      {niche.features.map((feature) => (
                        <span
                          key={feature}
                          className="text-xs px-2 py-0.5 rounded-full bg-white/50 text-muted-foreground"
                        >
                          {feature}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.button>
            )
          })}
        </div>

        {/* Continue Button */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="pt-4"
        >
          <Button onClick={handleContinue} disabled={selected.length === 0} className="w-full h-12 text-base">
            Continue ({selected.length} Layer{selected.length !== 1 ? "s" : ""} Active)
          </Button>
        </motion.div>
      </div>
    </MobileShell>
  )
}
