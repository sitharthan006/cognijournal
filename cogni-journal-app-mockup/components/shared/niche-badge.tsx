"use client"

import { cn } from "@/lib/utils"
import { type NicheType, NICHE_THEMES } from "@/lib/app-context"
import { Target, Heart, Sparkles } from "lucide-react"

interface NicheBadgeProps {
  niche: NicheType
  size?: "sm" | "md" | "lg"
  showIcon?: boolean
  className?: string
}

const nicheIcons = {
  productivity: Target,
  wellness: Heart,
  creativity: Sparkles,
}

const nicheLabels = {
  productivity: "Productivity",
  wellness: "Wellness",
  creativity: "Creativity",
}

export function NicheBadge({ niche, size = "md", showIcon = true, className }: NicheBadgeProps) {
  const theme = NICHE_THEMES[niche]
  const Icon = nicheIcons[niche]

  const sizeClasses = {
    sm: "px-2 py-0.5 text-xs gap-1",
    md: "px-3 py-1 text-sm gap-1.5",
    lg: "px-4 py-1.5 text-base gap-2",
  }

  const iconSizes = {
    sm: 12,
    md: 14,
    lg: 16,
  }

  return (
    <span
      className={cn("inline-flex items-center font-medium rounded-full", sizeClasses[size], className)}
      style={{
        backgroundColor: theme.accent,
        color: theme.primary,
      }}
    >
      {showIcon && <Icon size={iconSizes[size]} />}
      {nicheLabels[niche]}
    </span>
  )
}
