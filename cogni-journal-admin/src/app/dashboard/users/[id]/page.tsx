"use client"

import { useEffect, useState } from "react"
import { useAdminAuth } from "@/lib/admin-auth"
import { useRouter, useParams } from "next/navigation"
import { db } from "@/lib/firebase"
import { doc, getDoc, updateDoc, collection, getDocs, orderBy, query } from "firebase/firestore"
import { UserData, JournalEntry, MENTORS } from "@/lib/types"
import { motion } from "framer-motion"
import {
    ArrowLeft,
    Crown,
    Mail,
    Phone,
    Calendar,
    BookOpen,
    Loader2,
    LayoutDashboard,
    UserCog,
    TrendingUp,
    Settings,
    LogOut,
    Check,
    X,
    Clock,
    Tag,
    Brain,
    Sparkles
} from "lucide-react"
import Link from "next/link"
import { format } from "date-fns"

export default function UserDetailPage() {
    const { admin, isAdmin, loading: authLoading, logout } = useAdminAuth()
    const router = useRouter()
    const params = useParams()
    const userId = params.id as string

    const [user, setUser] = useState<UserData | null>(null)
    const [entries, setEntries] = useState<JournalEntry[]>([])
    const [loading, setLoading] = useState(true)
    const [updating, setUpdating] = useState(false)

    useEffect(() => {
        if (!authLoading && !isAdmin) {
            router.push("/")
        }
    }, [authLoading, isAdmin, router])

    useEffect(() => {
        if (isAdmin && userId) {
            fetchUserDetails()
        }
    }, [isAdmin, userId])

    const fetchUserDetails = async () => {
        try {
            setLoading(true)

            // Fetch user data
            const userRef = doc(db, "users", userId)
            const userSnap = await getDoc(userRef)

            if (!userSnap.exists()) {
                router.push("/dashboard/users")
                return
            }

            const userData = userSnap.data()

            // Fetch all entries
            const entriesRef = collection(db, "users", userId, "entries")
            const entriesQuery = query(entriesRef, orderBy("timestamp", "desc"))
            const entriesSnap = await getDocs(entriesQuery)

            const entriesData: JournalEntry[] = entriesSnap.docs.map(doc => ({
                id: doc.id,
                content: doc.data().content,
                mood: doc.data().mood,
                niche: doc.data().niche,
                mentorInsights: doc.data().mentorInsights,
                tags: doc.data().tags,
                timestamp: doc.data().timestamp?.toDate(),
                imageUrl: doc.data().imageUrl
            }))

            setUser({
                uid: userSnap.id,
                email: userData.email,
                displayName: userData.displayName,
                photoURL: userData.photoURL,
                phoneNumber: userData.phoneNumber,
                createdAt: userData.createdAt?.toDate(),
                lastLogin: userData.lastLogin?.toDate(),
                updatedAt: userData.updatedAt?.toDate(),
                isOnboarded: userData.isOnboarded,
                preferences: userData.preferences,
                entriesCount: entriesData.length
            })

            setEntries(entriesData)
        } catch (error) {
            console.error("Error fetching user details:", error)
        } finally {
            setLoading(false)
        }
    }

    const togglePremiumStatus = async () => {
        if (!user) return

        try {
            setUpdating(true)
            const currentStatus = user.preferences?.isPremium || false
            const userRef = doc(db, "users", userId)
            await updateDoc(userRef, {
                "preferences.isPremium": !currentStatus
            })

            setUser(prev => prev ? {
                ...prev,
                preferences: {
                    ...prev.preferences!,
                    isPremium: !currentStatus
                }
            } : null)
        } catch (error) {
            console.error("Error updating premium status:", error)
        } finally {
            setUpdating(false)
        }
    }

    const getMentorName = (mentorId: string) => {
        const mentor = MENTORS.find(m => m.id === mentorId)
        return mentor?.name || mentorId
    }

    const getMoodColor = (mood: string) => {
        const moodColors: Record<string, string> = {
            happy: "from-yellow-400 to-orange-400",
            calm: "from-blue-400 to-cyan-400",
            energetic: "from-pink-400 to-red-400",
            anxious: "from-purple-400 to-indigo-400",
            sad: "from-gray-400 to-slate-400",
            grateful: "from-green-400 to-emerald-400",
            frustrated: "from-red-400 to-rose-400",
            focused: "from-indigo-400 to-blue-400"
        }
        return moodColors[mood.toLowerCase()] || "from-purple-400 to-pink-400"
    }

    if (authLoading || !isAdmin) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[var(--background)]">
                <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
            </div>
        )
    }

    return (
        <div className="flex min-h-screen bg-[var(--background)]">
            {/* Sidebar */}
            <aside className="sidebar">
                <div className="p-6">
                    <div className="flex items-center gap-3 mb-8">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                            <LayoutDashboard className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h1 className="font-bold text-white">CogniJournal</h1>
                            <p className="text-xs text-[var(--foreground-secondary)]">Admin Panel</p>
                        </div>
                    </div>

                    <nav className="space-y-1">
                        <Link href="/dashboard" className="sidebar-link">
                            <LayoutDashboard className="w-5 h-5" />
                            Dashboard
                        </Link>
                        <Link href="/dashboard/users" className="sidebar-link active">
                            <UserCog className="w-5 h-5" />
                            User Management
                        </Link>
                        <Link href="/dashboard/analytics" className="sidebar-link">
                            <TrendingUp className="w-5 h-5" />
                            Analytics
                        </Link>
                        <Link href="/dashboard/settings" className="sidebar-link">
                            <Settings className="w-5 h-5" />
                            Settings
                        </Link>
                    </nav>
                </div>

                <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-[var(--border)]">
                    <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold">
                            {admin?.email?.charAt(0).toUpperCase() || "A"}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate text-white">{admin?.email}</p>
                            <p className="text-xs text-[var(--foreground-secondary)]">Administrator</p>
                        </div>
                    </div>
                    <button onClick={logout} className="btn btn-secondary w-full text-sm">
                        <LogOut className="w-4 h-4" />
                        Sign Out
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 ml-[280px] p-8">
                {/* Back Button */}
                <Link
                    href="/dashboard/users"
                    className="inline-flex items-center gap-2 text-[var(--foreground-secondary)] hover:text-white mb-6 transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Users
                </Link>

                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
                    </div>
                ) : user ? (
                    <div className="space-y-6">
                        {/* User Header */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="glass-card p-6"
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-6">
                                    <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-4xl font-bold">
                                        {user.displayName?.charAt(0) || user.email?.charAt(0) || "U"}
                                    </div>
                                    <div>
                                        <h1 className="text-3xl font-bold text-white">
                                            {user.displayName || "Unnamed User"}
                                        </h1>
                                        <div className="flex items-center gap-4 mt-2 text-[var(--foreground-secondary)]">
                                            {user.email && (
                                                <span className="flex items-center gap-1">
                                                    <Mail className="w-4 h-4" />
                                                    {user.email}
                                                </span>
                                            )}
                                            {user.phoneNumber && (
                                                <span className="flex items-center gap-1">
                                                    <Phone className="w-4 h-4" />
                                                    {user.phoneNumber}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs text-[var(--foreground-secondary)] mt-2">
                                            User ID: {user.uid}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3">
                                    <span className={`badge ${user.preferences?.isPremium ? 'badge-premium' : 'badge-free'} text-base py-2 px-4`}>
                                        {user.preferences?.isPremium ? (
                                            <>
                                                <Crown className="w-4 h-4 mr-1" />
                                                Premium
                                            </>
                                        ) : 'Free Plan'}
                                    </span>
                                    <button
                                        onClick={togglePremiumStatus}
                                        disabled={updating}
                                        className={`btn ${user.preferences?.isPremium ? 'btn-danger' : 'btn-primary'}`}
                                    >
                                        {updating ? (
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                        ) : user.preferences?.isPremium ? (
                                            "Revoke Premium"
                                        ) : (
                                            <>
                                                <Crown className="w-4 h-4" />
                                                Grant Premium
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </motion.div>

                        {/* Stats Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.1 }}
                                className="stat-card text-center"
                            >
                                <BookOpen className="w-8 h-8 text-purple-400 mx-auto mb-2" />
                                <p className="text-3xl font-bold text-white">{user.entriesCount || 0}</p>
                                <p className="text-sm text-[var(--foreground-secondary)]">Journal Entries</p>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.2 }}
                                className="stat-card text-center"
                            >
                                <Calendar className="w-8 h-8 text-blue-400 mx-auto mb-2" />
                                <p className="text-lg font-bold text-white">
                                    {user.createdAt ? format(user.createdAt, "MMM d, yyyy") : "—"}
                                </p>
                                <p className="text-sm text-[var(--foreground-secondary)]">Member Since</p>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.3 }}
                                className="stat-card text-center"
                            >
                                <Clock className="w-8 h-8 text-green-400 mx-auto mb-2" />
                                <p className="text-lg font-bold text-white">
                                    {user.lastLogin ? format(user.lastLogin, "MMM d, yyyy") : "Never"}
                                </p>
                                <p className="text-sm text-[var(--foreground-secondary)]">Last Active</p>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.4 }}
                                className="stat-card text-center"
                            >
                                <Check className="w-8 h-8 text-amber-400 mx-auto mb-2" />
                                <p className="text-lg font-bold text-white">
                                    {user.isOnboarded ? "Completed" : "Pending"}
                                </p>
                                <p className="text-sm text-[var(--foreground-secondary)]">Onboarding</p>
                            </motion.div>
                        </div>

                        {/* User Preferences */}
                        {user.preferences && (
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.5 }}
                                className="glass-card p-6"
                            >
                                <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                                    <Settings className="w-5 h-5 text-purple-400" />
                                    User Preferences
                                </h2>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <div>
                                        <h3 className="text-sm font-medium text-[var(--foreground-secondary)] mb-2">Selected Niches</h3>
                                        <div className="flex flex-wrap gap-2">
                                            {user.preferences.selectedNiches?.length > 0 ? (
                                                user.preferences.selectedNiches.map(niche => (
                                                    <span key={niche} className="badge badge-success capitalize">{niche}</span>
                                                ))
                                            ) : (
                                                <span className="text-[var(--foreground-secondary)]">None selected</span>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className="text-sm font-medium text-[var(--foreground-secondary)] mb-2">Active Mentors</h3>
                                        <div className="flex flex-wrap gap-2">
                                            {user.preferences.activeMentors?.length > 0 ? (
                                                user.preferences.activeMentors.map(mentorId => (
                                                    <span key={mentorId} className="badge badge-warning">
                                                        <Brain className="w-3 h-3 mr-1" />
                                                        {getMentorName(mentorId)}
                                                    </span>
                                                ))
                                            ) : (
                                                <span className="text-[var(--foreground-secondary)]">None selected</span>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className="text-sm font-medium text-[var(--foreground-secondary)] mb-2">Primary Mentor</h3>
                                        {user.preferences.primaryMentor ? (
                                            <span className="badge badge-premium">
                                                <Sparkles className="w-3 h-3 mr-1" />
                                                {getMentorName(user.preferences.primaryMentor)}
                                            </span>
                                        ) : (
                                            <span className="text-[var(--foreground-secondary)]">Not set</span>
                                        )}
                                    </div>

                                    <div>
                                        <h3 className="text-sm font-medium text-[var(--foreground-secondary)] mb-2">Voice Settings</h3>
                                        <div className="space-y-1">
                                            <p className="text-white">
                                                Language: <span className="text-purple-400">{user.preferences.voiceLanguage || "en-US"}</span>
                                            </p>
                                            <p className="text-white">
                                                Enabled: <span className={user.preferences.voiceEnabled ? "text-green-400" : "text-red-400"}>
                                                    {user.preferences.voiceEnabled ? "Yes" : "No"}
                                                </span>
                                            </p>
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className="text-sm font-medium text-[var(--foreground-secondary)] mb-2">Reminders</h3>
                                        <span className={`badge ${user.preferences.journalReminders ? 'badge-success' : 'badge-free'}`}>
                                            {user.preferences.journalReminders ? "Enabled" : "Disabled"}
                                        </span>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {/* Journal Entries */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.6 }}
                            className="glass-card p-6"
                        >
                            <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                                <BookOpen className="w-5 h-5 text-purple-400" />
                                Journal Entries ({entries.length})
                            </h2>

                            {entries.length > 0 ? (
                                <div className="space-y-4">
                                    {entries.map((entry, index) => (
                                        <motion.div
                                            key={entry.id}
                                            initial={{ opacity: 0, x: -20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: index * 0.05 }}
                                            className="p-4 rounded-xl bg-[var(--background-tertiary)] border border-[var(--border)] hover:border-purple-500/30 transition-colors"
                                        >
                                            <div className="flex items-start justify-between mb-3">
                                                <div className="flex items-center gap-3">
                                                    {entry.mood && (
                                                        <div className={`px-3 py-1 rounded-full bg-gradient-to-r ${getMoodColor(entry.mood)} text-white text-sm font-medium`}>
                                                            {entry.mood}
                                                        </div>
                                                    )}
                                                    {entry.niche && (
                                                        <span className="badge badge-free capitalize">{entry.niche}</span>
                                                    )}
                                                </div>
                                                <span className="text-sm text-[var(--foreground-secondary)] flex items-center gap-1">
                                                    <Clock className="w-4 h-4" />
                                                    {entry.timestamp ? format(entry.timestamp, "MMM d, yyyy 'at' h:mm a") : "—"}
                                                </span>
                                            </div>

                                            <p className="text-white leading-relaxed">{entry.content}</p>

                                            {entry.tags && entry.tags.length > 0 && (
                                                <div className="flex items-center gap-2 mt-3 flex-wrap">
                                                    <Tag className="w-4 h-4 text-[var(--foreground-secondary)]" />
                                                    {entry.tags.map((tag, i) => (
                                                        <span key={i} className="text-sm text-purple-400">#{tag}</span>
                                                    ))}
                                                </div>
                                            )}

                                            {entry.mentorInsights && entry.mentorInsights.length > 0 && (
                                                <div className="mt-3 p-3 rounded-lg bg-purple-500/10 border border-purple-500/20">
                                                    <p className="text-xs text-purple-400 font-medium mb-1 flex items-center gap-1">
                                                        <Sparkles className="w-3 h-3" />
                                                        Mentor Insights
                                                    </p>
                                                    {entry.mentorInsights.map((insight, i) => (
                                                        <p key={i} className="text-sm text-white">{insight}</p>
                                                    ))}
                                                </div>
                                            )}
                                        </motion.div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-12 text-[var(--foreground-secondary)]">
                                    <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
                                    <p>No journal entries yet</p>
                                </div>
                            )}
                        </motion.div>
                    </div>
                ) : (
                    <div className="text-center py-20 text-[var(--foreground-secondary)]">
                        User not found
                    </div>
                )}
            </main>
        </div>
    )
}
