"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { MobileShell } from "@/components/shared/mobile-shell"
import { BottomNav } from "@/components/shared/bottom-nav"
import { useApp, AI_AGENTS } from "@/lib/app-context"
import { AIAgentAvatar } from "@/components/shared/mentor-avatar"
import { NicheBadge } from "@/components/shared/niche-badge"
import { Button } from "@/components/ui/button"
import { TrendingUp, TrendingDown, Minus, Calendar, BookOpen, Sparkles, ChevronRight, Share2 } from "lucide-react"

// Mood scoring map
const MOOD_SCORES: Record<string, number> = {
  "Excited": 9, "Happy": 8, "Grateful": 8, "Calm": 7, "Focused": 7,
  "Reflective": 6, "Neutral": 5,
  "Anxious": 4, "Stressed": 3, "Tired": 3,
  "Sad": 2, "Angry": 1, "Frustrated": 1
}

const STOP_WORDS = new Set(["the", "and", "to", "of", "a", "in", "is", "that", "for", "i", "it", "my", "with", "on", "was", "this", "but", "have", "so", "be", "not", "just", "very", "really", "are", "about", "me", "from", "at", "as", "do", "can", "will"])

export default function InsightsPage() {
  const router = useRouter()
  const { state, getNicheTheme } = useApp()
  const [activeTab, setActiveTab] = useState<"summary" | "agents" | "actions">("summary")

  const theme = getNicheTheme(state.currentNiche)

  const getMoodTrendIcon = (trend: string) => {
    switch (trend) {
      case "up":
        return <TrendingUp className="text-green-500" size={18} />
      case "down":
        return <TrendingDown className="text-red-500" size={18} />
      default:
        return <Minus className="text-muted-foreground" size={18} />
    }
  }

  // Calculate Real Statistics
  const calculateWeeklyStats = () => {
    const entries = state.journalEntries

    // Filter for current week (Mon-Sun)
    const now = new Date()
    const day = now.getDay()
    const diff = now.getDate() - day + (day === 0 ? -6 : 1)
    const monday = new Date(now.setDate(diff))
    monday.setHours(0, 0, 0, 0)

    const weeklyEntries = entries.filter(e => e.timestamp >= monday)

    // 1. Counts
    const entriesCount = weeklyEntries.length
    const wordCount = weeklyEntries.reduce((acc, e) => acc + (e.content?.split(/\s+/).length || 0), 0)

    // 2. Moods
    let totalScore = 0
    let scoredCount = 0
    const moodCounts: Record<string, number> = {}

    weeklyEntries.forEach(e => {
      if (e.mood) {
        moodCounts[e.mood] = (moodCounts[e.mood] || 0) + 1
        const score = MOOD_SCORES[e.mood] || 5
        totalScore += score
        scoredCount++
      }
    })

    const avgMoodScore = scoredCount > 0 ? totalScore / scoredCount : 0
    const moodTrend = avgMoodScore >= 6 ? "up" : avgMoodScore <= 4 ? "down" : "steady"
    const topEmotions = Object.entries(moodCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([mood]) => mood)

    // 3. Themes (Simple Keyword Frequency)
    const allText = weeklyEntries.map(e => e.content).join(" ").toLowerCase()
    const words = allText.split(/\W+/).filter(w => w.length > 3 && !STOP_WORDS.has(w))
    const wordFreq: Record<string, number> = {}
    words.forEach(w => wordFreq[w] = (wordFreq[w] || 0) + 1)

    const themes = Object.entries(wordFreq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([name, count]) => ({ name, count }))

    // 4. Mentor Highlights (From stored insights)
    const mentorHighlights = weeklyEntries
      .flatMap(e => (e.mentorInsights || []).map(insight => ({
        mentorId: state.userPreferences.primaryAgent || "marcus",
        insight
      })))
      .slice(0, 3)

    // 5. Actions
    const actionItems = avgMoodScore < 5
      ? ["Take a 10 min walk to reset", "Practice a breathing exercise", "Write down 3 things you can control"]
      : ["Leverage your high energy for creative work", "Share your positive momentum", "Plan your next big goal"]

    return {
      weekOf: monday,
      entriesCount,
      wordCount,
      avgMoodScore,
      moodTrend,
      topEmotions: topEmotions.length ? topEmotions : ["Neutral"],
      themes: themes.length ? themes : [{ name: "Reflection", count: 1 }],
      aiAgentHighlights: mentorHighlights.length ? mentorHighlights : [{ agentId: "marcus", insight: "Keep journaling to unlock more insights." }],
      actionItems
    }
  }

  const weeklyData = calculateWeeklyStats()

  return (
    <MobileShell>
      <div className="h-full flex flex-col pb-24">
        {/* Header */}
        <div className="px-6 pt-6 pb-4">
          <motion.div initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
              <Calendar size={14} />
              <span>
                Week of{" "}
                {weeklyData.weekOf.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}
              </span>
            </div>
            <h1 className="text-2xl font-semibold text-foreground">Weekly Insights</h1>
          </motion.div>
        </div>

        {/* Tab switcher */}
        <div className="px-6 mb-4">
          <div className="flex gap-2 p-1 bg-secondary rounded-xl">
            {[
              { id: "summary", label: "Summary" },
              { id: "agents", label: "AI Agents" },
              { id: "actions", label: "Actions" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all ${activeTab === tab.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto px-6 space-y-4 mobile-scroll">
          {activeTab === "summary" && (
            <>
              {/* Stats grid */}
              <div className="grid grid-cols-2 gap-3">
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/30"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <BookOpen className="text-blue-500" size={16} />
                    <span className="text-xs font-medium text-blue-700 dark:text-blue-400">Entries</span>
                  </div>
                  <p className="text-2xl font-bold text-blue-600 dark:text-blue-300">{weeklyData.entriesCount}</p>
                  <p className="text-xs text-blue-600/70 dark:text-blue-400/70">this week</p>
                </motion.div>

                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.1 }}
                  className="p-4 rounded-2xl bg-green-50/50 dark:bg-green-900/20 border border-green-100 dark:border-green-800/30"
                >
                  <div className="flex items-center gap-2 mb-2">
                    {getMoodTrendIcon(weeklyData.moodTrend)}
                    <span className="text-xs font-medium text-green-700 dark:text-green-400">Mood</span>
                  </div>
                  <p className="text-2xl font-bold text-green-600 dark:text-green-300">{weeklyData.avgMoodScore.toFixed(1)}</p>
                  <p className="text-xs text-green-600/70 dark:text-green-400/70">avg score</p>
                </motion.div>
              </div>

              {/* Top emotions */}
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="p-4 rounded-2xl bg-secondary"
              >
                <h3 className="text-sm font-medium mb-3">Top Emotions</h3>
                <div className="flex flex-wrap gap-2">
                  {weeklyData.topEmotions.map((emotion, i) => (
                    <span
                      key={emotion}
                      style={{
                        backgroundColor: i === 0 ? theme.accent : undefined,
                      }}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium ${i !== 0 ? "bg-background text-muted-foreground border border-border" : ""}`}
                    >
                      {emotion}
                    </span>
                  ))}
                </div>
              </motion.div>

              {/* Themes */}
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="p-4 rounded-2xl bg-secondary"
              >
                <h3 className="text-sm font-medium mb-3">Key Themes</h3>
                <div className="space-y-3">
                  {weeklyData.themes.map((themeItem, i) => (
                    <div key={themeItem.name} className="flex items-center gap-3">
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm">{themeItem.name}</span>
                          <span className="text-xs text-muted-foreground">{themeItem.count} mentions</span>
                        </div>
                        <div className="h-2 rounded-full bg-muted overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min((themeItem.count * 10), 100)}%` }}
                            transition={{ delay: 0.4 + i * 0.1, duration: 0.5 }}
                            className="h-full rounded-full bg-primary"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* Word count */}
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="flex items-center justify-between p-4 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800"
              >
                <div>
                  <p className="text-white text-2xl font-bold">{weeklyData.wordCount.toLocaleString()}</p>
                  <p className="text-slate-400 text-sm">words written</p>
                </div>
                <div className="text-right">
                  <p className="text-slate-300 text-sm">That's about</p>
                  <p className="text-white font-medium">{Math.round(weeklyData.wordCount / 250)} pages</p>
                </div>
              </motion.div>
            </>
          )}

          {activeTab === "agents" && (
            <div className="space-y-4">
              {weeklyData.aiAgentHighlights.map((highlight, i) => {
                const mentor = AI_AGENTS.find((m) => m.id === highlight.agentId)
                if (!mentor) return null

                return (
                  <motion.div
                    key={i}
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: i * 0.1 }}
                    className="p-5 rounded-2xl border border-border/50"
                    style={{ backgroundColor: mentor.accentColor }}
                  >
                    <div className="flex items-start gap-4">
                      <AIAgentAvatar src={mentor.avatar} name={mentor.name} color={mentor.color} size="md" />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-medium">{mentor.name}</span>
                          <NicheBadge niche={mentor.niche} size="sm" />
                        </div>
                        <p className="text-sm text-foreground/80 leading-relaxed italic">"{highlight.insight}"</p>
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          )}

          {activeTab === "actions" && (
            <div className="space-y-3">
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-sm text-muted-foreground mb-4"
              >
                Based on this week's patterns, here are personalized suggestions:
              </motion.p>
              {weeklyData.actionItems.map((action, i) => (
                <motion.div
                  key={i}
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: i * 0.1 }}
                  className="flex items-center gap-3 p-4 rounded-xl bg-secondary border border-border/50"
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: theme.accent }}
                  >
                    <Sparkles size={16} style={{ color: theme.primary }} />
                  </div>
                  <p className="text-sm flex-1">{action}</p>
                  <ChevronRight size={16} className="text-muted-foreground" />
                </motion.div>
              ))}

              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="pt-4"
              >
                <Button variant="outline" className="w-full bg-transparent">
                  <Share2 size={16} className="mr-2" />
                  Share Weekly Report
                </Button>
              </motion.div>
            </div>
          )}
        </div>

        <BottomNav />
      </div>
    </MobileShell>
  )
}
