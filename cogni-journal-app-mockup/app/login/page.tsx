"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { MobileShell } from "@/components/shared/mobile-shell"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Lock, Eye, EyeOff, Phone, ArrowRight } from "lucide-react"
import { useApp } from "@/lib/app-context"
import { useEffect } from "react"
import {
    InputOTP,
    InputOTPGroup,
    InputOTPSlot,
} from "@/components/ui/input-otp"
import { doc, getDoc } from "firebase/firestore"
import { db } from "@/lib/firebase"

export default function LoginPage() {
    const router = useRouter()
    const { user, loading: authLoading, signInWithGoogle, signInWithEmail, signInWithPhoneNumber, verifyOtp, signInAsDemo } = useAuth()
    const { state } = useApp()
    const [isLoading, setIsLoading] = useState(false)

    useEffect(() => {
        if (!authLoading && user) {
            checkOnboarding(user.uid)
        }
    }, [user, authLoading])

    const checkOnboarding = async (uid: string) => {
        try {
            const userRef = doc(db, "users", uid)
            const userSnap = await getDoc(userRef)
            const isOnboarded = userSnap.exists() && userSnap.data().isOnboarded

            if (isOnboarded) {
                router.push("/home")
            } else {
                router.push("/onboarding/hook")
            }
        } catch (err) {
            console.error(err)
            router.push("/onboarding/hook")
        }
    }

    const [showPassword, setShowPassword] = useState(false)
    const [loginMethod, setLoginMethod] = useState<"email" | "phone">("email")
    const [step, setStep] = useState<"phone" | "otp" | "google-otp">("phone")
    const [phoneData, setPhoneData] = useState({
        phoneNumber: "",
        otp: ""
    })
    const [error, setError] = useState<string | null>(null)
    const [formData, setFormData] = useState({
        email: "",
        password: "",
    })

    const handleLogin = async () => {
        setIsLoading(true)
        setError(null)
        try {
            await signInWithEmail(formData.email, formData.password)
            // Redirect will be handled by the useEffect or after login promise
        } catch (err: any) {
            console.error(err)
            setError(err.message || "Login failed. Please check your credentials.")
            setIsLoading(false)
        }
    }

    const handlePhoneLogin = async () => {
        setIsLoading(true)
        setError(null)
        try {
            // Basic validation
            if (!phoneData.phoneNumber.startsWith('+')) {
                throw new Error("Phone number must start with '+' and include country code (e.g., +91)")
            }

            await signInWithPhoneNumber(phoneData.phoneNumber)
            setStep("otp")
            setIsLoading(false)
        } catch (err: any) {
            console.error(err)
            setError(err.message || "Failed to send OTP. Please check the number format.")
            setIsLoading(false)
        }
    }

    const handleVerifyOtp = async () => {
        setIsLoading(true)
        setError(null)
        try {
            const user = await verifyOtp(phoneData.otp)

            // Check if user is onboarded
            const userRef = doc(db, "users", user.uid)
            const userSnap = await getDoc(userRef)
            const isOnboarded = userSnap.exists() && userSnap.data().isOnboarded

            if (isOnboarded) {
                router.push("/home")
            } else {
                router.push("/onboarding/hook")
            }
        } catch (err: any) {
            console.error(err)
            setError(err.message || "Invalid or expired code. Please try again.")
            setIsLoading(false)
        }
    }

    const handleGoogleLogin = async () => {
        setIsLoading(true)
        setError(null)
        try {
            await signInWithGoogle()
            // The page will redirect, so we don't need navigation logic here anymore.
        } catch (err: any) {
            console.error(err)
            setError(err.message || "Sign in failed.")
            setIsLoading(false)
        }
    }

    return (
        <MobileShell>
            <div className="h-full flex flex-col px-6 pt-8 pb-20 justify-center">
                {/* Header */}
                <motion.div initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="mb-8 text-center">
                    <h1 className="text-3xl font-bold text-foreground">Welcome Back</h1>
                    <p className="text-muted-foreground mt-2">Unlock your mind's potential</p>
                </motion.div>

                <div id="recaptcha-container"></div>

                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm text-center"
                    >
                        {error}
                    </motion.div>
                )}

                {/* Mode Toggle */}
                <div className="flex gap-4 mb-6">
                    <button
                        onClick={() => setLoginMethod("email")}
                        className={`flex-1 pb-2 border-b-2 text-sm font-medium transition-colors ${loginMethod === "email"
                            ? "border-primary text-foreground"
                            : "border-transparent text-muted-foreground"
                            }`}
                    >
                        Email
                    </button>
                    <button
                        onClick={() => setLoginMethod("phone")}
                        className={`flex-1 pb-2 border-b-2 text-sm font-medium transition-colors ${loginMethod === "phone"
                            ? "border-primary text-foreground"
                            : "border-transparent text-muted-foreground"
                            }`}
                    >
                        Phone
                    </button>
                </div>

                {/* Form */}
                <motion.div
                    key={loginMethod}
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.1 }}
                    className="space-y-6"
                >
                    {loginMethod === "email" ? (
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="email">Email</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="your@email.com"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className="h-12"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="password">Password</Label>
                                <div className="relative">
                                    <Input
                                        id="password"
                                        type={showPassword ? "text" : "password"}
                                        placeholder="Enter your password"
                                        value={formData.password}
                                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                        className="h-12 pr-12"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground"
                                    >
                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {/* Removed Google security bridge messages */}

                            {step === "phone" ? (
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center">
                                        <Label htmlFor="phone">Phone Number</Label>
                                        <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Includes Country Code</span>
                                    </div>
                                    <Input
                                        id="phone"
                                        type="tel"
                                        placeholder="+91 98765 43210"
                                        value={phoneData.phoneNumber}
                                        onChange={(e) => setPhoneData({ ...phoneData, phoneNumber: e.target.value })}
                                        className="h-12"
                                    />
                                    <p className="text-[11px] text-muted-foreground">
                                        Must start with <span className="text-foreground font-bold">+</span> (e.g. +91 for India)
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <Label>Enter Verification Code</Label>
                                    <div className="flex justify-center py-4">
                                        <InputOTP
                                            maxLength={6}
                                            value={phoneData.otp}
                                            onChange={(value) => setPhoneData({ ...phoneData, otp: value })}
                                        >
                                            <InputOTPGroup>
                                                <InputOTPSlot index={0} />
                                                <InputOTPSlot index={1} />
                                                <InputOTPSlot index={2} />
                                                <InputOTPSlot index={3} />
                                                <InputOTPSlot index={4} />
                                                <InputOTPSlot index={5} />
                                            </InputOTPGroup>
                                        </InputOTP>
                                    </div>
                                    <p className="text-xs text-muted-foreground text-center">
                                        Sent to {phoneData.phoneNumber}
                                    </p>
                                </div>
                            )}
                        </div>
                    )}

                    <Button
                        onClick={
                            loginMethod === "email"
                                ? handleLogin
                                : step === "phone"
                                    ? handlePhoneLogin
                                    : handleVerifyOtp
                        }
                        disabled={
                            isLoading ||
                            (loginMethod === "email" ? (!formData.email || !formData.password) :
                                step === "phone" ? !phoneData.phoneNumber : !phoneData.otp)
                        }
                        className="w-full h-12 text-base"
                    >
                        {isLoading ? (
                            <span className="flex items-center gap-2">
                                <Lock size={16} className="animate-pulse" />
                                {step === "otp" ? "Verifying..." : "Processing..."}
                            </span>
                        ) : (
                            loginMethod === "email" ? "Sign In" : step === "phone" ? "Send Code" : "Verify & Login"
                        )}
                    </Button>

                    <div className="relative my-6">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-muted" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                            <span className="bg-background px-2 text-muted-foreground">or continue with</span>
                        </div>
                    </div>

                    <Button
                        variant="outline"
                        onClick={handleGoogleLogin}
                        disabled={isLoading}
                        className="w-full h-12 text-base bg-transparent"
                    >
                        <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                            <path
                                fill="currentColor"
                                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                            />
                            <path
                                fill="currentColor"
                                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                            />
                            <path
                                fill="currentColor"
                                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                            />
                            <path
                                fill="currentColor"
                                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                            />
                        </svg>
                        Google
                    </Button>

                    <div className="text-center mt-8 pt-4 border-t border-muted/30">
                        <button
                            onClick={() => signInAsDemo()}
                            className="text-xs text-muted-foreground hover:text-primary transition-colors flex items-center justify-center gap-1 w-full"
                        >
                            <ArrowRight size={12} />
                            Access Demo Mode (Bypass Login)
                        </button>
                    </div>

                    <div className="text-center mt-4">
                        <p className="text-sm text-muted-foreground">
                            Don't have an account?{" "}
                            <button
                                onClick={() => router.push("/onboarding/signup")}
                                className="text-primary hover:underline font-medium"
                            >
                                Sign up
                            </button>
                        </p>
                    </div>
                </motion.div>
            </div>
        </MobileShell>
    )
}
