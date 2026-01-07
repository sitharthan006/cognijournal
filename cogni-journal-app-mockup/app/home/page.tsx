"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { MobileShell } from "@/components/shared/mobile-shell"
import { BottomNav } from "@/components/shared/bottom-nav"
import { useApp, AI_AGENTS, NICHE_THEMES } from "@/lib/app-context"
import { AIAgentAvatar } from "@/components/shared/mentor-avatar"
import { NicheBadge } from "@/components/shared/niche-badge"
import { Button } from "@/components/ui/button"
import { Plus, Mic, ChevronRight, Flame, TrendingUp, Calendar } from "lucide-react"

export default function HomePage() {
  const router = useRouter()
  const { state, getNicheTheme, setCurrentMood, setCurrentNiche, updatePreferences } = useApp()
  const [greeting, setGreeting] = useState("")
  const [showMentorCheckin, setShowMentorCheckin] = useState(true)

  // Determine if we are waiting for real data from Firestore
  const isSyncing = state.isOnboarded && state.userPreferences.primaryAgent === null

  useEffect(() => {
    if (isSyncing) return // Don't set greeting if we are still loading core state
    const hour = new Date().getHours()
    if (hour < 12) setGreeting("Good morning")
    else if (hour < 17) setGreeting("Good afternoon")
    else setGreeting("Good evening")
  }, [isSyncing])

  // Get primary agent - with careful loading check
  const primaryAgent = AI_AGENTS.find((m) => m.id === state.userPreferences.primaryAgent)

  const theme = getNicheTheme(state.currentNiche)

  // Final resolve of the active agent
  const activeAgent = primaryAgent || AI_AGENTS[0]

  // Force sync domain with primary agent on load
  useEffect(() => {
    if (activeAgent.niche !== state.currentNiche) {
      setCurrentNiche(activeAgent.niche)
    }
  }, [activeAgent.id, state.currentNiche, setCurrentNiche])

  // Wait for sync if onboarded but no data yet
  if (isSyncing) {
    return (
      <MobileShell>
        <div className="h-full flex items-center justify-center p-8 text-center">
          <div className="flex flex-col items-center gap-4">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary opacity-50"></div>
            <p className="text-muted-foreground text-sm animate-pulse">Syncing your cognitive profile...</p>
          </div>
        </div>
      </MobileShell>
    )
  }

  // Get latest insight from journal history for the current niche
  const latestInsight = state.journalEntries
    .filter(e => e.niche === state.currentNiche && (e.aiAgentInsights?.length || e.mentorInsights?.length))
    .slice(0, 1)
    .map(e => (e.aiAgentInsights?.[0] || e.mentorInsights?.[0]))[0] ||
    `Master AI ${activeAgent.name} online. Deploying analytical protocols.`

  // Mock data for widgets
  // Calculate real stats
  const calculateStats = () => {
    const entries = state.journalEntries
    if (!entries.length) return { streak: 0, weeklyProgress: 0, entriesThisWeek: 0 }

    // Sort by Date descending
    const sorted = [...entries].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())

    // Streak Calculation
    let streak = 0
    const uniqueDates = new Set()
    const today = new Date().toDateString()
    const yesterday = new Date(Date.now() - 86400000).toDateString()

    // Filter to unique days only for streak
    const uniqueEntries = sorted.filter(e => {
      const dateStr = e.timestamp.toDateString()
      if (uniqueDates.has(dateStr)) return false
      uniqueDates.add(dateStr)
      return true
    })

    // Check if streak is alive (has entry today or yesterday)
    if (uniqueEntries.length > 0) {
      const lastDate = uniqueEntries[0].timestamp.toDateString()
      if (lastDate === today) {
        streak = 1
        for (let i = 1; i < uniqueEntries.length; i++) {
          const prev = uniqueEntries[i - 1].timestamp
          const curr = uniqueEntries[i].timestamp
          const diffTime = Math.abs(prev.getTime() - curr.getTime())
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
          if (diffDays === 1) streak++
          else break
        }
      } else if (lastDate === yesterday) {
        streak = 1 // Started yesterday, haven't done today yet
        for (let i = 1; i < uniqueEntries.length; i++) {
          const prev = uniqueEntries[i - 1].timestamp
          const curr = uniqueEntries[i].timestamp
          const diffTime = Math.abs(prev.getTime() - curr.getTime())
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
          if (diffDays === 1) streak++
          else break
        }
      }
    }

    // Weekly Progress (Monday to Sunday)
    const now = new Date()
    const day = now.getDay() // 0 is Sunday
    const diff = now.getDate() - day + (day === 0 ? -6 : 1) // adjust when day is sunday
    const monday = new Date(now.setDate(diff))
    monday.setHours(0, 0, 0, 0)

    // Count unique days journaled this week
    const entriesThisWeekSet = new Set()
    entries.forEach(e => {
      if (e.timestamp >= monday) {
        entriesThisWeekSet.add(e.timestamp.toDateString())
      }
    })

    const entriesThisWeek = entriesThisWeekSet.size
    const progress = Math.min(Math.round((entriesThisWeek / 7) * 100), 100)

    return { streak, weeklyProgress: progress, entriesThisWeek }
  }

  const { streak, weeklyProgress, entriesThisWeek } = calculateStats()
  const streakDays = streak
  const todaysMood = state.currentMood || "Reflective"

  return (
    <MobileShell>
      <div className="h-full flex flex-col pb-24">
        {/* Header with niche-adaptive background */}
        <div
          className="px-6 pt-8 pb-8 transition-colors duration-500"
          style={{
            background: `linear-gradient(135deg, ${theme.bg} 0%, transparent 100%)`,
          }}
        >
          <motion.div
            initial={{ y: -10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="flex items-center justify-between mb-8"
          >
            <div className="flex flex-col gap-0.5">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">{greeting}</h1>
              <p className="text-sm text-muted-foreground/80 font-medium">Initialize your next reflection session.</p>
            </div>
            <div className="relative">
              <AIAgentAvatar
                src={activeAgent.avatar}
                name={activeAgent.name}
                color={activeAgent.color}
                size="lg"
                isActive
              />
            </div>
          </motion.div>

          {/* Niche Switcher - More centered and better UI */}
          <motion.div
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="flex items-center justify-center gap-3"
          >
            {Array.from(new Set([...state.userPreferences.selectedNiches, state.currentNiche])).map((niche) => (
              <button
                key={niche}
                onClick={() => {
                  setCurrentNiche(niche)
                  // Auto-switch to the first agent of this niche
                  const firstAgentOfNiche = AI_AGENTS.find((m) => m.niche === niche)
                  if (firstAgentOfNiche) {
                    updatePreferences({ primaryAgent: firstAgentOfNiche.id })
                  }
                }}
                style={{
                  backgroundColor: state.currentNiche === niche ? NICHE_THEMES[niche].accent : undefined,
                  borderColor: state.currentNiche === niche ? 'transparent' : 'rgba(0,0,0,0.05)'
                }}
                className={`flex-1 flex items-center justify-center py-2.5 px-4 rounded-xl transition-all border ${state.currentNiche === niche ? "shadow-md scale-105" : "bg-card/40 opacity-60 hover:opacity-100"
                  }`}
              >
                <NicheBadge niche={niche} size="sm" />
              </button>
            ))}
          </motion.div>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-auto px-6 space-y-6 mobile-scroll">
          {/* AI Agent Check-in Widget */}
          {showMentorCheckin && (
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="relative p-5 rounded-2xl border border-border shadow-sm"
              style={{ backgroundColor: activeAgent.accentColor }}
            >
              <button
                onClick={() => setShowMentorCheckin(false)}
                className="absolute top-3 right-3 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Dismiss check-in"
              >
                ×
              </button>
              <div className="flex items-center gap-4 mb-3">
                <AIAgentAvatar
                  src={activeAgent.avatar}
                  name={activeAgent.name}
                  color={activeAgent.color}
                  size="sm"
                />
                <div className="flex-1">
                  <p className="text-sm font-bold text-foreground tracking-tight">{activeAgent.name}</p>
                  <NicheBadge niche={activeAgent.niche} size="sm" showIcon={false} />
                </div>
              </div>
              <div className="pl-1">
                <p className="text-sm text-muted-foreground leading-relaxed italic mb-3">
                  {latestInsight.startsWith('"') ? latestInsight : `"${latestInsight}"`}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 px-0 text-primary hover:bg-transparent hover:underline"
                  style={{ color: activeAgent.color }}
                  onClick={() => router.push("/journal")}
                >
                  Respond <ChevronRight size={14} className="ml-1" />
                </Button>
              </div>
            </motion.div>
          )}

          {/* Mood Check-in Widget */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="p-5 rounded-2xl bg-card border border-border shadow-sm transition-colors"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-foreground">How are you feeling?</h3>
              <span className="text-xs text-muted-foreground">{new Date().toLocaleDateString("en-US", { weekday: 'long' })}</span>
            </div>
            <div className="flex justify-between gap-1">
              {[
                { emoji: "😊", label: "Great" },
                { emoji: "😌", label: "Calm" },
                { emoji: "🤔", label: "Reflective" },
                { emoji: "😰", label: "Anxious" },
                { emoji: "😔", label: "Low" },
              ].map((mood) => {
                const isSelected = state.currentMood === mood.label
                return (
                  <button
                    key={mood.label}
                    onClick={() => setCurrentMood(mood.label)}
                    className={`flex flex-col items-center gap-1.5 p-2 rounded-xl transition-all ${isSelected
                      ? "bg-primary/10 border border-primary text-primary scale-105 shadow-sm"
                      : "hover:bg-secondary text-muted-foreground bg-background"
                      }`}
                  >
                    <span className="text-2xl">{mood.emoji}</span>
                    <span className="text-[10px] font-medium">{mood.label}</span>
                  </button>
                )
              })}
            </div>
          </motion.div>

          {/* Recent Entries List - Moved inside scrollable area for better alignment */}
          <div className="pb-4">
            <h3 className="text-[10px] font-bold text-muted-foreground mb-4 uppercase tracking-[0.2em]">Recent Entries</h3>
            <div className="space-y-4">
              {state.journalEntries.length === 0 ? (
                <div className="p-4 rounded-xl bg-secondary/50 border border-dashed border-border text-center">
                  <p className="text-xs text-muted-foreground">Your reflections will appear here.</p>
                </div>
              ) : (
                state.journalEntries.slice(0, 3).map((entry) => (
                  <motion.div
                    whileTap={{ scale: 0.98 }}
                    key={entry.id}
                    onClick={() => router.push(`/journal?resume=${entry.id}`)}
                    className="p-3 rounded-2xl bg-card border border-border shadow-sm flex flex-col gap-2 transition-all hover:border-primary/30 cursor-pointer active:bg-secondary/50"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider">
                        {entry.timestamp.toLocaleDateString("en-US", { weekday: 'short', day: 'numeric' })}
                      </span>
                      {entry.mood && (
                        <span className="text-[9px] px-2 py-0.5 rounded-full bg-secondary text-foreground font-semibold">
                          {entry.mood}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-foreground font-medium line-clamp-2 leading-relaxed">{entry.content}</p>

                    {(entry.aiAgentInsights?.length || entry.mentorInsights?.length) && (
                      <div className="flex items-center gap-2 mt-1 pt-2 border-t border-border/50">
                        <AIAgentAvatar
                          src={activeAgent.avatar}
                          name={activeAgent.name}
                          color={activeAgent.color}
                          size="xs"
                        />
                        <p className="text-[9px] text-muted-foreground italic line-clamp-1 flex-1">
                          "{(entry.aiAgentInsights?.[0] || entry.mentorInsights?.[0])}"
                        </p>
                        <ChevronRight size={10} className="text-muted-foreground/50" />
                      </div>
                    )}
                  </motion.div>
                ))
              )}
            </div>

            <motion.button
              onClick={() => router.push("/insights")}
              className="w-full mt-6 p-4 rounded-xl border border-secondary text-center text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-secondary/30 transition-all"
            >
              View Full History & Insights
            </motion.button>
          </div>
        </div>

        {/* Floating Action Button */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.6, type: "spring" }}
          className="absolute bottom-28 right-6"
        >
          <Button
            size="lg"
            className="w-14 h-14 rounded-full shadow-lg"
            style={{ backgroundColor: theme.primary }}
            onClick={() => router.push("/journal")}
          >
            <Plus size={24} className="text-white" />
            <span className="sr-only">New Entry</span>
          </Button>
        </motion.div>

        {/* Voice FAB */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.65, type: "spring" }}
          className="absolute bottom-28 right-24"
        >
          <Button
            size="lg"
            variant="outline"
            className="w-12 h-12 rounded-full shadow-md bg-card border border-border"
            onClick={() => router.push("/journal?mode=voice")}
          >
            <Mic size={20} className="text-muted-foreground" />
            <span className="sr-only">Voice Entry</span>
          </Button>
        </motion.div>

        <BottomNav />
      </div>
    </MobileShell>
  )
}
