"use client"

import Image from "next/image"
import { cn } from "@/lib/utils"

interface AIAgentAvatarProps {
  src: string
  name: string
  color: string
  size?: "xs" | "sm" | "md" | "lg" | "xl"
  showRing?: boolean
  isActive?: boolean
  className?: string
}

const sizeClasses = {
  xs: "w-8 h-8",
  sm: "w-10 h-10",
  md: "w-14 h-14",
  lg: "w-20 h-20",
  xl: "w-28 h-28",
}

export function AIAgentAvatar({
  src,
  name,
  color,
  size = "md",
  showRing = false,
  isActive = false,
  className,
}: AIAgentAvatarProps) {
  return (
    <div
      className={cn(
        "relative rounded-full overflow-hidden",
        sizeClasses[size],
        showRing && "ring-2 ring-offset-2",
        isActive && "ring-4",
        className,
      )}
      style={{
        "--tw-ring-color": showRing || isActive ? color : undefined,
      } as React.CSSProperties}
    >
      <Image src={src || "/placeholder.svg"} alt={name} fill className="object-cover" />
      {isActive && (
        <div
          className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white"
          style={{ backgroundColor: color }}
        />
      )}
    </div>
  )
}
