"use client"

import { useEffect, useState } from "react"
import { useAdminAuth } from "@/lib/admin-auth"
import { useRouter } from "next/navigation"
import { db } from "@/lib/firebase"
import { collection, getDocs } from "firebase/firestore"
import { motion } from "framer-motion"
import {
    Loader2,
    LayoutDashboard,
    UserCog,
    TrendingUp,
    Settings,
    LogOut,
    Users,
    Crown,
    BookOpen,
    Calendar
} from "lucide-react"
import Link from "next/link"
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    BarChart,
    Bar,
    Legend
} from "recharts"
import { format, subDays, startOfDay, isAfter } from "date-fns"

interface AnalyticsData {
    totalUsers: number
    premiumUsers: number
    freeUsers: number
    totalEntries: number
    onboardedUsers: number
    notOnboardedUsers: number
    userGrowth: { date: string; users: number }[]
    entriesPerDay: { date: string; entries: number }[]
    nicheDistribution: { name: string; value: number }[]
    mentorUsage: { name: string; count: number }[]
}

const COLORS = ['#8b5cf6', '#ec4899', '#f59e0b', '#22c55e', '#06b6d4', '#6366f1']

export default function AnalyticsPage() {
    const { admin, isAdmin, loading: authLoading, logout } = useAdminAuth()
    const router = useRouter()
    const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (!authLoading && !isAdmin) {
            router.push("/")
        }
    }, [authLoading, isAdmin, router])

    useEffect(() => {
        if (isAdmin) {
            fetchAnalytics()
        }
    }, [isAdmin])

    const fetchAnalytics = async () => {
        try {
            setLoading(true)

            const usersRef = collection(db, "users")
            const usersSnap = await getDocs(usersRef)

            let totalUsers = 0
            let premiumUsers = 0
            let onboardedUsers = 0
            let totalEntries = 0

            const nicheCount: Record<string, number> = { productivity: 0, wellness: 0, creativity: 0 }
            const mentorCount: Record<string, number> = {}
            const userCreationDates: Date[] = []
            const entryDates: Date[] = []

            for (const userDoc of usersSnap.docs) {
                totalUsers++
                const userData = userDoc.data()

                if (userData.preferences?.isPremium) premiumUsers++
                if (userData.isOnboarded) onboardedUsers++

                if (userData.createdAt) {
                    userCreationDates.push(userData.createdAt.toDate())
                }

                // Count niches
                userData.preferences?.selectedNiches?.forEach((niche: string) => {
                    if (nicheCount[niche] !== undefined) {
                        nicheCount[niche]++
                    }
                })

                // Count mentors
                userData.preferences?.activeMentors?.forEach((mentor: string) => {
                    mentorCount[mentor] = (mentorCount[mentor] || 0) + 1
                })

                // Fetch entries
                const entriesRef = collection(db, "users", userDoc.id, "entries")
                const entriesSnap = await getDocs(entriesRef)
                totalEntries += entriesSnap.size

                entriesSnap.docs.forEach(entryDoc => {
                    const entryData = entryDoc.data()
                    if (entryData.timestamp) {
                        entryDates.push(entryData.timestamp.toDate())
                    }
                })
            }

            // Calculate user growth over last 30 days
            const last30Days = Array.from({ length: 30 }, (_, i) => {
                const date = subDays(new Date(), 29 - i)
                return {
                    date: format(date, "MMM d"),
                    fullDate: startOfDay(date),
                    users: 0
                }
            })

            userCreationDates.forEach(createdAt => {
                const dayStart = startOfDay(createdAt)
                const dayIndex = last30Days.findIndex(d =>
                    format(d.fullDate, "yyyy-MM-dd") === format(dayStart, "yyyy-MM-dd")
                )
                if (dayIndex !== -1) {
                    last30Days[dayIndex].users++
                }
            })

            // Cumulative user count
            let cumulative = 0
            const userGrowth = last30Days.map(day => {
                cumulative += day.users
                return { date: day.date, users: cumulative }
            })

            // Entries per day over last 14 days
            const last14Days = Array.from({ length: 14 }, (_, i) => {
                const date = subDays(new Date(), 13 - i)
                return {
                    date: format(date, "MMM d"),
                    fullDate: startOfDay(date),
                    entries: 0
                }
            })

            entryDates.forEach(entryDate => {
                const dayStart = startOfDay(entryDate)
                const dayIndex = last14Days.findIndex(d =>
                    format(d.fullDate, "yyyy-MM-dd") === format(dayStart, "yyyy-MM-dd")
                )
                if (dayIndex !== -1) {
                    last14Days[dayIndex].entries++
                }
            })

            const entriesPerDay = last14Days.map(day => ({
                date: day.date,
                entries: day.entries
            }))

            // Niche distribution
            const nicheDistribution = Object.entries(nicheCount)
                .filter(([_, count]) => count > 0)
                .map(([name, value]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), value }))

            // Mentor usage
            const mentorUsage = Object.entries(mentorCount)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 6)
                .map(([name, count]) => ({
                    name: name.charAt(0).toUpperCase() + name.slice(1),
                    count
                }))

            setAnalytics({
                totalUsers,
                premiumUsers,
                freeUsers: totalUsers - premiumUsers,
                totalEntries,
                onboardedUsers,
                notOnboardedUsers: totalUsers - onboardedUsers,
                userGrowth,
                entriesPerDay,
                nicheDistribution,
                mentorUsage
            })
        } catch (error) {
            console.error("Error fetching analytics:", error)
        } finally {
            setLoading(false)
        }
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
                        <Link href="/dashboard/users" className="sidebar-link">
                            <UserCog className="w-5 h-5" />
                            User Management
                        </Link>
                        <Link href="/dashboard/analytics" className="sidebar-link active">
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
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-white">Analytics</h1>
                    <p className="text-[var(--foreground-secondary)] mt-1">
                        Platform insights and usage statistics
                    </p>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
                    </div>
                ) : analytics ? (
                    <div className="space-y-6">
                        {/* Quick Stats */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="stat-card"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center">
                                        <Users className="w-6 h-6 text-white" />
                                    </div>
                                    <div>
                                        <p className="text-2xl font-bold text-white">{analytics.totalUsers}</p>
                                        <p className="text-sm text-[var(--foreground-secondary)]">Total Users</p>
                                    </div>
                                </div>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.1 }}
                                className="stat-card"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center">
                                        <Crown className="w-6 h-6 text-white" />
                                    </div>
                                    <div>
                                        <p className="text-2xl font-bold text-white">{analytics.premiumUsers}</p>
                                        <p className="text-sm text-[var(--foreground-secondary)]">Premium Users</p>
                                    </div>
                                </div>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.2 }}
                                className="stat-card"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-pink-500 to-rose-500 flex items-center justify-center">
                                        <BookOpen className="w-6 h-6 text-white" />
                                    </div>
                                    <div>
                                        <p className="text-2xl font-bold text-white">{analytics.totalEntries}</p>
                                        <p className="text-sm text-[var(--foreground-secondary)]">Total Entries</p>
                                    </div>
                                </div>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.3 }}
                                className="stat-card"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center">
                                        <Calendar className="w-6 h-6 text-white" />
                                    </div>
                                    <div>
                                        <p className="text-2xl font-bold text-white">
                                            {Math.round((analytics.onboardedUsers / analytics.totalUsers) * 100) || 0}%
                                        </p>
                                        <p className="text-sm text-[var(--foreground-secondary)]">Onboarding Rate</p>
                                    </div>
                                </div>
                            </motion.div>
                        </div>

                        {/* Charts Row 1 */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* User Growth Chart */}
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.4 }}
                                className="glass-card p-6"
                            >
                                <h3 className="text-lg font-semibold text-white mb-4">User Growth (30 days)</h3>
                                <ResponsiveContainer width="100%" height={300}>
                                    <LineChart data={analytics.userGrowth}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                                        <XAxis
                                            dataKey="date"
                                            stroke="#71717a"
                                            tick={{ fontSize: 12 }}
                                            interval="preserveStartEnd"
                                        />
                                        <YAxis stroke="#71717a" tick={{ fontSize: 12 }} />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: '#1a1a24',
                                                border: '1px solid #27272a',
                                                borderRadius: '8px'
                                            }}
                                        />
                                        <Line
                                            type="monotone"
                                            dataKey="users"
                                            stroke="#8b5cf6"
                                            strokeWidth={3}
                                            dot={false}
                                        />
                                    </LineChart>
                                </ResponsiveContainer>
                            </motion.div>

                            {/* Entries Per Day Chart */}
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.5 }}
                                className="glass-card p-6"
                            >
                                <h3 className="text-lg font-semibold text-white mb-4">Entries Per Day (14 days)</h3>
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={analytics.entriesPerDay}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                                        <XAxis
                                            dataKey="date"
                                            stroke="#71717a"
                                            tick={{ fontSize: 12 }}
                                        />
                                        <YAxis stroke="#71717a" tick={{ fontSize: 12 }} />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: '#1a1a24',
                                                border: '1px solid #27272a',
                                                borderRadius: '8px'
                                            }}
                                        />
                                        <Bar dataKey="entries" fill="#ec4899" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </motion.div>
                        </div>

                        {/* Charts Row 2 */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            {/* User Distribution Pie */}
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.6 }}
                                className="glass-card p-6"
                            >
                                <h3 className="text-lg font-semibold text-white mb-4">User Distribution</h3>
                                <ResponsiveContainer width="100%" height={250}>
                                    <PieChart>
                                        <Pie
                                            data={[
                                                { name: 'Premium', value: analytics.premiumUsers },
                                                { name: 'Free', value: analytics.freeUsers }
                                            ]}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={80}
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            <Cell fill="#f59e0b" />
                                            <Cell fill="#6b7280" />
                                        </Pie>
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: '#1a1a24',
                                                border: '1px solid #27272a',
                                                borderRadius: '8px'
                                            }}
                                        />
                                        <Legend />
                                    </PieChart>
                                </ResponsiveContainer>
                            </motion.div>

                            {/* Niche Distribution */}
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.7 }}
                                className="glass-card p-6"
                            >
                                <h3 className="text-lg font-semibold text-white mb-4">Niche Distribution</h3>
                                <ResponsiveContainer width="100%" height={250}>
                                    <PieChart>
                                        <Pie
                                            data={analytics.nicheDistribution}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={80}
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            {analytics.nicheDistribution.map((_, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: '#1a1a24',
                                                border: '1px solid #27272a',
                                                borderRadius: '8px'
                                            }}
                                        />
                                        <Legend />
                                    </PieChart>
                                </ResponsiveContainer>
                            </motion.div>

                            {/* Mentor Usage */}
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.8 }}
                                className="glass-card p-6"
                            >
                                <h3 className="text-lg font-semibold text-white mb-4">Top Mentors</h3>
                                <div className="space-y-3">
                                    {analytics.mentorUsage.map((mentor, index) => (
                                        <div key={mentor.name} className="flex items-center gap-3">
                                            <div
                                                className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold"
                                                style={{ backgroundColor: COLORS[index % COLORS.length] }}
                                            >
                                                {index + 1}
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center justify-between mb-1">
                                                    <span className="text-white">{mentor.name}</span>
                                                    <span className="text-[var(--foreground-secondary)] text-sm">{mentor.count} users</span>
                                                </div>
                                                <div className="h-2 bg-[var(--background-tertiary)] rounded-full overflow-hidden">
                                                    <div
                                                        className="h-full rounded-full transition-all"
                                                        style={{
                                                            width: `${(mentor.count / (analytics.mentorUsage[0]?.count || 1)) * 100}%`,
                                                            backgroundColor: COLORS[index % COLORS.length]
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    {analytics.mentorUsage.length === 0 && (
                                        <p className="text-center text-[var(--foreground-secondary)] py-4">
                                            No mentor data available
                                        </p>
                                    )}
                                </div>
                            </motion.div>
                        </div>
                    </div>
                ) : null}
            </main>
        </div>
    )
}
