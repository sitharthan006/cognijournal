"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { MobileShell } from "@/components/shared/mobile-shell"
import { useApp } from "@/lib/app-context"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Crown, Check, Sparkles, Users, BarChart3, Mic, Shield } from "lucide-react"

const features = [
  { icon: Users, label: "Unlimited Mentors", description: "Access all AI personas" },
  { icon: BarChart3, label: "Advanced Insights", description: "Deep pattern analysis" },
  { icon: Mic, label: "Voice Journaling", description: "Unlimited transcription" },
  { icon: Shield, label: "Priority Sync", description: "Real-time cloud backup" },
  { icon: Sparkles, label: "Custom Prompts", description: "Create your own flows" },
]

const plans = [
  { id: "monthly", label: "Monthly", price: "$9.99", period: "/month" },
  { id: "yearly", label: "Yearly", price: "$79.99", period: "/year", savings: "Save 33%" },
]

export default function PremiumPage() {
  const router = useRouter()
  const { updatePreferences } = useApp()
  const [selectedPlan, setSelectedPlan] = useState("yearly")
  const [isProcessing, setIsProcessing] = useState(false)

  const handleSubscribe = async () => {
    setIsProcessing(true)

    // Simulate payment processing
    await new Promise((resolve) => setTimeout(resolve, 2000))

    // Firebase integration point:
    // 1. Create Stripe checkout session
    // 2. On success webhook, update user's subscription status in Firestore
    // await updateDoc(doc(db, "users", userId), { isPremium: true, subscriptionId: ... })

    updatePreferences({ isPremium: true })
    router.push("/home")
  }

  return (
    <MobileShell>
      <div className="h-full flex flex-col">
        {/* Header with gradient */}
        <div className="relative bg-gradient-to-b from-amber-400 via-orange-400 to-orange-500 px-6 pt-4 pb-12">
          <button
            onClick={() => router.back()}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white/20 text-white mb-6"
          >
            <ArrowLeft size={20} />
          </button>

          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center">
            <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-4">
              <Crown className="text-white" size={40} />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Unlock Premium</h1>
            <p className="text-white/80">Elevate your journaling journey</p>
          </motion.div>

          {/* Wave decoration */}
          <div className="absolute bottom-0 left-0 right-0">
            <svg viewBox="0 0 390 20" className="w-full">
              <path d="M0 20 L0 10 Q97.5 0 195 10 Q292.5 20 390 10 L390 20 Z" fill="white" />
            </svg>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 px-6 py-6 space-y-6 overflow-auto">
          {/* Features */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="space-y-3"
          >
            {features.map((feature, i) => (
              <motion.div
                key={feature.label}
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.2 + i * 0.05 }}
                className="flex items-center gap-4 p-4 rounded-xl bg-secondary"
              >
                <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
                  <feature.icon className="text-amber-600" size={20} />
                </div>
                <div>
                  <p className="font-medium text-sm">{feature.label}</p>
                  <p className="text-xs text-muted-foreground">{feature.description}</p>
                </div>
                <Check className="text-green-500 ml-auto" size={18} />
              </motion.div>
            ))}
          </motion.div>

          {/* Plan selection */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="space-y-3"
          >
            {plans.map((plan) => (
              <button
                key={plan.id}
                onClick={() => setSelectedPlan(plan.id)}
                className={`w-full flex items-center justify-between p-4 rounded-xl border-2 transition-all ${
                  selectedPlan === plan.id ? "border-amber-500 bg-amber-50" : "border-transparent bg-secondary"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      selectedPlan === plan.id ? "border-amber-500" : "border-muted-foreground"
                    }`}
                  >
                    {selectedPlan === plan.id && <div className="w-3 h-3 rounded-full bg-amber-500" />}
                  </div>
                  <div className="text-left">
                    <p className="font-medium">{plan.label}</p>
                    {plan.savings && <span className="text-xs text-amber-600 font-medium">{plan.savings}</span>}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xl font-bold">{plan.price}</span>
                  <span className="text-sm text-muted-foreground">{plan.period}</span>
                </div>
              </button>
            ))}
          </motion.div>

          {/* Subscribe button */}
          <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }}>
            <Button
              onClick={handleSubscribe}
              disabled={isProcessing}
              className="w-full h-14 text-base bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
            >
              {isProcessing ? (
                <span className="flex items-center gap-2">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
                  >
                    <Sparkles size={18} />
                  </motion.div>
                  Processing...
                </span>
              ) : (
                <>
                  <Crown size={18} className="mr-2" />
                  Start Premium
                </>
              )}
            </Button>
            <p className="text-xs text-center text-muted-foreground mt-3">Cancel anytime. 7-day free trial included.</p>
          </motion.div>

          {/* Skip for demo */}
          <button
            onClick={() => router.back()}
            className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Maybe later
          </button>
        </div>
      </div>
    </MobileShell>
  )
}
