"use client"

import { motion } from "framer-motion"
import { cn } from "@/lib/utils"

interface AIThinkingIndicatorProps {
  message?: string
  color?: string
  className?: string
}

export function AIThinkingIndicator({
  message = "Thinking...",
  color = "#2563eb",
  className,
}: AIThinkingIndicatorProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: color }}
            animate={{
              scale: [1, 1.3, 1],
              opacity: [0.5, 1, 0.5],
            }}
            transition={{
              duration: 1,
              repeat: Number.POSITIVE_INFINITY,
              delay: i * 0.2,
            }}
          />
        ))}
      </div>
      <span className="text-sm text-muted-foreground">{message}</span>
    </div>
  )
}
