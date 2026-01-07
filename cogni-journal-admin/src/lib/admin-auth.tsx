"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import {
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signInWithPopup,
    GoogleAuthProvider,
    signOut,
    type User
} from "firebase/auth"
import { doc, getDoc } from "firebase/firestore"
import { auth, db } from "./firebase"

// Note: For development, set ALLOW_ALL_AUTHENTICATED to true
// For production, set it to false and configure admin emails below or in the Settings page
const ALLOW_ALL_AUTHENTICATED = true

// Admin emails - add your admin email here (only used when ALLOW_ALL_AUTHENTICATED is false)
const ADMIN_EMAILS: string[] = [
    // "admin@cognijournal.com",
    // Add more admin emails as needed
]

interface AdminAuthContextType {
    admin: User | null
    loading: boolean
    isAdmin: boolean
    error: string | null
    signIn: (email: string, password: string) => Promise<void>
    signInWithGoogle: () => Promise<void>
    logout: () => Promise<void>
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined)

export function AdminAuthProvider({ children }: { children: ReactNode }) {
    const [admin, setAdmin] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)
    const [isAdmin, setIsAdmin] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                // In dev mode, allow all authenticated users
                if (ALLOW_ALL_AUTHENTICATED) {
                    setAdmin(user)
                    setIsAdmin(true)
                    setLoading(false)
                    return
                }

                // Check if user is admin
                const userDoc = await getDoc(doc(db, "admins", user.uid))
                const emailKey = user.email?.toLowerCase().replace(/[.@]/g, "_") || ""
                const emailDoc = await getDoc(doc(db, "admins", emailKey))
                const isAdminUser = userDoc.exists() || emailDoc.exists() || ADMIN_EMAILS.includes(user.email || "")

                if (isAdminUser) {
                    setAdmin(user)
                    setIsAdmin(true)
                } else {
                    // Not an admin, sign them out
                    await signOut(auth)
                    setAdmin(null)
                    setIsAdmin(false)
                    setError("Access denied. You are not an admin.")
                }
            } else {
                setAdmin(null)
                setIsAdmin(false)
            }
            setLoading(false)
        })

        return () => unsubscribe()
    }, [])

    const signIn = async (email: string, password: string) => {
        try {
            setError(null)
            setLoading(true)
            const result = await signInWithEmailAndPassword(auth, email, password)

            // In dev mode, allow all authenticated users
            if (!ALLOW_ALL_AUTHENTICATED) {
                // Check if user is admin
                const userDoc = await getDoc(doc(db, "admins", result.user.uid))
                const emailKey = result.user.email?.toLowerCase().replace(/[.@]/g, "_") || ""
                const emailDoc = await getDoc(doc(db, "admins", emailKey))
                const isAdminUser = userDoc.exists() || emailDoc.exists() || ADMIN_EMAILS.includes(result.user.email || "")

                if (!isAdminUser) {
                    await signOut(auth)
                    throw new Error("Access denied. You are not an admin.")
                }
            }
        } catch (err: any) {
            setError(err.message || "Failed to sign in")
            throw err
        } finally {
            setLoading(false)
        }
    }

    const signInWithGoogle = async () => {
        try {
            setError(null)
            setLoading(true)
            const provider = new GoogleAuthProvider()
            provider.setCustomParameters({ prompt: 'select_account' })
            await signInWithPopup(auth, provider)
            // Auth state change will be handled by the onAuthStateChanged listener
        } catch (err: any) {
            setError(err.message || "Failed to sign in with Google")
            setLoading(false)
            throw err
        }
    }

    const logout = async () => {
        try {
            await signOut(auth)
            setAdmin(null)
            setIsAdmin(false)
        } catch (err) {
            console.error("Logout error:", err)
        }
    }

    return (
        <AdminAuthContext.Provider value={{ admin, loading, isAdmin, error, signIn, signInWithGoogle, logout }}>
            {children}
        </AdminAuthContext.Provider>
    )
}

export function useAdminAuth() {
    const context = useContext(AdminAuthContext)
    if (context === undefined) {
        throw new Error("useAdminAuth must be used within AdminAuthProvider")
    }
    return context
}
