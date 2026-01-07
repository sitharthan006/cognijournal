"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { MobileShell } from "@/components/shared/mobile-shell"
import { BottomNav } from "@/components/shared/bottom-nav"
import { useApp, AI_AGENTS, NICHE_THEMES } from "@/lib/app-context"
import { MentorAvatar } from "@/components/shared/mentor-avatar"
import { AIThinkingIndicator } from "@/components/shared/ai-thinking-indicator"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Zap, Sparkles, GripVertical } from "lucide-react"

interface Task {
  id: string
  title: string
  energy: "low" | "medium" | "high"
  impact: "low" | "medium" | "high"
  quadrant: number
}

// Energy/Impact Matrix quadrants
const quadrants = [
  { id: 1, label: "Do First", color: "#22c55e", description: "High impact, matches energy" },
  { id: 2, label: "Schedule", color: "#3b82f6", description: "High impact, needs energy" },
  { id: 3, label: "Delegate", color: "#f59e0b", description: "Low impact, easy wins" },
  { id: 4, label: "Eliminate", color: "#ef4444", description: "Low impact, energy drain" },
]

export default function ProductivityNichePage() {
  const router = useRouter()
  const { state, setCurrentNiche } = useApp()
  const theme = NICHE_THEMES.productivity
  const [energyLevel, setEnergyLevel] = useState<"low" | "medium" | "high">("medium")
  const [isGenerating, setIsGenerating] = useState(false)
  const [tasks, setTasks] = useState<Task[]>([
    { id: "1", title: "Review quarterly goals", energy: "high", impact: "high", quadrant: 1 },
    { id: "2", title: "Email responses", energy: "low", impact: "medium", quadrant: 3 },
    { id: "3", title: "Strategy document", energy: "high", impact: "high", quadrant: 2 },
  ])
  const [newTaskInput, setNewTaskInput] = useState("")

  const productivityAgents = AI_AGENTS.filter((m) => m.niche === "productivity")
  const primaryAgent = productivityAgents[0]

  // Set current niche on mount
  useEffect(() => {
    setCurrentNiche("productivity")
  }, [setCurrentNiche])

  const handleGenerateTasks = async () => {
    setIsGenerating(true)
    // Simulate AI task generation
    await new Promise((resolve) => setTimeout(resolve, 2000))
    setTasks((prev) => [
      ...prev,
      {
        id: `${Date.now()}`,
        title: "Deep work block: Project analysis",
        energy: energyLevel,
        impact: "high",
        quadrant: energyLevel === "high" ? 1 : 2,
      },
    ])
    setIsGenerating(false)
  }

  const getQuadrantTasks = (quadrant: number) => tasks.filter((t) => t.quadrant === quadrant)

  return (
    <MobileShell>
      <div className="h-full flex flex-col pb-24">
        {/* Header */}
        <div className="px-4 pt-4 pb-6" style={{ backgroundColor: theme.bg }}>
          <div className="flex items-center gap-3 mb-4">
            <button
              onClick={() => router.push("/home")}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-white/50"
            >
              <ArrowLeft size={20} />
            </button>
            <div className="flex-1">
              <h1 className="text-xl font-semibold text-foreground">Productivity</h1>
              <p className="text-sm text-muted-foreground">Energy-Impact Matrix</p>
            </div>
            <MentorAvatar src={primaryMentor.avatar} name={primaryMentor.name} color={primaryMentor.color} size="md" />
          </div>

          {/* Energy Level Selector */}
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Zap size={16} style={{ color: theme.primary }} />
              <span className="text-sm font-medium">Current Energy Level</span>
            </div>
            <div className="flex gap-2">
              {(["low", "medium", "high"] as const).map((level) => (
                <button
                  key={level}
                  onClick={() => setEnergyLevel(level)}
                  className={`flex-1 py-2 px-3 rounded-xl text-sm font-medium transition-all ${energyLevel === level ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                    }`}
                  style={energyLevel === level ? { backgroundColor: theme.primary } : undefined}
                >
                  {level === "low" && "🔋 Low"}
                  {level === "medium" && "⚡ Medium"}
                  {level === "high" && "🔥 High"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Matrix Grid */}
        <div className="flex-1 overflow-auto px-4 py-4">
          <div className="grid grid-cols-2 gap-3">
            {quadrants.map((quad) => (
              <motion.div
                key={quad.id}
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: quad.id * 0.1 }}
                className="rounded-2xl p-4 min-h-[160px]"
                style={{ backgroundColor: `${quad.color}10` }}
              >
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: quad.color }} />
                  <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: quad.color }}>
                    {quad.label}
                  </span>
                </div>
                <div className="space-y-2">
                  {getQuadrantTasks(quad.id).map((task) => (
                    <div key={task.id} className="flex items-center gap-2 bg-white rounded-lg px-3 py-2 shadow-sm">
                      <GripVertical size={14} className="text-muted-foreground/50" />
                      <span className="text-sm flex-1 truncate">{task.title}</span>
                    </div>
                  ))}
                  {getQuadrantTasks(quad.id).length === 0 && (
                    <p className="text-xs text-muted-foreground/60 text-center py-4">No tasks yet</p>
                  )}
                </div>
              </motion.div>
            ))}
          </div>

          {/* AI Task Generation */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-4 p-4 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100"
          >
            <div className="flex items-center gap-3 mb-3">
              <Sparkles size={18} style={{ color: theme.primary }} />
              <span className="text-sm font-medium">AI Task Suggestions</span>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Based on your energy level and journal entries, let me suggest optimal tasks.
            </p>
            <Button
              onClick={handleGenerateTasks}
              disabled={isGenerating}
              className="w-full"
              style={{ backgroundColor: theme.primary }}
            >
              {isGenerating ? (
                <AIThinkingIndicator message="Analyzing..." color="#fff" />
              ) : (
                <>
                  <Sparkles size={16} className="mr-2" />
                  Generate Suggestions
                </>
              )}
            </Button>
          </motion.div>

          {/* Mentor insight */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="mt-4 p-4 rounded-2xl"
            style={{ backgroundColor: primaryMentor.accentColor }}
          >
            <div className="flex items-start gap-3">
              <MentorAvatar
                src={primaryMentor.avatar}
                name={primaryMentor.name}
                color={primaryMentor.color}
                size="sm"
              />
              <div>
                <p className="text-sm font-medium mb-1">{primaryMentor.name}</p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  "With {energyLevel} energy, focus on tasks that match your current state.
                  {energyLevel === "high" && " Now is the time for deep, strategic work."}
                  {energyLevel === "medium" && " Balance challenging tasks with quick wins."}
                  {energyLevel === "low" && " Prioritize recovery and simple administrative tasks."}
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        <BottomNav />
      </div>
    </MobileShell>
  )
}
