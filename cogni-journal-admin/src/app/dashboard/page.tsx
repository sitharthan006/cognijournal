"use client"

import { useEffect, useState } from "react"
import { useAdminAuth } from "@/lib/admin-auth"
import { useRouter } from "next/navigation"
import { db } from "@/lib/firebase"
import { collection, getDocs, query, orderBy, limit, Timestamp } from "firebase/firestore"
import { UserData, UserStats } from "@/lib/types"
import { motion } from "framer-motion"
import {
    Users,
    Crown,
    Activity,
    BookOpen,
    TrendingUp,
    ArrowUpRight,
    LogOut,
    Settings,
    LayoutDashboard,
    UserCog,
    ChevronRight,
    Loader2
} from "lucide-react"
import Link from "next/link"

export default function DashboardPage() {
    const { admin, isAdmin, loading: authLoading, logout } = useAdminAuth()
    const router = useRouter()
    const [stats, setStats] = useState<UserStats>({
        totalUsers: 0,
        premiumUsers: 0,
        activeToday: 0,
        totalEntries: 0
    })
    const [recentUsers, setRecentUsers] = useState<UserData[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (!authLoading && !isAdmin) {
            router.push("/")
        }
    }, [authLoading, isAdmin, router])

    useEffect(() => {
        if (isAdmin) {
            fetchDashboardData()
        }
    }, [isAdmin])

    const fetchDashboardData = async () => {
        try {
            setLoading(true)

            // Fetch all users
            const usersRef = collection(db, "users")
            const usersSnap = await getDocs(usersRef)

            let totalUsers = 0
            let premiumUsers = 0
            let activeToday = 0
            let totalEntries = 0
            const users: UserData[] = []

            const today = new Date()
            today.setHours(0, 0, 0, 0)
            const todayTimestamp = Timestamp.fromDate(today)

            for (const doc of usersSnap.docs) {
                const userData = doc.data()
                totalUsers++

                if (userData.preferences?.isPremium) {
                    premiumUsers++
                }

                // Check if active today
                if (userData.lastLogin && userData.lastLogin.toDate() >= today) {
                    activeToday++
                }

                // Count entries for this user
                const entriesRef = collection(db, "users", doc.id, "entries")
                const entriesSnap = await getDocs(entriesRef)
                totalEntries += entriesSnap.size

                users.push({
                    uid: doc.id,
                    email: userData.email,
                    displayName: userData.displayName,
                    photoURL: userData.photoURL,
                    phoneNumber: userData.phoneNumber,
                    createdAt: userData.createdAt?.toDate(),
                    lastLogin: userData.lastLogin?.toDate(),
                    isOnboarded: userData.isOnboarded,
                    preferences: userData.preferences,
                    entriesCount: entriesSnap.size
                })
            }

            setStats({ totalUsers, premiumUsers, activeToday, totalEntries })

            // Sort by lastLogin and get recent 5
            users.sort((a, b) => {
                const dateA = a.lastLogin ? a.lastLogin.getTime() : 0
                const dateB = b.lastLogin ? b.lastLogin.getTime() : 0
                return dateB - dateA
            })
            setRecentUsers(users.slice(0, 5))

        } catch (error) {
            console.error("Error fetching dashboard data:", error)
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

    const statCards = [
        {
            label: "Total Users",
            value: stats.totalUsers,
            icon: Users,
            color: "from-purple-500 to-indigo-500",
            change: "+12%"
        },
        {
            label: "Premium Users",
            value: stats.premiumUsers,
            icon: Crown,
            color: "from-amber-500 to-orange-500",
            change: "+8%"
        },
        {
            label: "Active Today",
            value: stats.activeToday,
            icon: Activity,
            color: "from-green-500 to-emerald-500",
            change: "+23%"
        },
        {
            label: "Total Entries",
            value: stats.totalEntries,
            icon: BookOpen,
            color: "from-pink-500 to-rose-500",
            change: "+15%"
        },
    ]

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
                        <Link href="/dashboard" className="sidebar-link active">
                            <LayoutDashboard className="w-5 h-5" />
                            Dashboard
                        </Link>
                        <Link href="/dashboard/users" className="sidebar-link">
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

                {/* Admin Info */}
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
                    <button
                        onClick={logout}
                        className="btn btn-secondary w-full text-sm"
                    >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 ml-[280px] p-8">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-white">Dashboard</h1>
                    <p className="text-[var(--foreground-secondary)] mt-1">
                        Welcome back! Here's an overview of your platform.
                    </p>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    {statCards.map((stat, index) => (
                        <motion.div
                            key={stat.label}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="stat-card"
                        >
                            <div className="flex items-start justify-between mb-4">
                                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center`}>
                                    <stat.icon className="w-6 h-6 text-white" />
                                </div>
                                <span className="flex items-center text-green-400 text-sm">
                                    <ArrowUpRight className="w-4 h-4" />
                                    {stat.change}
                                </span>
                            </div>
                            <div>
                                <p className="text-3xl font-bold text-white">
                                    {loading ? "..." : stat.value.toLocaleString()}
                                </p>
                                <p className="text-[var(--foreground-secondary)] text-sm mt-1">{stat.label}</p>
                            </div>
                        </motion.div>
                    ))}
                </div>

                {/* Recent Users */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="glass-card p-6"
                >
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-semibold text-white">Recent Users</h2>
                        <Link
                            href="/dashboard/users"
                            className="text-purple-400 hover:text-purple-300 text-sm flex items-center gap-1"
                        >
                            View all
                            <ChevronRight className="w-4 h-4" />
                        </Link>
                    </div>

                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
                        </div>
                    ) : (
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>User</th>
                                    <th>Status</th>
                                    <th>Entries</th>
                                    <th>Last Active</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {recentUsers.map((user) => (
                                    <tr key={user.uid}>
                                        <td>
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-medium">
                                                    {user.displayName?.charAt(0) || user.email?.charAt(0) || "U"}
                                                </div>
                                                <div>
                                                    <p className="font-medium text-white">
                                                        {user.displayName || "Unnamed User"}
                                                    </p>
                                                    <p className="text-sm text-[var(--foreground-secondary)]">
                                                        {user.email || user.phoneNumber || "No contact"}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <span className={`badge ${user.preferences?.isPremium ? 'badge-premium' : 'badge-free'}`}>
                                                {user.preferences?.isPremium ? 'Premium' : 'Free'}
                                            </span>
                                        </td>
                                        <td className="text-white">{user.entriesCount || 0}</td>
                                        <td className="text-[var(--foreground-secondary)]">
                                            {user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : "Never"}
                                        </td>
                                        <td>
                                            <Link
                                                href={`/dashboard/users/${user.uid}`}
                                                className="text-purple-400 hover:text-purple-300"
                                            >
                                                <ChevronRight className="w-5 h-5" />
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </motion.div>
            </main>
        </div>
    )
}
