"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import {
    onAuthStateChanged,
    signInWithPopup,
    signInWithRedirect,
    getRedirectResult,
    GoogleAuthProvider,
    signInWithPhoneNumber as firebaseSignInWithPhoneNumber,
    RecaptchaVerifier,
    signOut,
    createUserWithEmailAndPassword,
    updateProfile,
    type User,
    type ConfirmationResult
} from "firebase/auth"
import { doc, setDoc, serverTimestamp, getDoc } from "firebase/firestore"
import { auth, db } from "./firebase"
import { useRouter } from "next/navigation"

declare global {
    interface Window {
        recaptchaVerifier: any;
    }
}

interface AuthContextType {
    user: User | null
    loading: boolean
    signInWithGoogle: () => Promise<User>
    signUpWithEmail: (email: string, password: string) => Promise<User>
    signInWithEmail: (email: string, password: string) => Promise<User>
    signInWithPhoneNumber: (phoneNumber: string) => Promise<any>
    verifyOtp: (otp: string) => Promise<User>
    logout: () => Promise<void>
    updateUserProfile: (data: { displayName?: string; photoURL?: string }) => Promise<void>
    signInAsDemo: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)
    const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null)
    const router = useRouter()

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            setUser(user)
            setLoading(false)
        })

        return () => unsubscribe()
    }, [])

    // Handle Redirect Result
    useEffect(() => {
        let isProcessing = false;
        const handleRedirectResultAsync = async () => {
            if (isProcessing) return;
            isProcessing = true;
            try {
                const result = await getRedirectResult(auth);
                if (result) {
                    const user = result.user;
                    const userRef = doc(db, "users", user.uid);
                    const userSnap = await getDoc(userRef);

                    if (!userSnap.exists()) {
                        await setDoc(userRef, {
                            uid: user.uid,
                            email: user.email,
                            displayName: user.displayName,
                            photoURL: user.photoURL,
                            lastLogin: serverTimestamp(),
                        }, { merge: true });
                        router.push("/onboarding/hook");
                    } else {
                        await setDoc(userRef, {
                            lastLogin: serverTimestamp(),
                        }, { merge: true });

                        const userData = userSnap.data();
                        if (userData?.isOnboarded) {
                            router.push("/home");
                        } else {
                            router.push("/onboarding/hook");
                        }
                    }
                }
            } catch (error) {
                console.error("Error handling redirect", error);
            } finally {
                isProcessing = false;
            }
        };
        handleRedirectResultAsync();
    }, [router]);

    const signInWithGoogle = async () => {
        try {
            const provider = new GoogleAuthProvider()
            provider.setCustomParameters({ prompt: 'select_account' })
            const result = await signInWithPopup(auth, provider)
            const user = result.user

            // Sync user data to Firestore
            const userRef = doc(db, "users", user.uid)
            const userSnap = await getDoc(userRef)

            if (!userSnap.exists()) {
                await setDoc(userRef, {
                    uid: user.uid,
                    email: user.email,
                    displayName: user.displayName,
                    photoURL: user.photoURL,
                    lastLogin: serverTimestamp(),
                }, { merge: true })
            } else {
                await setDoc(userRef, {
                    lastLogin: serverTimestamp(),
                }, { merge: true })
            }

            return user
        } catch (error) {
            console.error("Error signing in with Google", error)
            throw error
        }
    }

    const signUpWithEmail = async (email: string, password: string) => {
        try {
            const result = await createUserWithEmailAndPassword(auth, email, password)
            const user = result.user

            // Sync user data to Firestore
            const userRef = doc(db, "users", user.uid)
            await setDoc(userRef, {
                uid: user.uid,
                email: user.email,
                createdAt: serverTimestamp(),
                lastLogin: serverTimestamp(),
            }, { merge: true })

            return user
        } catch (error) {
            console.error("Error signing up with email", error)
            throw error
        }
    }

    const signInWithEmail = async (email: string, password: string) => {
        try {
            const { signInWithEmailAndPassword } = await import("firebase/auth")
            const result = await signInWithEmailAndPassword(auth, email, password)
            return result.user
        } catch (error) {
            console.error("Error signing in with email", error)
            throw error
        }
    }

    const signInWithPhoneNumber = async (phoneNumber: string) => {
        try {
            // First, ensure the recaptcha container exists in the DOM
            let container = document.getElementById('recaptcha-container')

            // If it's missing, wait a brief moment for React to possibly render it
            if (!container) {
                await new Promise(resolve => setTimeout(resolve, 100))
                container = document.getElementById('recaptcha-container')
            }

            if (!container) {
                throw new Error("Phone verification system (Recaptcha) is not ready. Please refresh the page.")
            }

            // Clear any existing verifier to avoid internal style/state issues
            if (window.recaptchaVerifier) {
                try {
                    window.recaptchaVerifier.clear()
                } catch (e) {
                    console.log("Error clearing recaptcha", e)
                }
                window.recaptchaVerifier = null
            }

            // Initialize using the actual DOM element
            window.recaptchaVerifier = new RecaptchaVerifier(auth, container, {
                'size': 'invisible',
                'callback': (response: any) => {
                    // reCAPTCHA solved
                },
                'expired-callback': () => {
                    window.recaptchaVerifier = null
                }
            });

            const confirmation = await firebaseSignInWithPhoneNumber(auth, phoneNumber, window.recaptchaVerifier)
            setConfirmationResult(confirmation)
            return confirmation

        } catch (error: any) {
            console.error("Error signing in with phone number", error)
            window.recaptchaVerifier = null
            throw error
        }
    }

    const verifyOtp = async (otp: string) => {
        try {
            if (!confirmationResult) {
                throw new Error("No confirmation result found. Request OTP first.")
            }
            const result = await confirmationResult.confirm(otp)
            const user = result.user

            // Sync user data to Firestore
            const userRef = doc(db, "users", user.uid)

            // Allow merge = true so we don't overwrite if they exist
            // Using setDoc with merge: true is effectively an "upsert"
            // We might want to check if the user exists first, but merging is safe
            await setDoc(userRef, {
                uid: user.uid,
                phoneNumber: user.phoneNumber,
                lastLogin: serverTimestamp(),
            }, { merge: true })

            return user
        } catch (error) {
            console.error("Error verifying OTP", error)
            throw error
        }
    }

    const logout = async () => {
        try {
            await signOut(auth)
            router.push("/")
        } catch (error) {
            console.error("Error signing out", error)
        }
    }

    const updateUserProfile = async (data: { displayName?: string; photoURL?: string }) => {
        try {
            if (!auth.currentUser) throw new Error("No user logged in")

            await updateProfile(auth.currentUser, data)
            // Force update local user state
            setUser({ ...auth.currentUser })

            // Sync to Firestore
            const userRef = doc(db, "users", auth.currentUser.uid)
            await setDoc(userRef, {
                ...data,
                updatedAt: serverTimestamp()
            }, { merge: true })

        } catch (error) {
            console.error("Error updating profile", error)
            throw error
        }
    }

    const signInAsDemo = async () => {
        setLoading(true)
        const demoUser: any = {
            uid: "demo-user-123",
            email: "demo@cognijournal.ai",
            displayName: "Demo Architect",
            photoURL: "https://api.dicebear.com/7.x/avataaars/svg?seed=demo",
        }
        setUser(demoUser)
        setLoading(false)
        router.push("/home")
    }

    return (
        <AuthContext.Provider value={{ user, loading, signInWithGoogle, signUpWithEmail, signInWithEmail, signInWithPhoneNumber, verifyOtp, logout, updateUserProfile, signInAsDemo }}>
            {!loading && children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const context = useContext(AuthContext)
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider")
    }
    return context
}
