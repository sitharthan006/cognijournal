"use client"

import { createContext, useContext, useState, useEffect, useCallback, useMemo, type ReactNode } from "react"
import { db } from "./firebase"
import { collection, addDoc, serverTimestamp, query, orderBy, onSnapshot, doc, getDoc, setDoc } from "firebase/firestore"
import { useAuth } from "./auth-context"

// Niche types
export type NicheType = "productivity" | "wellness" | "creativity"

// AI Agent persona interface
export interface AIAgent {
  id: string
  name: string
  niche: NicheType
  avatar: string
  tagline: string
  technicalSpec: string
  logicFramework: string
  color: string
  accentColor: string
}

// AI Agent data - Optimized for absolute technical output
export const AI_AGENTS: AIAgent[] = [
  // Productivity AI Agents
  {
    id: "marcus",
    name: "Marcus",
    niche: "productivity",
    avatar: "/stoic-roman-philosopher-bust-marble.jpg",
    tagline: "First-principles structural optimization",
    technicalSpec: "High-density strategic triage and cycle-time reduction",
    logicFramework: "Pareto Synthesis & First Principles Deconstruction",
    color: "#2563eb",
    accentColor: "#dbeafe",
  },
  {
    id: "aria",
    name: "Aria",
    niche: "productivity",
    avatar: "/modern-minimalist-female-tech-executive.jpg",
    tagline: "Algorithmic workflow efficiency",
    technicalSpec: "Data-driven bottleneck identification and process iteration",
    logicFramework: "Kanban Triage & Agile Execution Protocols",
    color: "#0891b2",
    accentColor: "#cffafe",
  },
  // Wellness AI Agents
  {
    id: "seneca",
    name: "Seneca",
    niche: "wellness",
    avatar: "/wise-ancient-philosopher-warm-lighting.jpg",
    tagline: "Cognitive resilience and risk mitigation",
    technicalSpec: "Rational reframing of biological stress signals",
    logicFramework: "Pre-Mortem Analysis & Stoic Triage",
    color: "#b45309",
    accentColor: "#fef3c7",
  },
  {
    id: "maya",
    name: "Maya",
    niche: "wellness",
    avatar: "/serene-meditation-guide-warm-gentle.jpg",
    tagline: "Neurological homeostasis management",
    technicalSpec: "Biological energy balancing and autonomic nervous system regulation",
    logicFramework: "Circadian Frequency Sync & Sensory Resets",
    color: "#65a30d",
    accentColor: "#ecfccb",
  },
  // Creativity AI Agents
  {
    id: "leonardo",
    name: "Leonardo",
    niche: "creativity",
    avatar: "/renaissance-artist-creative-genius-warm.jpg",
    tagline: "Cross-disciplinary pattern recognition",
    technicalSpec: "Generative idea synthesis and structural simplification",
    logicFramework: "Lateral Logic & Architectural Deconstruction",
    color: "#9333ea",
    accentColor: "#f3e8ff",
  },
  {
    id: "nova",
    name: "Nova",
    niche: "creativity",
    avatar: "/futuristic-creative-designer-vibrant.jpg",
    tagline: "Rapid innovation under constraints",
    technicalSpec: "Exploiting systemic limitations for unconventional workarounds",
    logicFramework: "Radical Simplification & Generative Chaos Triage",
    color: "#e11d48",
    accentColor: "#ffe4e6",
  },
]

// Niche theme colors
export const NICHE_THEMES: Record<NicheType, { primary: string; accent: string; bg: string }> = {
  productivity: { primary: "#2563eb", accent: "#dbeafe", bg: "#eff6ff" },
  wellness: { primary: "#b45309", accent: "#fef3c7", bg: "#fffbeb" },
  creativity: { primary: "#9333ea", accent: "#f3e8ff", bg: "#faf5ff" },
}

// User preferences
export interface UserPreferences {
  selectedNiches: NicheType[]
  activeAIAgents: string[]
  primaryAgent: string | null
  journalReminders: boolean
  voiceEnabled: boolean
  voiceLanguage: string
  isPremium: boolean
}

// Journal entry
export interface JournalEntry {
  id: string
  content: string
  timestamp: Date
  mood?: string
  niche?: NicheType
  aiAgentInsights?: string[]
  tags?: string[]
  imageUrl?: string
}

// App state interface
interface AppState {
  isOnboarded: boolean
  currentNiche: NicheType
  userPreferences: UserPreferences
  journalEntries: JournalEntry[]
  currentMood: string | null
  weeklyInsights: WeeklyInsight | null
}

export interface WeeklyInsight {
  weekOf: Date
  summary: string
  agentHighlights: { agentId: string; insight: string }[]
  moodTrend: string
  topThemes: string[]
  actionItems: string[]
}

export interface AppContextValue {
  state: AppState
  setOnboarded: (value: boolean) => void
  setCurrentNiche: (niche: NicheType) => void
  updatePreferences: (prefs: Partial<UserPreferences>) => void
  addJournalEntry: (entry: Omit<JournalEntry, "id">) => Promise<void>
  setCurrentMood: (mood: string | null) => void
  setWeeklyInsights: (insights: WeeklyInsight) => void
  getAIAgent: (id: string) => AIAgent | undefined
  getActiveAIAgents: () => AIAgent[]
  getNicheTheme: (niche: NicheType) => any
}

// Default state
const defaultState: AppState = {
  isOnboarded: false,
  currentNiche: "productivity",
  userPreferences: {
    selectedNiches: [],
    activeAIAgents: [],
    primaryAgent: null,
    journalReminders: true,
    voiceEnabled: true,
    voiceLanguage: "en-US",
    isPremium: false,
  },
  journalEntries: [],
  currentMood: null,
  weeklyInsights: null,
}

const AppContext = createContext<AppContextValue | undefined>(undefined)

export function AppProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [state, setState] = useState<AppState>(() => {
    // Initial load from localStorage if available (SSR safe)
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("cogni_state")
      if (saved) {
        try {
          const parsed = JSON.parse(saved)
          return { ...defaultState, ...parsed }
        } catch (e) {
          return defaultState
        }
      }
    }
    return defaultState
  })

  // Persistence to localStorage
  useEffect(() => {
    localStorage.setItem("cogni_state", JSON.stringify({
      isOnboarded: state.isOnboarded,
      currentNiche: state.currentNiche,
      userPreferences: state.userPreferences,
    }))
  }, [state.isOnboarded, state.currentNiche, state.userPreferences])

  // Real-time Firestore sync for journal entries and initial preferences
  useEffect(() => {
    if (!user) {
      setState(defaultState) // Reset state if user logs out
      return
    }

    // Set up real-time listener for journal entries
    const q = query(
      collection(db, "users", user.uid, "entries"),
      orderBy("timestamp", "desc")
    )

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const entries: JournalEntry[] = snapshot.docs.map((doc) => {
        const data = doc.data()
        return {
          id: doc.id,
          content: data.content,
          mood: data.mood,
          niche: data.niche,
          aiAgentInsights: data.aiAgentInsights || data.mentorInsights,
          tags: data.tags,
          timestamp: data.timestamp?.toDate() || new Date(),
        } as JournalEntry
      })

      setState((prev) => ({
        ...prev,
        journalEntries: entries,
      }))
    })

    const userRef = doc(db, "users", user.uid)
    const isInitialLoad = { current: true } // Local ref to track first sync

    const unsubscribeUser = onSnapshot(userRef, (docSnap) => {
      if (docSnap.exists()) {
        const userData = docSnap.data()
        const remotePrefs = userData.preferences || {}

        setState((prev) => {
          let nextNiche = userData.currentNiche || prev.currentNiche

          // If we just loaded and have a primary mentor, ensure niche is in sync
          if (remotePrefs.primaryAgent && (isInitialLoad.current || !userData.currentNiche)) {
            const mentor = AI_AGENTS.find((m) => m.id === remotePrefs.primaryAgent)
            if (mentor) nextNiche = mentor.niche
          }

          isInitialLoad.current = false
          return {
            ...prev,
            userPreferences: { ...prev.userPreferences, ...remotePrefs },
            isOnboarded: userData.isOnboarded ?? prev.isOnboarded,
            currentNiche: nextNiche,
          }
        })
      } else {
        isInitialLoad.current = false
      }
    })

    return () => {
      unsubscribe()
      unsubscribeUser()
    }
  }, [user])

  const setOnboarded = useCallback(async (value: boolean) => {
    setState((prev) => ({ ...prev, isOnboarded: value }))
    if (user) {
      await setDoc(doc(db, "users", user.uid), { isOnboarded: value }, { merge: true })
    }
  }, [user])

  const setCurrentNiche = useCallback(async (niche: NicheType) => {
    setState((prev) => {
      if (prev.currentNiche === niche) return prev
      return { ...prev, currentNiche: niche }
    })

    if (user) {
      await setDoc(doc(db, "users", user.uid), { currentNiche: niche }, { merge: true })
    }
  }, [user])

  const updatePreferences = useCallback(async (prefs: Partial<UserPreferences>) => {
    setState((prev) => {
      let nextNiche = prev.currentNiche
      let nextSelectedNiches = [...prev.userPreferences.selectedNiches]

      // If primary mentor is changing, sync the domain/niche
      if (prefs.primaryAgent) {
        const newMentor = AI_AGENTS.find((m) => m.id === prefs.primaryAgent)
        if (newMentor) {
          nextNiche = newMentor.niche
          if (!nextSelectedNiches.includes(newMentor.niche)) {
            nextSelectedNiches.push(newMentor.niche)
          }
        }
      }

      return {
        ...prev,
        currentNiche: nextNiche,
        userPreferences: {
          ...prev.userPreferences,
          ...prefs,
          selectedNiches: nextSelectedNiches,
        },
      }
    })

    if (user) {
      // Construction of full state for persistence
      const currentSelected = state.userPreferences.selectedNiches
      const nextSelectedArr = [...currentSelected]

      let finalNiche = state.currentNiche
      if (prefs.primaryAgent) {
        const newMentor = AI_AGENTS.find((m) => m.id === prefs.primaryAgent)
        if (newMentor) {
          finalNiche = newMentor.niche
          if (!nextSelectedArr.includes(newMentor.niche)) {
            nextSelectedArr.push(newMentor.niche)
          }
        }
      }

      await setDoc(doc(db, "users", user.uid), {
        preferences: {
          ...state.userPreferences,
          ...prefs,
          selectedNiches: nextSelectedArr
        },
        currentNiche: finalNiche
      }, { merge: true })
    }
  }, [user, state])

  const addJournalEntry = useCallback(async (entry: Omit<JournalEntry, "id">) => {
    // If we have a user, save to Firestore
    if (user) {
      try {
        // Clean up the entry object to remove any undefined fields
        // Firestore addDoc() throws an error if it finds an undefined field
        const cleanEntry = Object.entries(entry).reduce((acc, [key, value]) => {
          if (value !== undefined) {
            acc[key] = value
          }
          return acc
        }, {} as any)

        const docRef = await addDoc(collection(db, "users", user.uid, "entries"), {
          ...cleanEntry,
          timestamp: serverTimestamp(),
          // Metadata for future decision support
          createdAt: new Date().toISOString(),
          situationalContext: entry.niche
        })

        // Update local state with the Firestore ID
        const newEntry: JournalEntry = {
          ...entry,
          id: docRef.id,
        }
        setState((prev) => ({
          ...prev,
          journalEntries: [newEntry, ...prev.journalEntries],
        }))
      } catch (error) {
        console.error("Error saving entry to Firestore:", error)
      }
    } else {
      // Fallback for demo or guest mode
      const newEntry: JournalEntry = {
        ...entry,
        id: `entry-${Date.now()}`,
      }
      setState((prev) => ({
        ...prev,
        journalEntries: [newEntry, ...prev.journalEntries],
      }))
    }
  }, [user])

  const setCurrentMood = useCallback((mood: string | null) => {
    setState((prev) => ({ ...prev, currentMood: mood }))
  }, [])

  const setWeeklyInsights = useCallback((insights: WeeklyInsight) => {
    setState((prev) => ({ ...prev, weeklyInsights: insights }))
  }, [])

  const getAIAgent = useCallback((id: string) => AI_AGENTS.find((m) => m.id === id), [])

  const getActiveAIAgents = useCallback(() => {
    return AI_AGENTS.filter((m) => state.userPreferences.activeAIAgents.includes(m.id))
  }, [state.userPreferences.activeAIAgents])

  const getNicheTheme = useCallback((niche: NicheType) => NICHE_THEMES[niche], [])

  const contextValue = useMemo(() => ({
    state,
    setOnboarded,
    setCurrentNiche,
    updatePreferences,
    addJournalEntry,
    setCurrentMood,
    setWeeklyInsights,
    getAIAgent,
    getActiveAIAgents,
    getNicheTheme,
  }), [
    state,
    setOnboarded,
    setCurrentNiche,
    updatePreferences,
    addJournalEntry,
    setCurrentMood,
    setWeeklyInsights,
    getAIAgent,
    getActiveAIAgents,
    getNicheTheme
  ])

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error("useApp must be used within AppProvider")
  }
  return context
}
