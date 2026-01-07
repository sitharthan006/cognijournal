"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { MobileShell } from "@/components/shared/mobile-shell"
import { BottomNav } from "@/components/shared/bottom-nav"
import { useApp, AI_AGENTS, NICHE_THEMES } from "@/lib/app-context"
import { MentorAvatar } from "@/components/shared/mentor-avatar"
import { AIThinkingIndicator } from "@/components/shared/ai-thinking-indicator"
import { Button } from "@/components/ui/button"
import { ArrowLeft, RefreshCw, Heart, Send } from "lucide-react"

interface ReframeStep {
  id: number
  label: string
  question: string
  userResponse?: string
  aiResponse?: string
}

const reframeSteps: ReframeStep[] = [
  {
    id: 1,
    label: "Identify",
    question: "What situation or thought is causing you distress right now?",
  },
  {
    id: 2,
    label: "Examine",
    question: "What evidence supports this thought? What evidence contradicts it?",
  },
  {
    id: 3,
    label: "Reframe",
    question: "How might a wise friend view this situation differently?",
  },
  {
    id: 4,
    label: "Act",
    question: "What's one small action you can take right now based on this new perspective?",
  },
]

export default function WellnessNichePage() {
  const router = useRouter()
  const { state, setCurrentNiche } = useApp()
  const theme = NICHE_THEMES.wellness
  const [currentStep, setCurrentStep] = useState(0)
  const [responses, setResponses] = useState<Record<number, string>>({})
  const [currentInput, setCurrentInput] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const [aiReframes, setAiReframes] = useState<Record<number, string>>({})

  const wellnessAgents = AI_AGENTS.filter((m) => m.niche === "wellness")
  const primaryAgent = wellnessAgents[0]

  // Set current niche
  useEffect(() => {
    setCurrentNiche("wellness")
  }, [setCurrentNiche])

  const handleSubmitResponse = async () => {
    if (!currentInput.trim()) return

    setResponses((prev) => ({ ...prev, [currentStep]: currentInput }))
    setIsProcessing(true)

    // Simulate AI processing
    await new Promise((resolve) => setTimeout(resolve, 1500))

    // Generate Stoic reframe
    const stoicResponses: Record<number, string> = {
      0: "I hear you. Remember, it's not the situation itself that disturbs us, but our judgment of it. Let's examine this together.",
      1: "Excellent reflection. Notice how the evidence often tells a more nuanced story than our initial reaction suggests.",
      2: "Beautiful perspective shift. This is the essence of Stoic practice—seeing clearly without the distortion of fear.",
      3: "Wonderful. Action aligned with wisdom creates lasting change. You've done meaningful work here today.",
    }

    setAiReframes((prev) => ({ ...prev, [currentStep]: stoicResponses[currentStep] }))
    setIsProcessing(false)
    setCurrentInput("")

    if (currentStep < reframeSteps.length - 1) {
      setTimeout(() => setCurrentStep(currentStep + 1), 1000)
    }
  }

  const resetExercise = () => {
    setCurrentStep(0)
    setResponses({})
    setAiReframes({})
    setCurrentInput("")
  }

  return (
    <MobileShell>
      <div className="h-full flex flex-col pb-24">
        {/* Header */}
        <div className="px-4 pt-4 pb-6" style={{ backgroundColor: theme.bg }}>
          <div className="flex items-center gap-3 mb-4">
            <button
              onClick={() => router.push("/home")}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-white/50"
            >
              <ArrowLeft size={20} />
            </button>
            <div className="flex-1">
              <h1 className="text-xl font-semibold text-foreground">Wellness</h1>
              <p className="text-sm text-muted-foreground">Cognitive Reframing</p>
            </div>
            <MentorAvatar src={primaryMentor.avatar} name={primaryMentor.name} color={primaryMentor.color} size="md" />
          </div>

          {/* Progress steps */}
          <div className="flex items-center gap-2">
            {reframeSteps.map((step, i) => (
              <div key={step.id} className="flex-1">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-all ${i <= currentStep ? "text-white" : "bg-white/50 text-muted-foreground"
                      }`}
                    style={i <= currentStep ? { backgroundColor: theme.primary } : undefined}
                  >
                    {i + 1}
                  </div>
                  {i < reframeSteps.length - 1 && (
                    <div
                      className={`flex-1 h-0.5 transition-all ${i < currentStep ? "bg-primary" : "bg-white/50"}`}
                      style={i < currentStep ? { backgroundColor: theme.primary } : undefined}
                    />
                  )}
                </div>
                <p className="text-[10px] text-muted-foreground mt-1 pl-1">{step.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Dialogue area */}
        <div className="flex-1 overflow-auto px-4 py-4 space-y-4">
          {reframeSteps.slice(0, currentStep + 1).map((step, i) => (
            <motion.div
              key={step.id}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="space-y-3"
            >
              {/* Mentor question */}
              <div className="flex items-start gap-3">
                <MentorAvatar
                  src={primaryMentor.avatar}
                  name={primaryMentor.name}
                  color={primaryMentor.color}
                  size="sm"
                />
                <div
                  className="flex-1 p-4 rounded-2xl rounded-tl-md"
                  style={{ backgroundColor: primaryMentor.accentColor }}
                >
                  <p className="text-sm leading-relaxed">{step.question}</p>
                </div>
              </div>

              {/* User response */}
              {responses[i] && (
                <motion.div initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="flex justify-end">
                  <div className="max-w-[80%] p-4 rounded-2xl rounded-tr-md bg-primary text-primary-foreground">
                    <p className="text-sm leading-relaxed">{responses[i]}</p>
                  </div>
                </motion.div>
              )}

              {/* AI reframe */}
              {aiReframes[i] && (
                <motion.div
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="flex items-start gap-3"
                >
                  <MentorAvatar
                    src={primaryMentor.avatar}
                    name={primaryMentor.name}
                    color={primaryMentor.color}
                    size="sm"
                  />
                  <div
                    className="flex-1 p-4 rounded-2xl rounded-tl-md border"
                    style={{
                      backgroundColor: "white",
                      borderColor: primaryMentor.color + "30",
                    }}
                  >
                    <p className="text-sm leading-relaxed text-muted-foreground italic">{aiReframes[i]}</p>
                  </div>
                </motion.div>
              )}
            </motion.div>
          ))}

          {/* Processing indicator */}
          {isProcessing && (
            <div className="flex items-start gap-3">
              <MentorAvatar
                src={primaryMentor.avatar}
                name={primaryMentor.name}
                color={primaryMentor.color}
                size="sm"
              />
              <div className="p-4">
                <AIThinkingIndicator message={`${primaryMentor.name} is reflecting...`} color={primaryMentor.color} />
              </div>
            </div>
          )}

          {/* Completion state */}
          {currentStep >= reframeSteps.length - 1 && responses[reframeSteps.length - 1] && (
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-center py-6"
            >
              <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
                <Heart className="text-green-600" size={28} />
              </div>
              <h3 className="font-semibold mb-2">Exercise Complete</h3>
              <p className="text-sm text-muted-foreground mb-4">
                You've completed a full cognitive reframing session. Well done.
              </p>
              <Button variant="outline" onClick={resetExercise}>
                <RefreshCw size={16} className="mr-2" />
                Start New Session
              </Button>
            </motion.div>
          )}
        </div>

        {/* Input area */}
        {currentStep < reframeSteps.length && !responses[currentStep] && (
          <div className="px-4 py-3 border-t border-border">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={currentInput}
                onChange={(e) => setCurrentInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSubmitResponse()}
                placeholder="Share your thoughts..."
                className="flex-1 h-12 px-4 rounded-xl bg-secondary text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <Button
                onClick={handleSubmitResponse}
                disabled={!currentInput.trim() || isProcessing}
                className="w-12 h-12 rounded-xl p-0"
                style={{ backgroundColor: theme.primary }}
              >
                <Send size={18} />
              </Button>
            </div>
          </div>
        )}

        <BottomNav />
      </div>
    </MobileShell>
  )
}
