// User types matching the main app
export type NicheType = "productivity" | "wellness" | "creativity"

export interface UserPreferences {
    selectedNiches: NicheType[]
    activeMentors: string[]
    primaryMentor: string | null
    journalReminders: boolean
    voiceEnabled: boolean
    voiceLanguage: string
    isPremium: boolean
}

export interface JournalEntry {
    id: string
    content: string
    timestamp: Date
    mood?: string
    niche?: NicheType
    mentorInsights?: string[]
    tags?: string[]
    imageUrl?: string
    createdAt?: string
}

export interface UserData {
    uid: string
    email?: string
    displayName?: string
    photoURL?: string
    phoneNumber?: string
    createdAt?: Date
    lastLogin?: Date
    updatedAt?: Date
    isOnboarded?: boolean
    preferences?: UserPreferences
    entriesCount?: number
    entries?: JournalEntry[]
}

export interface UserStats {
    totalUsers: number
    premiumUsers: number
    activeToday: number
    totalEntries: number
}

export interface Mentor {
    id: string
    name: string
    niche: NicheType
}

export const MENTORS: Mentor[] = [
    { id: "marcus", name: "Marcus", niche: "productivity" },
    { id: "aria", name: "Aria", niche: "productivity" },
    { id: "seneca", name: "Seneca", niche: "wellness" },
    { id: "maya", name: "Maya", niche: "wellness" },
    { id: "leonardo", name: "Leonardo", niche: "creativity" },
    { id: "nova", name: "Nova", niche: "creativity" },
]
