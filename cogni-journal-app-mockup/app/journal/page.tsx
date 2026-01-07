"use client"

import { useState, useRef, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { MobileShell } from "@/components/shared/mobile-shell"
import { useApp, AI_AGENTS } from "@/lib/app-context"
import { AIAgentAvatar } from "@/components/shared/mentor-avatar"
import { AIThinkingIndicator } from "@/components/shared/ai-thinking-indicator"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Mic, Camera, Send, Sparkles, ChevronRight, Square, MoreHorizontal, Volume2, MessageCircle, Loader2 } from "lucide-react"
import { getAgentInsightFromAI } from "@/lib/insights-utils"

type InputMode = "text" | "voice" | "camera"

interface AgentObservation {
  agentId: string
  userQuestion?: string
  observation: string
  type: "insight" | "question" | "suggestion"
}

export default function JournalPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { state, addJournalEntry, getNicheTheme, setCurrentNiche, updatePreferences } = useApp()
  const [content, setContent] = useState("")
  const [inputMode, setInputMode] = useState<InputMode>((searchParams.get("mode") as InputMode) || "text")
  const [isRecording, setIsRecording] = useState(false)
  const [interimText, setInterimText] = useState("")
  const [showMentorPanel, setShowMentorPanel] = useState(false)
  const [observations, setObservations] = useState<AgentObservation[]>([])
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const [isThinking, setIsThinking] = useState(false)
  const [capturedImage, setCapturedImage] = useState<string | null>(null)
  const [mentorQuestion, setMentorQuestion] = useState("")
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const recognitionRef = useRef<any>(null)
  const mentorInputRef = useRef<HTMLInputElement>(null)

  const initialAgent = AI_AGENTS.find((m) => m.id === state.userPreferences.primaryAgent) || AI_AGENTS[0]
  const [activeAgent, setActiveAgent] = useState(initialAgent)
  const theme = getNicheTheme(activeAgent.niche)
  const activeAgents = AI_AGENTS.filter(m => state.userPreferences.activeAIAgents?.includes(m.id))

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto"
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`
    }
  }, [content])

  // Sync active agent with global preference when it updates (e.g. after sync)
  useEffect(() => {
    if (state.userPreferences.primaryAgent) {
      const globalAgent = AI_AGENTS.find(m => m.id === state.userPreferences.primaryAgent)
      if (globalAgent) setActiveAgent(globalAgent)
    }
  }, [state.userPreferences.primaryAgent])

  // Resume entry from history
  useEffect(() => {
    const resumeId = searchParams.get("resume")
    if (resumeId) {
      const entry = state.journalEntries.find((e: any) => e.id === resumeId)
      if (entry) {
        setContent(entry.content)
        const insights = entry.aiAgentInsights || entry.mentorInsights
        if (insights && insights.length > 0) {
          setObservations(insights.map((insight: string) => ({
            agentId: activeAgent.id,
            observation: insight,
            type: "insight"
          })))
        }
      }
    }
  }, [searchParams, state.journalEntries, activeAgent.id])

  // Ask mentor function - triggered by button click
  const askMentor = async (question?: string) => {
    const queryContent = question || mentorQuestion || content
    if (!queryContent.trim() || isThinking) return

    setIsThinking(true)
    setMentorQuestion("")

    try {
      const recentHistory = [
        ...observations.slice(-3).map(o => ({
          content: o.userQuestion || "Journal Reflection",
          insight: o.observation
        })),
        ...state.journalEntries.slice(0, 2).map((e: any) => ({
          content: e.content,
          insight: e.aiAgentInsights?.[0] || e.mentorInsights?.[0]
        }))
      ]

      const insight = await getAgentInsightFromAI({
        content: queryContent,
        agent: activeAgent,
        niche: activeAgent.niche,
        recentHistory,
        currentMood: state.currentMood || undefined,
      })

      if (insight) {
        setObservations((prev) => {
          setShowMentorPanel(true)
          return [...prev, {
            agentId: activeAgent.id,
            userQuestion: queryContent,
            observation: insight.observation,
            type: insight.type
          }]
        })
      }
    } catch (error) {
      console.error("AI Reflection Error:", error)
    } finally {
      setIsThinking(false)
    }
  }

  // Handle mentor question submit
  const handleMentorQuestionSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    askMentor(mentorQuestion)
  }

  const handleSave = async () => {
    if (!content.trim()) return
    setIsThinking(true)

    let finalInsights = observations.map((o) => o.observation)

    // If no insights generated yet, get one automatically before saving
    if (finalInsights.length === 0) {
      try {
        const insight = await getAgentInsightFromAI({
          content,
          agent: activeAgent,
          niche: activeAgent.niche,
          recentHistory: state.journalEntries.slice(0, 3).map((e: any) => ({
            content: e.content,
            insight: e.aiAgentInsights?.[0] || e.mentorInsights?.[0]
          })),
          currentMood: state.currentMood || undefined,
        })

        if (insight) {
          finalInsights = [insight.observation]
        }
      } catch (error) {
        console.error("Auto-reflection error on save:", error)
      }
    }

    await addJournalEntry({
      content,
      timestamp: new Date(),
      mood: state.currentMood || "neutral",
      niche: activeAgent.niche,
      imageUrl: capturedImage || undefined,
      aiAgentInsights: finalInsights,
    })
    setIsThinking(false)
    router.push("/home")
  }

  const handleRespond = (question: string) => {
    const formattedQuestion = `\n\n--- ${activeAgent.name}'s Question ---\n${question}\n\nMy response: `
    setContent(prev => prev + formattedQuestion)
    if (textareaRef.current) {
      textareaRef.current.focus()
      setTimeout(() => {
        if (textareaRef.current) textareaRef.current.scrollTop = textareaRef.current.scrollHeight
      }, 100)
    }
    setShowMentorPanel(false)
  }

  const handleSpeak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      const voices = window.speechSynthesis.getVoices()
      const lang = state.userPreferences.voiceLanguage || "en-US"
      const preferredVoice = voices.find(v => v.lang.startsWith(lang.split('-')[0]))
      if (preferredVoice) utterance.voice = preferredVoice
      utterance.pitch = 1
      utterance.rate = 1
      window.speechSynthesis.speak(utterance)
    }
  }

  const toggleRecording = () => {
    if (isRecording) {
      if (recognitionRef.current) recognitionRef.current.stop()
      setIsRecording(false)
      setInputMode("text")
    } else {
      setIsRecording(true)
      setInterimText("")
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      if (!SpeechRecognition) {
        alert("Speech recognition is not supported in this browser.")
        setIsRecording(false)
        return
      }
      const recognition = new SpeechRecognition()
      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang = state.userPreferences.voiceLanguage || "en-US"

      recognition.onresult = (event: any) => {
        let interim = ""
        let final = ""
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript
          if (event.results[i].isFinal) final += transcript + " "
          else interim += transcript
        }
        if (final) setContent((prev) => prev + final)
        setInterimText(interim)
      }

      recognition.onerror = (event: any) => {
        if (event.error === 'aborted' || event.error === 'no-speech') {
          setIsRecording(false)
          return
        }
        setIsRecording(false)
        let message = "Voice input failed."
        if (event.error === 'network') message = "Offline or network error. Voice requires internet."
        if (event.error === 'not-allowed' || event.error === 'permission-denied') message = "Microphone access denied. Check settings."
        if (event.error === 'audio-capture') message = "Microphone not found."
        setVoiceError(message)
        setTimeout(() => setVoiceError(null), 5000)
      }

      recognition.onend = () => {
        setIsRecording(false)
        setInterimText("")
      }

      recognitionRef.current = recognition
      recognition.start()
    }
  }

  const handleCapture = () => {
    if (fileInputRef.current) fileInputRef.current.click()
  }

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setIsThinking(true)
      const reader = new FileReader()
      reader.onloadend = () => {
        setCapturedImage(reader.result as string)
        setIsThinking(false)
        setInputMode("text")
        setContent(prev => prev + "\n[Photo Analysis: Captured a moment of my surroundings.]")
      }
      reader.readAsDataURL(file)
    }
  }

  useEffect(() => {
    return () => { if (recognitionRef.current) recognitionRef.current.stop() }
  }, [])

  return (
    <MobileShell>
      <div className="h-full flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <button onClick={() => router.back()} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-secondary">
            <ArrowLeft size={20} />
          </button>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            {new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
          </div>
          <button className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-secondary">
            <MoreHorizontal size={20} />
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 flex overflow-hidden">
          <div className={`flex-1 flex flex-col relative transition-all duration-300 ${showMentorPanel ? "opacity-20 pointer-events-none" : "w-full"}`}>

            {/* Context/Mode Switcher */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <div className="flex items-center gap-2">
                {[
                  { mode: "text" as InputMode, icon: "Aa", label: "Text" },
                  { mode: "voice" as InputMode, icon: <Mic size={18} />, label: "Voice" },
                  { mode: "camera" as InputMode, icon: <Camera size={18} />, label: "Photo" },
                ].map(({ mode, icon, label }) => (
                  <button
                    key={mode}
                    onClick={() => setInputMode(mode)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm transition-all ${inputMode === mode ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary"}`}
                  >
                    {icon}
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Writing Area */}
            <div className="flex-1 relative overflow-auto">
              <textarea
                ref={textareaRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="What's on your mind?..."
                className="w-full h-full p-6 text-lg bg-transparent border-none focus:outline-none resize-none font-serif min-h-[200px]"
                autoFocus
              />

              {capturedImage && (
                <div className="absolute top-6 right-6 w-32 h-32 rounded-xl overflow-hidden shadow-lg border-2 border-white z-10">
                  <img src={capturedImage} alt="Captured" className="w-full h-full object-cover" />
                  <button onClick={() => setCapturedImage(null)} className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/50 text-white">×</button>
                </div>
              )}

              {/* Floating Single Insight */}
              <AnimatePresence>
                {observations.length > 0 && !showMentorPanel && (
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0, y: -20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="absolute top-4 left-4 right-4 p-4 rounded-2xl bg-card border-2 shadow-2xl z-50 overflow-hidden"
                    style={{ borderColor: activeAgent.color }}
                  >
                    <div className="flex items-start gap-3">
                      <AIAgentAvatar src={activeAgent.avatar} name={activeAgent.name} color={activeAgent.color} size="sm" />
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: activeAgent.color }}>{activeAgent.name}</span>
                          <button onClick={() => setShowMentorPanel(true)} className="text-[10px] text-primary font-bold underline">HISTORY</button>
                        </div>
                        <p className="text-sm italic line-clamp-2 text-foreground">"{observations[observations.length - 1].observation}"</p>
                        <div className="flex items-center gap-2 mt-2">
                          {observations[observations.length - 1].type === "question" && (
                            <Button size="sm" variant="ghost" className="h-6 px-2 text-[10px]" onClick={() => handleRespond(observations[observations.length - 1].observation)}>Reply</Button>
                          )}
                          <button onClick={() => handleSpeak(observations[observations.length - 1].observation)} className="p-1 rounded-full hover:bg-secondary"><Volume2 size={14} /></button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Overlays */}
            <AnimatePresence>
              {inputMode === "voice" && (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute inset-x-4 bottom-4 bg-background/95 backdrop-blur-md border border-border shadow-2xl rounded-2xl p-6 flex flex-col items-center z-20">
                  <motion.button onClick={toggleRecording} animate={isRecording ? { scale: [1, 1.1, 1] } : {}} className={`w-16 h-16 rounded-full flex items-center justify-center mb-3 ${isRecording ? "bg-red-500" : "bg-primary"}`}>
                    {isRecording ? <Square size={24} className="text-white" /> : <Mic size={24} className="text-white" />}
                  </motion.button>
                  <p className="text-sm font-medium mb-2">{isRecording ? "Listening clearly..." : "Tap to Speak"}</p>
                  {isRecording && <p className="text-xs text-muted-foreground italic text-center px-4">{interimText || "Speak now..."}</p>}
                  {voiceError && <p className="text-xs text-red-500 mt-2">{voiceError}</p>}
                </motion.div>
              )}

              {inputMode === "camera" && (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute inset-x-4 bottom-4 bg-background/95 backdrop-blur-md border border-border shadow-2xl rounded-2xl p-6 flex flex-col items-center z-20">
                  <Button variant="outline" size="lg" className="rounded-full w-16 h-16 p-0 mb-3" onClick={handleCapture}><Camera size={24} /></Button>
                  <p className="text-sm font-medium">Capture Moment</p>
                  <input type="file" ref={fileInputRef} className="hidden" accept="image/*" capture="environment" onChange={onFileChange} />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Mentor Chat Input */}
            <div className="px-4 py-2 border-t border-border bg-secondary/30">
              <form onSubmit={handleMentorQuestionSubmit} className="flex items-center gap-2">
                <div className="flex-1 relative">
                  <input
                    ref={mentorInputRef}
                    type="text"
                    value={mentorQuestion}
                    onChange={(e) => setMentorQuestion(e.target.value)}
                    placeholder={`Ask ${activeAgent.name} anything...`}
                    className="w-full px-4 py-2.5 pr-12 rounded-xl bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                    disabled={isThinking}
                  />
                  <button
                    type="submit"
                    disabled={!mentorQuestion.trim() || isThinking}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg disabled:opacity-40 hover:bg-secondary transition-colors"
                    style={{ color: activeAgent.color }}
                  >
                    {isThinking ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => askMentor(content)}
                  disabled={!content.trim() || isThinking}
                  className="px-3 py-2.5 rounded-xl text-xs font-medium flex items-center gap-1.5 disabled:opacity-40 transition-colors"
                  style={{ backgroundColor: `${activeAgent.color}20`, color: activeAgent.color }}
                  title="Get mentor feedback on your journal entry"
                >
                  <MessageCircle size={14} />
                  <span>Reflect</span>
                </button>
              </form>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-border flex items-center justify-between gap-4">
              <button
                onClick={() => setShowMentorPanel(true)}
                className="p-1 px-2 rounded-full bg-secondary flex items-center gap-2 hover:bg-secondary/80 transition-all border border-border/50"
              >
                <AIAgentAvatar src={activeAgent.avatar} name={activeAgent.name} color={activeAgent.color} size="xs" />
                <span className="text-[10px] font-bold tracking-tight">{activeAgent.name}</span>
                <Sparkles size={10} className="text-primary" />
              </button>
              {isThinking && <AIThinkingIndicator message={`${activeAgent.name} is thinking...`} />}
              <Button onClick={handleSave} disabled={!content.trim()} className="flex-1 rounded-xl" style={{ backgroundColor: theme.primary }}>
                {observations.length > 0 ? "Save Reflection" : "Save & Get Feedback"}
              </Button>
            </div>
          </div>

          {/* Sidebar */}
          <AnimatePresence>
            {showMentorPanel && (
              <motion.div
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                className="w-full sm:w-80 bg-card border-l border-border flex flex-col absolute inset-y-0 right-0 z-50 shadow-2xl"
              >
                <div className="p-4 border-b border-border flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AIAgentAvatar src={activeAgent.avatar} name={activeAgent.name} color={activeAgent.color} size="sm" />
                    <span className="font-bold text-sm">Dialogue History</span>
                  </div>
                  <button onClick={() => setShowMentorPanel(false)} className="p-1 rounded-full hover:bg-secondary">×</button>
                </div>
                <div className="flex-1 overflow-auto p-4 space-y-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Select AI Agent</h3>
                    <Button variant="ghost" size="sm" onClick={() => setShowMentorPanel(false)}>Close</Button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {AI_AGENTS.filter(m => m.niche === activeAgent.niche).map(m => (
                      <button
                        key={m.id}
                        onClick={() => {
                          setActiveAgent(m)
                          setShowMentorPanel(false)
                          // Sync global state
                          updatePreferences({ primaryAgent: m.id })
                          setCurrentNiche(m.niche)
                        }}
                        className={`p-3 rounded-xl border transition-all flex flex-col items-center gap-2 ${activeAgent.id === m.id ? 'bg-primary/10 border-primary' : 'bg-card border-border hover:border-primary/50'
                          }`}
                      >
                        <AIAgentAvatar src={m.avatar} name={m.name} color={m.color} size="sm" />
                        <span className="text-[10px] font-bold">{m.name}</span>
                      </button>
                    ))}
                  </div>
                  {observations.map((obs, i) => (
                    <div key={i} className="space-y-2">
                      {obs.userQuestion && (
                        <div className="flex justify-end">
                          <div className="max-w-[80%] p-2 rounded-xl bg-primary/10 border border-primary/20 text-[11px]">
                            {obs.userQuestion}
                          </div>
                        </div>
                      )}
                      <div className="p-3 pr-8 rounded-2xl rounded-tl-none bg-card border border-border shadow-sm">
                        <p className="text-xs text-foreground leading-relaxed">{obs.observation}</p>
                      </div>
                      <div className="flex items-center gap-2 mt-1 px-1">
                        <span className="text-[9px] text-muted-foreground font-medium uppercase tracking-wider">{activeAgent.name} Signal</span>
                        <button onClick={() => handleSpeak(obs.observation)} className="text-[10px] font-bold text-primary flex items-center gap-1"><Volume2 size={10} /> LISTEN</button>
                        {obs.type === "question" && <button onClick={() => handleRespond(obs.observation)} className="text-[10px] font-bold text-primary underline">REPLY</button>}
                      </div>
                    </div>
                  ))}
                  {observations.length === 0 && <p className="text-center text-xs text-muted-foreground py-10">Start writing to hear from {activeAgent.name}.</p>}
                </div>
                <div className="p-4 border-t border-border">
                  <Button onClick={() => setShowMentorPanel(false)} className="w-full">Back to Writing</Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </MobileShell>
  )
}
