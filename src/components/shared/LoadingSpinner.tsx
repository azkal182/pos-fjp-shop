import { cn } from "@/lib/utils"
import { Spinner } from "@/components/ui/spinner"

interface LoadingSpinnerProps {
  size?: "sm" | "md" | "lg"
  className?: string
  centered?: boolean
}

const sizeMap = {
  sm: "size-4",
  md: "size-6",
  lg: "size-8",
}

export function LoadingSpinner({ size = "md", className, centered = false }: LoadingSpinnerProps) {
  const spinner = (
    <Spinner className={cn("text-muted-foreground", sizeMap[size], className)} />
  )

  if (centered) {
    return (
      <div className="flex items-center justify-center w-full h-full min-h-[200px]">
        {spinner}
      </div>
    )
  }

  return spinner
}
