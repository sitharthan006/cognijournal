"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { MobileShell } from "@/components/shared/mobile-shell"
import { BottomNav } from "@/components/shared/bottom-nav"
import { useApp, AI_AGENTS, NICHE_THEMES } from "@/lib/app-context"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Mail, User, Fingerprint, LogOut, ChevronLeft, Edit2, Check, X, Camera, Crown } from "lucide-react"

export default function ProfilePage() {
    const router = useRouter()
    const { user, logout, updateUserProfile } = useAuth()
    const { state } = useApp()
    const [isEditing, setIsEditing] = useState(false)
    const [newName, setNewName] = useState("")
    const [isSaving, setIsSaving] = useState(false)

    const handleStartEdit = () => {
        setNewName(user?.displayName || "")
        setIsEditing(true)
    }

    const handleSaveProfile = async () => {
        if (!newName.trim()) return
        setIsSaving(true)
        try {
            await updateUserProfile({ displayName: newName })
            setIsEditing(false)
        } catch (error) {
            console.error("Failed to update profile", error)
        } finally {
            setIsSaving(false)
        }
    }

    if (!user) {
        return (
            <MobileShell>
                <div className="h-full flex flex-col items-center justify-center p-6 text-center">
                    <h2 className="text-xl font-semibold mb-2">Not Signed In</h2>
                    <p className="text-muted-foreground mb-4">Please log in to view your profile.</p>
                    <Button onClick={() => router.push("/login")}>Go to Login</Button>
                </div>
            </MobileShell>
        )
    }

    return (
        <MobileShell>
            <div className="h-full flex flex-col pb-24">
                {/* Header */}
                <div className="px-6 pt-6 pb-4 flex items-center gap-2">
                    <button
                        onClick={() => router.back()}
                        className="p-2 -ml-2 rounded-full hover:bg-muted/50 transition-colors"
                    >
                        <ChevronLeft size={24} />
                    </button>
                    <motion.h1
                        initial={{ x: -10, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        className="text-2xl font-semibold text-foreground"
                    >
                        My Profile
                    </motion.h1>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-auto px-6 space-y-6 mobile-scroll">

                    {/* Avatar Section */}
                    <motion.div
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        className="flex flex-col items-center justify-center py-6"
                    >
                        <div className="relative">
                            <Avatar className="w-24 h-24 border-4 border-background shadow-lg">
                                <AvatarImage src={user.photoURL || ""} alt={user.displayName || "User"} />
                                <AvatarFallback className="text-2xl bg-primary/10 text-primary">
                                    {user.displayName?.charAt(0) || user.email?.charAt(0) || "U"}
                                </AvatarFallback>
                            </Avatar>
                            <div className="absolute bottom-0 right-0 w-6 h-6 bg-green-500 rounded-full border-2 border-background" />
                        </div>

                        {isEditing ? (
                            <div className="mt-4 flex items-center gap-2">
                                <Input
                                    value={newName}
                                    onChange={(e) => setNewName(e.target.value)}
                                    className="h-9 text-center font-bold text-lg w-48"
                                    placeholder="Your Name"
                                />
                                <Button size="icon" variant="ghost" className="h-9 w-9 text-green-600" onClick={handleSaveProfile} disabled={isSaving}>
                                    <Check size={18} />
                                </Button>
                                <Button size="icon" variant="ghost" className="h-9 w-9 text-red-500" onClick={() => setIsEditing(false)}>
                                    <X size={18} />
                                </Button>
                            </div>
                        ) : (
                            <div className="mt-4 flex items-center gap-2">
                                <h2 className="text-xl font-bold">{user.displayName || "Anonymous User"}</h2>
                                <button onClick={handleStartEdit} className="text-muted-foreground hover:text-primary transition-colors">
                                    <Edit2 size={16} />
                                </button>
                            </div>
                        )}
                        <p className="text-sm text-muted-foreground">Free Plan Member</p>
                    </motion.div>

                    {/* Details Cards */}
                    <div className="space-y-4">
                        <motion.div
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.1 }}
                            className="p-4 rounded-xl bg-secondary/50 border border-border flex items-center gap-4"
                        >
                            <div className="p-2 rounded-full bg-blue-100 text-blue-600">
                                <Mail size={20} />
                            </div>
                            <div className="overflow-hidden">
                                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Email</p>
                                <p className="text-sm font-medium truncate">{user.email}</p>
                            </div>
                        </motion.div>

                        <motion.div
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.2 }}
                            className="p-4 rounded-xl bg-secondary/50 border border-border flex items-center gap-4"
                        >
                            <div className="p-2 rounded-full bg-purple-100 text-purple-600">
                                <Fingerprint size={20} />
                            </div>
                            <div className="overflow-hidden">
                                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">User ID</p>
                                <p className="text-xs font-mono text-muted-foreground truncate">{user.uid}</p>
                            </div>
                        </motion.div>
                    </div>

                    {/* Actions */}
                    <motion.div
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.3 }}
                        className="pt-4 space-y-3"
                    >
                        {!state.userPreferences.isPremium && (
                            <Button
                                className="w-full h-12 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 border-none"
                                onClick={() => router.push("/premium")}
                            >
                                <Crown size={16} className="mr-2" />
                                Upgrade to Premium
                            </Button>
                        )}

                        <Button
                            variant="outline"
                            className="w-full text-red-600 border-red-200 hover:bg-red-50 bg-transparent h-12"
                            onClick={() => logout()}
                        >
                            <LogOut size={16} className="mr-2" />
                            Sign Out from Device
                        </Button>
                    </motion.div>

                </div>

                <BottomNav />
            </div>
        </MobileShell>
    )
}
