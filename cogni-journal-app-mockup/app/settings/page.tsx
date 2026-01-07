"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { useTheme } from "next-themes"
import { MobileShell } from "@/components/shared/mobile-shell"
import { BottomNav } from "@/components/shared/bottom-nav"
import { useApp, AI_AGENTS } from "@/lib/app-context"
import { useAuth } from "@/lib/auth-context"
import { AIAgentAvatar } from "@/components/shared/mentor-avatar"
import { NicheBadge } from "@/components/shared/niche-badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Users, Bell, Volume2, Shield, CreditCard, ChevronRight, LogOut, Crown, Plus, Minus, Globe, Sun, Moon } from "lucide-react"

const VOICE_LANGUAGES = [
  { code: "en-US", label: "English (US)" },
  { code: "en-GB", label: "English (UK)" },
  { code: "en-IN", label: "English (India)" },
  { code: "hi-IN", label: "Hindi" },
  { code: "ta-IN", label: "Tamil" },
  { code: "ml-IN", label: "Malayalam" },
  { code: "es-ES", label: "Spanish" },
  { code: "fr-FR", label: "French" },
]

export default function SettingsPage() {
  const router = useRouter()
  const { state, updatePreferences } = useApp()
  const { user, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [expandedSection, setExpandedSection] = useState<string | null>("agents")

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  const activeAgents = AI_AGENTS.filter((m) => state.userPreferences.activeAIAgents?.includes(m.id))

  const toggleAgent = (agentId: string) => {
    const currentAgents = state.userPreferences.activeAIAgents || []
    const newAgents = currentAgents.includes(agentId)
      ? currentAgents.filter((id: string) => id !== agentId)
      : [...currentAgents, agentId]
    updatePreferences({ activeAIAgents: newAgents })
  }

  if (!mounted) return null

  return (
    <MobileShell>
      <div className="h-full flex flex-col pb-24">
        {/* Header */}
        <div className="px-6 pt-6 pb-4 flex justify-between items-center">
          <motion.h1
            initial={{ y: -10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="text-2xl font-semibold text-foreground"
          >
            Settings
          </motion.h1>

          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={() => router.push('/profile')}
            className="flex items-center gap-2 text-sm font-medium text-primary bg-primary/10 px-3 py-1.5 rounded-full"
          >
            <div className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-xs overflow-hidden">
              {user?.photoURL ? (
                <img src={user.photoURL} alt="Me" className="w-full h-full object-cover" />
              ) : (
                user?.email?.charAt(0).toUpperCase() || "U"
              )}
            </div>
            My Profile
          </motion.button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto px-6 space-y-4 mobile-scroll">
          {/* Premium banner */}
          {!state.userPreferences.isPremium && (
            <motion.button
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              onClick={() => router.push("/premium")}
              className="w-full p-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-left"
            >
              <div className="flex items-center gap-3">
                <Crown className="text-white" size={24} />
                <div className="flex-1">
                  <p className="text-white font-semibold">Unlock Premium</p>
                  <p className="text-white/80 text-sm">Get unlimited AI Agents & advanced insights</p>
                </div>
                <ChevronRight className="text-white/80" size={20} />
              </div>
            </motion.button>
          )}

          {/* Mentor Boardroom */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="rounded-2xl bg-secondary overflow-hidden"
          >
            <button
              onClick={() => setExpandedSection(expandedSection === "agents" ? null : "agents")}
              className="w-full flex items-center justify-between p-4"
            >
              <div className="flex items-center gap-3">
                <Users className="text-muted-foreground" size={20} />
                <span className="font-medium">AI Agent Command</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2">
                  {activeAgents.slice(0, 3).map((agent) => (
                    <div key={agent.id} className="w-6 h-6 rounded-full border-2 border-white dark:border-slate-800 overflow-hidden">
                      <AIAgentAvatar src={agent.avatar} name={agent.name} color={agent.color} size="sm" />
                    </div>
                  ))}
                </div>
                <ChevronRight
                  size={18}
                  className={`text-muted-foreground transition-transform ${expandedSection === "agents" ? "rotate-90" : ""
                    }`}
                />
              </div>
            </button>

            {expandedSection === "agents" && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="border-t border-border"
              >
                <div className="p-4 space-y-3">
                  {AI_AGENTS.map((agent) => {
                    const isActive = state.userPreferences.activeAIAgents?.includes(agent.id)
                    const isPrimary = state.userPreferences.primaryAgent === agent.id

                    return (
                      <div
                        key={agent.id}
                        className={`flex items-center gap-3 p-3 rounded-xl transition-all ${isActive ? "bg-white dark:bg-slate-800 shadow-sm" : "opacity-60"
                          }`}
                      >
                        <AIAgentAvatar
                          src={agent.avatar}
                          name={agent.name}
                          color={agent.color}
                          size="md"
                          isActive={isPrimary}
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">{agent.name}</span>
                            {isPrimary && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium">
                                MASTER
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <NicheBadge niche={agent.niche} size="sm" showIcon={false} />
                            {!isPrimary && isActive && (
                              <button
                                onClick={() => updatePreferences({ primaryAgent: agent.id })}
                                className="text-[10px] text-primary hover:underline font-bold transition-all"
                              >
                                SET AS MASTER
                              </button>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => toggleAgent(agent.id)}
                          className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${isActive ? "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400" : "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400"
                            }`}
                        >
                          {isActive ? <Minus size={16} /> : <Plus size={16} />}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </motion.div>
            )}
          </motion.div>

          {/* Preferences */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="rounded-2xl bg-secondary p-4 space-y-4"
          >
            {/* Dark Mode Toggle */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {theme === "dark" ? (
                  <Moon className="text-muted-foreground" size={20} />
                ) : (
                  <Sun className="text-muted-foreground" size={20} />
                )}
                <div>
                  <p className="font-medium text-sm">Appearance</p>
                  <p className="text-xs text-muted-foreground">
                    {theme === "dark" ? "Dark Mode" : "Light Mode"}
                  </p>
                </div>
              </div>
              <Switch
                checked={theme === "dark"}
                onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
              />
            </div>

            <div className="flex items-center justify-between border-t border-border/50 pt-4">
              <div className="flex items-center gap-3">
                <Bell className="text-muted-foreground" size={20} />
                <div>
                  <p className="font-medium text-sm">Journal Reminders</p>
                  <p className="text-xs text-muted-foreground">Daily at 8pm</p>
                </div>
              </div>
              <Switch
                checked={state.userPreferences.journalReminders}
                onCheckedChange={(checked) => updatePreferences({ journalReminders: checked })}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Volume2 className="text-muted-foreground" size={20} />
                <div>
                  <p className="font-medium text-sm">Voice Input</p>
                  <p className="text-xs text-muted-foreground">Enable speech-to-text</p>
                </div>
              </div>
              <Switch
                checked={state.userPreferences.voiceEnabled}
                onCheckedChange={(checked) => updatePreferences({ voiceEnabled: checked })}
              />
            </div>

            {state.userPreferences.voiceEnabled && (
              <div className="flex items-center justify-between pt-2 border-t border-border/50">
                <div className="flex items-center gap-3">
                  <Globe className="text-muted-foreground" size={20} />
                  <div>
                    <p className="font-medium text-sm">Voice Language</p>
                    <p className="text-xs text-muted-foreground">For better accuracy</p>
                  </div>
                </div>
                <select
                  className="bg-background text-sm p-2 rounded-lg border border-input"
                  value={state.userPreferences.voiceLanguage}
                  onChange={(e) => updatePreferences({ voiceLanguage: e.target.value })}
                >
                  {VOICE_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </motion.div>

          {/* Account */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="rounded-2xl bg-secondary overflow-hidden"
          >
            <button className="w-full flex items-center justify-between p-4 hover:bg-muted/50 transition-colors">
              <div className="flex items-center gap-3">
                <Shield className="text-muted-foreground" size={20} />
                <span className="font-medium text-sm">Privacy & Security</span>
              </div>
              <ChevronRight size={18} className="text-muted-foreground" />
            </button>
            <div className="border-t border-border" />
            <button
              onClick={() => router.push("/premium")}
              className="w-full flex items-center justify-between p-4 hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <CreditCard className="text-muted-foreground" size={20} />
                <span className="font-medium text-sm">Subscription</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  {state.userPreferences.isPremium ? "Premium" : "Free"}
                </span>
                <ChevronRight size={18} className="text-muted-foreground" />
              </div>
            </button>
          </motion.div>

          {/* Logout */}
          <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 }}>
            <Button
              variant="outline"
              className="w-full text-red-600 border-red-200 hover:bg-red-50 bg-transparent dark:border-red-900/50 dark:hover:bg-red-900/20"
              onClick={() => {
                logout()
              }}
            >
              <LogOut size={16} className="mr-2" />
              Sign Out
            </Button>
          </motion.div>

          {/* Version */}
          <p className="text-center text-xs text-muted-foreground pt-4">CogniJournal v1.0.0</p>
        </div>

        <BottomNav />
      </div>
    </MobileShell>
  )
}
