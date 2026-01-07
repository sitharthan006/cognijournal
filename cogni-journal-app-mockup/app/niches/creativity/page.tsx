"use client"

import { useState, useRef, useEffect } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { MobileShell } from "@/components/shared/mobile-shell"
import { BottomNav } from "@/components/shared/bottom-nav"
import { useApp, AI_AGENTS, NICHE_THEMES } from "@/lib/app-context"
import { MentorAvatar } from "@/components/shared/mentor-avatar"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Plus, Sparkles, Link2, Maximize2, X } from "lucide-react"

interface IdeaNode {
  id: string
  content: string
  x: number
  y: number
  size: "seed" | "sprout" | "bloom"
  connections: string[]
  color: string
}

const ideaColors = ["#9333ea", "#ec4899", "#f59e0b", "#22c55e", "#3b82f6", "#06b6d4"]

export default function CreativityNichePage() {
  const router = useRouter()
  const { state, setCurrentNiche } = useApp()
  const theme = NICHE_THEMES.creativity
  const canvasRef = useRef<HTMLDivElement>(null)
  const [ideas, setIdeas] = useState<IdeaNode[]>([
    {
      id: "1",
      content: "AI-powered journaling",
      x: 150,
      y: 200,
      size: "bloom",
      connections: ["2", "3"],
      color: ideaColors[0],
    },
    {
      id: "2",
      content: "Voice memos",
      x: 80,
      y: 320,
      size: "sprout",
      connections: ["1"],
      color: ideaColors[1],
    },
    {
      id: "3",
      content: "Pattern recognition",
      x: 250,
      y: 280,
      size: "sprout",
      connections: ["1", "4"],
      color: ideaColors[2],
    },
    {
      id: "4",
      content: "Weekly insights",
      x: 280,
      y: 380,
      size: "seed",
      connections: ["3"],
      color: ideaColors[3],
    },
  ])
  const [selectedIdea, setSelectedIdea] = useState<IdeaNode | null>(null)
  const [newIdeaInput, setNewIdeaInput] = useState("")
  const [isAddingIdea, setIsAddingIdea] = useState(false)

  const creativityAgents = AI_AGENTS.filter((m) => m.niche === "creativity")
  const primaryAgent = creativityAgents[0]

  useEffect(() => {
    setCurrentNiche("creativity")
  }, [setCurrentNiche])

  const sizeClasses = {
    seed: "w-12 h-12 text-[10px]",
    sprout: "w-20 h-20 text-xs",
    bloom: "w-28 h-28 text-sm",
  }

  const handleAddIdea = () => {
    if (!newIdeaInput.trim()) return

    const newIdea: IdeaNode = {
      id: `${Date.now()}`,
      content: newIdeaInput,
      x: Math.random() * 200 + 50,
      y: Math.random() * 200 + 150,
      size: "seed",
      connections: [],
      color: ideaColors[Math.floor(Math.random() * ideaColors.length)],
    }

    setIdeas((prev) => [...prev, newIdea])
    setNewIdeaInput("")
    setIsAddingIdea(false)
  }

  const handleConnectIdeas = (fromId: string, toId: string) => {
    setIdeas((prev) =>
      prev.map((idea) => {
        if (idea.id === fromId && !idea.connections.includes(toId)) {
          return { ...idea, connections: [...idea.connections, toId] }
        }
        return idea
      }),
    )
  }

  const promoteIdea = (ideaId: string) => {
    setIdeas((prev) =>
      prev.map((idea) => {
        if (idea.id === ideaId) {
          const sizes: IdeaNode["size"][] = ["seed", "sprout", "bloom"]
          const currentIndex = sizes.indexOf(idea.size)
          const nextSize = sizes[Math.min(currentIndex + 1, sizes.length - 1)]
          return { ...idea, size: nextSize }
        }
        return idea
      }),
    )
  }

  return (
    <MobileShell>
      <div className="h-full flex flex-col pb-24">
        {/* Header */}
        <div className="px-4 pt-4 pb-4" style={{ backgroundColor: theme.bg }}>
          <div className="flex items-center gap-3 mb-4">
            <button
              onClick={() => router.push("/home")}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-white/50"
            >
              <ArrowLeft size={20} />
            </button>
            <div className="flex-1">
              <h1 className="text-xl font-semibold text-foreground">Creativity</h1>
              <p className="text-sm text-muted-foreground">Idea Garden</p>
            </div>
            <MentorAvatar src={primaryMentor.avatar} name={primaryMentor.name} color={primaryMentor.color} size="md" />
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-purple-200" />
              <span>Seed</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-4 h-4 rounded-full bg-purple-300" />
              <span>Sprout</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-5 h-5 rounded-full bg-purple-400" />
              <span>Bloom</span>
            </div>
          </div>
        </div>

        {/* Canvas */}
        <div ref={canvasRef} className="flex-1 relative overflow-hidden bg-gradient-to-b from-purple-50/50 to-white">
          {/* Connection lines */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none">
            {ideas.map((idea) =>
              idea.connections.map((connId) => {
                const target = ideas.find((i) => i.id === connId)
                if (!target) return null
                return (
                  <motion.line
                    key={`${idea.id}-${connId}`}
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    x1={idea.x}
                    y1={idea.y}
                    x2={target.x}
                    y2={target.y}
                    stroke={idea.color}
                    strokeWidth="2"
                    strokeDasharray="4"
                    opacity="0.4"
                  />
                )
              }),
            )}
          </svg>

          {/* Idea nodes */}
          {ideas.map((idea) => (
            <motion.button
              key={idea.id}
              initial={{ scale: 0 }}
              animate={{ scale: 1, x: idea.x - 50, y: idea.y - 50 }}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setSelectedIdea(idea)}
              className={`absolute rounded-full flex items-center justify-center text-center p-2 shadow-lg ${sizeClasses[idea.size]}`}
              style={{
                backgroundColor: idea.color + "20",
                border: `2px solid ${idea.color}`,
                color: idea.color,
              }}
            >
              <span className="font-medium leading-tight line-clamp-3">{idea.content}</span>
            </motion.button>
          ))}

          {/* Add idea button */}
          <motion.button
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            whileHover={{ scale: 1.1 }}
            onClick={() => setIsAddingIdea(true)}
            className="absolute bottom-4 right-4 w-14 h-14 rounded-full bg-purple-600 text-white shadow-lg flex items-center justify-center"
          >
            <Plus size={24} />
          </motion.button>
        </div>

        {/* Add idea modal */}
        <AnimatePresence>
          {isAddingIdea && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50 flex items-end z-50"
              onClick={() => setIsAddingIdea(false)}
            >
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                onClick={(e) => e.stopPropagation()}
                className="w-full bg-white rounded-t-3xl p-6"
              >
                <h3 className="font-semibold mb-4">Plant a New Idea</h3>
                <input
                  type="text"
                  value={newIdeaInput}
                  onChange={(e) => setNewIdeaInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddIdea()}
                  placeholder="What's your idea?"
                  className="w-full h-12 px-4 rounded-xl bg-secondary text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 mb-4"
                  autoFocus
                />
                <Button
                  onClick={handleAddIdea}
                  disabled={!newIdeaInput.trim()}
                  className="w-full"
                  style={{ backgroundColor: theme.primary }}
                >
                  <Sparkles size={16} className="mr-2" />
                  Plant Seed
                </Button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Selected idea panel */}
        <AnimatePresence>
          {selectedIdea && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50 flex items-end z-50"
              onClick={() => setSelectedIdea(null)}
            >
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                onClick={(e) => e.stopPropagation()}
                className="w-full bg-white rounded-t-3xl p-6"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold">{selectedIdea.content}</h3>
                  <button onClick={() => setSelectedIdea(null)}>
                    <X size={20} className="text-muted-foreground" />
                  </button>
                </div>
                <div className="flex gap-2 mb-4">
                  <Button variant="outline" size="sm" onClick={() => promoteIdea(selectedIdea.id)} className="flex-1">
                    <Maximize2 size={14} className="mr-2" />
                    Grow Idea
                  </Button>
                  <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                    <Link2 size={14} className="mr-2" />
                    Connect
                  </Button>
                </div>
                <div className="p-4 rounded-xl" style={{ backgroundColor: selectedIdea.color + "10" }}>
                  <p className="text-sm text-muted-foreground">
                    <Sparkles size={14} className="inline mr-1" style={{ color: selectedIdea.color }} />
                    AI suggestion: Consider connecting this to pattern recognition for deeper insights.
                  </p>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <BottomNav />
      </div>
    </MobileShell>
  )
}
