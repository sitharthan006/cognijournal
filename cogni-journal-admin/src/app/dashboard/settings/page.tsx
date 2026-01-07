"use client"

import { useEffect, useState } from "react"
import { useAdminAuth } from "@/lib/admin-auth"
import { useRouter } from "next/navigation"
import { db } from "@/lib/firebase"
import { doc, setDoc, getDoc, deleteDoc, collection, getDocs } from "firebase/firestore"
import { motion } from "framer-motion"
import {
    Loader2,
    LayoutDashboard,
    UserCog,
    TrendingUp,
    Settings,
    LogOut,
    Plus,
    Trash2,
    Shield,
    Save,
    AlertTriangle
} from "lucide-react"
import Link from "next/link"

interface AdminUser {
    uid: string
    email: string
    addedAt: Date
}

export default function SettingsPage() {
    const { admin, isAdmin, loading: authLoading, logout } = useAdminAuth()
    const router = useRouter()
    const [admins, setAdmins] = useState<AdminUser[]>([])
    const [newAdminEmail, setNewAdminEmail] = useState("")
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

    useEffect(() => {
        if (!authLoading && !isAdmin) {
            router.push("/")
        }
    }, [authLoading, isAdmin, router])

    useEffect(() => {
        if (isAdmin) {
            fetchAdmins()
        }
    }, [isAdmin])

    const fetchAdmins = async () => {
        try {
            setLoading(true)
            const adminsRef = collection(db, "admins")
            const adminsSnap = await getDocs(adminsRef)

            const adminsList: AdminUser[] = adminsSnap.docs.map(doc => ({
                uid: doc.id,
                email: doc.data().email,
                addedAt: doc.data().addedAt?.toDate() || new Date()
            }))

            setAdmins(adminsList)
        } catch (error) {
            console.error("Error fetching admins:", error)
        } finally {
            setLoading(false)
        }
    }

    const addAdmin = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!newAdminEmail.trim()) return

        try {
            setSaving(true)
            setMessage(null)

            // Check if already exists
            const existingAdmin = admins.find(a => a.email.toLowerCase() === newAdminEmail.toLowerCase())
            if (existingAdmin) {
                setMessage({ type: "error", text: "This email is already an admin" })
                return
            }

            // Add to admins collection with email as document ID (sanitized)
            const sanitizedEmail = newAdminEmail.toLowerCase().replace(/[.@]/g, "_")
            await setDoc(doc(db, "admins", sanitizedEmail), {
                email: newAdminEmail.toLowerCase(),
                addedAt: new Date(),
                addedBy: admin?.email
            })

            setAdmins(prev => [...prev, {
                uid: sanitizedEmail,
                email: newAdminEmail.toLowerCase(),
                addedAt: new Date()
            }])

            setNewAdminEmail("")
            setMessage({ type: "success", text: "Admin added successfully" })
        } catch (error) {
            console.error("Error adding admin:", error)
            setMessage({ type: "error", text: "Failed to add admin" })
        } finally {
            setSaving(false)
        }
    }

    const removeAdmin = async (adminToRemove: AdminUser) => {
        if (adminToRemove.email === admin?.email) {
            setMessage({ type: "error", text: "You cannot remove yourself" })
            return
        }

        try {
            setSaving(true)
            setMessage(null)

            await deleteDoc(doc(db, "admins", adminToRemove.uid))

            setAdmins(prev => prev.filter(a => a.uid !== adminToRemove.uid))
            setMessage({ type: "success", text: "Admin removed successfully" })
        } catch (error) {
            console.error("Error removing admin:", error)
            setMessage({ type: "error", text: "Failed to remove admin" })
        } finally {
            setSaving(false)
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
                        <Link href="/dashboard/analytics" className="sidebar-link">
                            <TrendingUp className="w-5 h-5" />
                            Analytics
                        </Link>
                        <Link href="/dashboard/settings" className="sidebar-link active">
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
                    <h1 className="text-3xl font-bold text-white">Settings</h1>
                    <p className="text-[var(--foreground-secondary)] mt-1">
                        Manage admin users and system settings
                    </p>
                </div>

                {/* Message */}
                {message && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`mb-6 p-4 rounded-lg ${message.type === "success"
                                ? "bg-green-500/10 border border-green-500/20 text-green-400"
                                : "bg-red-500/10 border border-red-500/20 text-red-400"
                            }`}
                    >
                        {message.text}
                    </motion.div>
                )}

                <div className="space-y-6">
                    {/* Admin Management */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="glass-card p-6"
                    >
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                                <Shield className="w-6 h-6 text-white" />
                            </div>
                            <div>
                                <h2 className="text-xl font-semibold text-white">Admin Users</h2>
                                <p className="text-sm text-[var(--foreground-secondary)]">
                                    Manage who has access to the admin panel
                                </p>
                            </div>
                        </div>

                        {/* Add Admin Form */}
                        <form onSubmit={addAdmin} className="flex gap-3 mb-6">
                            <input
                                type="email"
                                placeholder="Enter admin email address..."
                                value={newAdminEmail}
                                onChange={(e) => setNewAdminEmail(e.target.value)}
                                className="input flex-1"
                                required
                            />
                            <button
                                type="submit"
                                disabled={saving}
                                className="btn btn-primary"
                            >
                                {saving ? (
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                ) : (
                                    <>
                                        <Plus className="w-5 h-5" />
                                        Add Admin
                                    </>
                                )}
                            </button>
                        </form>

                        {/* Admin List */}
                        {loading ? (
                            <div className="flex items-center justify-center py-8">
                                <Loader2 className="w-6 h-6 animate-spin text-purple-500" />
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {admins.map(adminUser => (
                                    <div
                                        key={adminUser.uid}
                                        className="flex items-center justify-between p-4 rounded-lg bg-[var(--background-tertiary)] border border-[var(--border)]"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold">
                                                {adminUser.email.charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <p className="font-medium text-white">{adminUser.email}</p>
                                                <p className="text-xs text-[var(--foreground-secondary)]">
                                                    Added {adminUser.addedAt.toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => removeAdmin(adminUser)}
                                            disabled={adminUser.email === admin?.email || saving}
                                            className={`btn btn-danger py-2 px-3 ${adminUser.email === admin?.email ? 'opacity-50 cursor-not-allowed' : ''
                                                }`}
                                            title={adminUser.email === admin?.email ? "You cannot remove yourself" : "Remove admin"}
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}

                                {admins.length === 0 && (
                                    <p className="text-center text-[var(--foreground-secondary)] py-8">
                                        No admins configured. Add one above.
                                    </p>
                                )}
                            </div>
                        )}
                    </motion.div>

                    {/* Danger Zone */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="glass-card p-6 border-red-500/20"
                    >
                        <div className="flex items-center gap-3 mb-4">
                            <AlertTriangle className="w-6 h-6 text-red-400" />
                            <h2 className="text-xl font-semibold text-white">Danger Zone</h2>
                        </div>
                        <p className="text-[var(--foreground-secondary)] mb-4">
                            These actions are irreversible. Please be careful.
                        </p>
                        <div className="flex gap-3">
                            <button
                                className="btn btn-danger"
                                onClick={() => {
                                    if (confirm("Are you sure you want to clear all analytics data? This cannot be undone.")) {
                                        setMessage({ type: "error", text: "This feature is not yet implemented for safety reasons." })
                                    }
                                }}
                            >
                                Clear Analytics Data
                            </button>
                        </div>
                    </motion.div>

                    {/* System Info */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        className="glass-card p-6"
                    >
                        <h2 className="text-xl font-semibold text-white mb-4">System Information</h2>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="p-4 rounded-lg bg-[var(--background-tertiary)]">
                                <p className="text-[var(--foreground-secondary)] text-sm">Version</p>
                                <p className="text-white font-mono">1.0.0</p>
                            </div>
                            <div className="p-4 rounded-lg bg-[var(--background-tertiary)]">
                                <p className="text-[var(--foreground-secondary)] text-sm">Environment</p>
                                <p className="text-white font-mono">Production</p>
                            </div>
                            <div className="p-4 rounded-lg bg-[var(--background-tertiary)]">
                                <p className="text-[var(--foreground-secondary)] text-sm">Firebase Project</p>
                                <p className="text-white font-mono">cognijournal-e019a</p>
                            </div>
                            <div className="p-4 rounded-lg bg-[var(--background-tertiary)]">
                                <p className="text-[var(--foreground-secondary)] text-sm">Last Updated</p>
                                <p className="text-white font-mono">{new Date().toLocaleDateString()}</p>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </main>
        </div>
    )
}
