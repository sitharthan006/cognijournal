"use client"

import { useEffect, useState } from "react"
import { useAdminAuth } from "@/lib/admin-auth"
import { useRouter } from "next/navigation"
import { db } from "@/lib/firebase"
import { collection, getDocs, doc, updateDoc } from "firebase/firestore"
import { UserData, MENTORS } from "@/lib/types"
import { motion } from "framer-motion"
import {
    Search,
    Filter,
    Download,
    Crown,
    ChevronRight,
    Loader2,
    LayoutDashboard,
    UserCog,
    TrendingUp,
    Settings,
    LogOut,
    X,
    Mail,
    Phone,
    Calendar,
    BookOpen,
    Check
} from "lucide-react"
import Link from "next/link"
import { format } from "date-fns"

export default function UsersPage() {
    const { admin, isAdmin, loading: authLoading, logout } = useAdminAuth()
    const router = useRouter()
    const [users, setUsers] = useState<UserData[]>([])
    const [filteredUsers, setFilteredUsers] = useState<UserData[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")
    const [statusFilter, setStatusFilter] = useState<"all" | "premium" | "free">("all")
    const [selectedUser, setSelectedUser] = useState<UserData | null>(null)
    const [updating, setUpdating] = useState(false)

    useEffect(() => {
        if (!authLoading && !isAdmin) {
            router.push("/")
        }
    }, [authLoading, isAdmin, router])

    useEffect(() => {
        if (isAdmin) {
            fetchUsers()
        }
    }, [isAdmin])

    useEffect(() => {
        filterUsers()
    }, [users, searchQuery, statusFilter])

    const fetchUsers = async () => {
        try {
            setLoading(true)
            const usersRef = collection(db, "users")
            const usersSnap = await getDocs(usersRef)

            const usersData: UserData[] = []

            for (const docSnap of usersSnap.docs) {
                const userData = docSnap.data()

                // Fetch entries count
                const entriesRef = collection(db, "users", docSnap.id, "entries")
                const entriesSnap = await getDocs(entriesRef)

                usersData.push({
                    uid: docSnap.id,
                    email: userData.email,
                    displayName: userData.displayName,
                    photoURL: userData.photoURL,
                    phoneNumber: userData.phoneNumber,
                    createdAt: userData.createdAt?.toDate(),
                    lastLogin: userData.lastLogin?.toDate(),
                    updatedAt: userData.updatedAt?.toDate(),
                    isOnboarded: userData.isOnboarded,
                    preferences: userData.preferences,
                    entriesCount: entriesSnap.size
                })
            }

            // Sort by creation date
            usersData.sort((a, b) => {
                const dateA = a.createdAt ? a.createdAt.getTime() : 0
                const dateB = b.createdAt ? b.createdAt.getTime() : 0
                return dateB - dateA
            })

            setUsers(usersData)
        } catch (error) {
            console.error("Error fetching users:", error)
        } finally {
            setLoading(false)
        }
    }

    const filterUsers = () => {
        let filtered = [...users]

        // Search filter
        if (searchQuery) {
            const query = searchQuery.toLowerCase()
            filtered = filtered.filter(user =>
                user.email?.toLowerCase().includes(query) ||
                user.displayName?.toLowerCase().includes(query) ||
                user.phoneNumber?.includes(query) ||
                user.uid.toLowerCase().includes(query)
            )
        }

        // Status filter
        if (statusFilter === "premium") {
            filtered = filtered.filter(user => user.preferences?.isPremium)
        } else if (statusFilter === "free") {
            filtered = filtered.filter(user => !user.preferences?.isPremium)
        }

        setFilteredUsers(filtered)
    }

    const togglePremiumStatus = async (userId: string, currentStatus: boolean) => {
        try {
            setUpdating(true)
            const userRef = doc(db, "users", userId)
            await updateDoc(userRef, {
                "preferences.isPremium": !currentStatus
            })

            // Update local state
            setUsers(prev => prev.map(user => {
                if (user.uid === userId) {
                    return {
                        ...user,
                        preferences: {
                            ...user.preferences!,
                            isPremium: !currentStatus
                        }
                    }
                }
                return user
            }))

            if (selectedUser?.uid === userId) {
                setSelectedUser(prev => prev ? {
                    ...prev,
                    preferences: {
                        ...prev.preferences!,
                        isPremium: !currentStatus
                    }
                } : null)
            }
        } catch (error) {
            console.error("Error updating premium status:", error)
        } finally {
            setUpdating(false)
        }
    }

    const exportUsers = () => {
        const csvData = users.map(user => ({
            UID: user.uid,
            Email: user.email || "",
            Name: user.displayName || "",
            Phone: user.phoneNumber || "",
            Premium: user.preferences?.isPremium ? "Yes" : "No",
            Entries: user.entriesCount || 0,
            CreatedAt: user.createdAt ? format(user.createdAt, "yyyy-MM-dd") : "",
            LastLogin: user.lastLogin ? format(user.lastLogin, "yyyy-MM-dd") : ""
        }))

        const headers = Object.keys(csvData[0] || {}).join(",")
        const rows = csvData.map(row => Object.values(row).join(","))
        const csv = [headers, ...rows].join("\n")

        const blob = new Blob([csv], { type: "text/csv" })
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `cognijournal-users-${format(new Date(), "yyyy-MM-dd")}.csv`
        a.click()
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
                {/* Header */}
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-white">User Management</h1>
                        <p className="text-[var(--foreground-secondary)] mt-1">
                            View and manage all registered users
                        </p>
                    </div>
                    <button onClick={exportUsers} className="btn btn-secondary">
                        <Download className="w-4 h-4" />
                        Export CSV
                    </button>
                </div>

                {/* Filters */}
                <div className="flex gap-4 mb-6">
                    <div className="flex-1 relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--foreground-secondary)]" />
                        <input
                            type="text"
                            placeholder="Search by name, email, phone, or UID..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="input pl-12"
                        />
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={() => setStatusFilter("all")}
                            className={`btn ${statusFilter === "all" ? "btn-primary" : "btn-secondary"}`}
                        >
                            All ({users.length})
                        </button>
                        <button
                            onClick={() => setStatusFilter("premium")}
                            className={`btn ${statusFilter === "premium" ? "btn-primary" : "btn-secondary"}`}
                        >
                            <Crown className="w-4 h-4" />
                            Premium ({users.filter(u => u.preferences?.isPremium).length})
                        </button>
                        <button
                            onClick={() => setStatusFilter("free")}
                            className={`btn ${statusFilter === "free" ? "btn-primary" : "btn-secondary"}`}
                        >
                            Free ({users.filter(u => !u.preferences?.isPremium).length})
                        </button>
                    </div>
                </div>

                {/* Users Table */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-card overflow-hidden"
                >
                    {loading ? (
                        <div className="flex items-center justify-center py-20">
                            <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
                        </div>
                    ) : (
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>User</th>
                                    <th>Contact</th>
                                    <th>Status</th>
                                    <th>Entries</th>
                                    <th>Joined</th>
                                    <th>Last Active</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredUsers.map((user) => (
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
                                                    <p className="text-xs text-[var(--foreground-secondary)]">
                                                        {user.uid.slice(0, 12)}...
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <div className="space-y-1">
                                                {user.email && (
                                                    <p className="text-sm text-white flex items-center gap-1">
                                                        <Mail className="w-3 h-3 text-[var(--foreground-secondary)]" />
                                                        {user.email}
                                                    </p>
                                                )}
                                                {user.phoneNumber && (
                                                    <p className="text-sm text-white flex items-center gap-1">
                                                        <Phone className="w-3 h-3 text-[var(--foreground-secondary)]" />
                                                        {user.phoneNumber}
                                                    </p>
                                                )}
                                            </div>
                                        </td>
                                        <td>
                                            <button
                                                onClick={() => togglePremiumStatus(user.uid, user.preferences?.isPremium || false)}
                                                disabled={updating}
                                                className={`badge cursor-pointer transition-all hover:scale-105 ${user.preferences?.isPremium ? 'badge-premium' : 'badge-free'}`}
                                            >
                                                {user.preferences?.isPremium ? (
                                                    <>
                                                        <Crown className="w-3 h-3 mr-1" />
                                                        Premium
                                                    </>
                                                ) : 'Free'}
                                            </button>
                                        </td>
                                        <td className="text-white">
                                            <div className="flex items-center gap-1">
                                                <BookOpen className="w-4 h-4 text-[var(--foreground-secondary)]" />
                                                {user.entriesCount || 0}
                                            </div>
                                        </td>
                                        <td className="text-[var(--foreground-secondary)]">
                                            {user.createdAt ? format(user.createdAt, "MMM d, yyyy") : "—"}
                                        </td>
                                        <td className="text-[var(--foreground-secondary)]">
                                            {user.lastLogin ? format(user.lastLogin, "MMM d, yyyy") : "Never"}
                                        </td>
                                        <td>
                                            <button
                                                onClick={() => setSelectedUser(user)}
                                                className="btn btn-secondary text-sm py-2 px-3"
                                            >
                                                View Details
                                                <ChevronRight className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}

                    {!loading && filteredUsers.length === 0 && (
                        <div className="text-center py-20 text-[var(--foreground-secondary)]">
                            No users found matching your criteria
                        </div>
                    )}
                </motion.div>
            </main>

            {/* User Detail Modal */}
            {selectedUser && (
                <UserDetailModal
                    user={selectedUser}
                    onClose={() => setSelectedUser(null)}
                    onTogglePremium={togglePremiumStatus}
                    updating={updating}
                />
            )}
        </div>
    )
}

interface UserDetailModalProps {
    user: UserData
    onClose: () => void
    onTogglePremium: (userId: string, currentStatus: boolean) => void
    updating: boolean
}

function UserDetailModal({ user, onClose, onTogglePremium, updating }: UserDetailModalProps) {
    const [entries, setEntries] = useState<any[]>([])
    const [loadingEntries, setLoadingEntries] = useState(true)

    useEffect(() => {
        fetchUserEntries()
    }, [user.uid])

    const fetchUserEntries = async () => {
        try {
            setLoadingEntries(true)
            const entriesRef = collection(db, "users", user.uid, "entries")
            const entriesSnap = await getDocs(entriesRef)

            const entriesData = entriesSnap.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                timestamp: doc.data().timestamp?.toDate()
            }))

            // Sort by timestamp desc
            entriesData.sort((a, b) => {
                const dateA = a.timestamp ? a.timestamp.getTime() : 0
                const dateB = b.timestamp ? b.timestamp.getTime() : 0
                return dateB - dateA
            })

            setEntries(entriesData)
        } catch (error) {
            console.error("Error fetching entries:", error)
        } finally {
            setLoadingEntries(false)
        }
    }

    const getMentorName = (mentorId: string) => {
        const mentor = MENTORS.find(m => m.id === mentorId)
        return mentor?.name || mentorId
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="modal-content"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-start justify-between p-6 border-b border-[var(--border)]">
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-2xl font-bold">
                            {user.displayName?.charAt(0) || user.email?.charAt(0) || "U"}
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-white">
                                {user.displayName || "Unnamed User"}
                            </h2>
                            <p className="text-[var(--foreground-secondary)]">{user.email}</p>
                            <p className="text-xs text-[var(--foreground-secondary)] mt-1">
                                UID: {user.uid}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-[var(--foreground-secondary)] hover:text-white"
                    >
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6 max-h-[60vh] overflow-y-auto">
                    {/* User Info Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="stat-card text-center">
                            <BookOpen className="w-6 h-6 text-purple-400 mx-auto mb-2" />
                            <p className="text-2xl font-bold text-white">{user.entriesCount || 0}</p>
                            <p className="text-xs text-[var(--foreground-secondary)]">Total Entries</p>
                        </div>
                        <div className="stat-card text-center">
                            <Calendar className="w-6 h-6 text-blue-400 mx-auto mb-2" />
                            <p className="text-sm font-bold text-white">
                                {user.createdAt ? format(user.createdAt, "MMM d, yyyy") : "—"}
                            </p>
                            <p className="text-xs text-[var(--foreground-secondary)]">Joined</p>
                        </div>
                        <div className="stat-card text-center">
                            <Calendar className="w-6 h-6 text-green-400 mx-auto mb-2" />
                            <p className="text-sm font-bold text-white">
                                {user.lastLogin ? format(user.lastLogin, "MMM d, yyyy") : "Never"}
                            </p>
                            <p className="text-xs text-[var(--foreground-secondary)]">Last Active</p>
                        </div>
                        <div className="stat-card text-center">
                            <Check className="w-6 h-6 text-amber-400 mx-auto mb-2" />
                            <p className="text-sm font-bold text-white">
                                {user.isOnboarded ? "Yes" : "No"}
                            </p>
                            <p className="text-xs text-[var(--foreground-secondary)]">Onboarded</p>
                        </div>
                    </div>

                    {/* Subscription Status */}
                    <div className="glass-card p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="font-semibold text-white">Subscription Status</h3>
                                <p className="text-sm text-[var(--foreground-secondary)]">
                                    {user.preferences?.isPremium
                                        ? "User has premium access to all features"
                                        : "User is on the free plan"
                                    }
                                </p>
                            </div>
                            <button
                                onClick={() => onTogglePremium(user.uid, user.preferences?.isPremium || false)}
                                disabled={updating}
                                className={`btn ${user.preferences?.isPremium ? 'btn-danger' : 'btn-primary'}`}
                            >
                                {updating ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : user.preferences?.isPremium ? (
                                    <>Revoke Premium</>
                                ) : (
                                    <>
                                        <Crown className="w-4 h-4" />
                                        Grant Premium
                                    </>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Preferences */}
                    {user.preferences && (
                        <div className="glass-card p-4">
                            <h3 className="font-semibold text-white mb-3">User Preferences</h3>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                    <p className="text-[var(--foreground-secondary)]">Selected Niches</p>
                                    <div className="flex gap-2 mt-1">
                                        {user.preferences.selectedNiches?.map(niche => (
                                            <span key={niche} className="badge badge-success capitalize">{niche}</span>
                                        )) || <span className="text-white">None</span>}
                                    </div>
                                </div>
                                <div>
                                    <p className="text-[var(--foreground-secondary)]">Active Mentors</p>
                                    <div className="flex gap-2 mt-1 flex-wrap">
                                        {user.preferences.activeMentors?.map(mentorId => (
                                            <span key={mentorId} className="badge badge-warning">
                                                {getMentorName(mentorId)}
                                            </span>
                                        )) || <span className="text-white">None</span>}
                                    </div>
                                </div>
                                <div>
                                    <p className="text-[var(--foreground-secondary)]">Primary Mentor</p>
                                    <p className="text-white mt-1">
                                        {user.preferences.primaryMentor
                                            ? getMentorName(user.preferences.primaryMentor)
                                            : "None selected"
                                        }
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[var(--foreground-secondary)]">Voice Language</p>
                                    <p className="text-white mt-1">{user.preferences.voiceLanguage || "en-US"}</p>
                                </div>
                                <div>
                                    <p className="text-[var(--foreground-secondary)]">Voice Enabled</p>
                                    <p className="text-white mt-1">{user.preferences.voiceEnabled ? "Yes" : "No"}</p>
                                </div>
                                <div>
                                    <p className="text-[var(--foreground-secondary)]">Reminders</p>
                                    <p className="text-white mt-1">{user.preferences.journalReminders ? "Enabled" : "Disabled"}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Recent Entries */}
                    <div className="glass-card p-4">
                        <h3 className="font-semibold text-white mb-3">Recent Journal Entries</h3>
                        {loadingEntries ? (
                            <div className="flex items-center justify-center py-8">
                                <Loader2 className="w-6 h-6 animate-spin text-purple-500" />
                            </div>
                        ) : entries.length > 0 ? (
                            <div className="space-y-3 max-h-64 overflow-y-auto">
                                {entries.slice(0, 10).map(entry => (
                                    <div
                                        key={entry.id}
                                        className="p-3 rounded-lg bg-[var(--background-tertiary)] border border-[var(--border)]"
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="flex items-center gap-2">
                                                {entry.mood && (
                                                    <span className="badge badge-success">{entry.mood}</span>
                                                )}
                                                {entry.niche && (
                                                    <span className="badge badge-warning capitalize">{entry.niche}</span>
                                                )}
                                            </div>
                                            <span className="text-xs text-[var(--foreground-secondary)]">
                                                {entry.timestamp ? format(entry.timestamp, "MMM d, yyyy h:mm a") : "—"}
                                            </span>
                                        </div>
                                        <p className="text-sm text-white line-clamp-3">{entry.content}</p>
                                        {entry.tags && entry.tags.length > 0 && (
                                            <div className="flex gap-1 mt-2 flex-wrap">
                                                {entry.tags.map((tag: string, i: number) => (
                                                    <span key={i} className="text-xs text-purple-400">#{tag}</span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-center text-[var(--foreground-secondary)] py-8">
                                No journal entries yet
                            </p>
                        )}
                    </div>
                </div>
            </motion.div>
        </div>
    )
}
