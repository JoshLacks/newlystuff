"use client"

import { cn } from "@/lib/utils"
import { Check, Loader2, AlertCircle } from "lucide-react"

export type PipelineStep =
  | "idle"
  | "uploading"
  | "parsing"
  | "chunking"
  | "embedding"
  | "storing"
  | "complete"
  | "error"

const STEPS = [
  { key: "uploading", label: "Upload" },
  { key: "parsing", label: "Parse" },
  { key: "chunking", label: "Chunk" },
  { key: "embedding", label: "Embed" },
  { key: "storing", label: "Store" },
] as const

const STEP_ORDER = STEPS.map((s) => s.key)

function getStepStatus(
  stepKey: string,
  currentStep: PipelineStep
): "pending" | "active" | "complete" | "error" {
  if (currentStep === "error") {
    const currentIndex = STEP_ORDER.indexOf(
      currentStep as (typeof STEP_ORDER)[number]
    )
    const stepIndex = STEP_ORDER.indexOf(
      stepKey as (typeof STEP_ORDER)[number]
    )
    if (stepIndex < currentIndex) return "complete"
    return "error"
  }
  if (currentStep === "complete") return "complete"

  const currentIndex = STEP_ORDER.indexOf(
    currentStep as (typeof STEP_ORDER)[number]
  )
  const stepIndex = STEP_ORDER.indexOf(stepKey as (typeof STEP_ORDER)[number])

  if (currentIndex === -1) return "pending"
  if (stepIndex < currentIndex) return "complete"
  if (stepIndex === currentIndex) return "active"
  return "pending"
}

interface ProcessingStatusProps {
  step: PipelineStep
  error?: string
  fileName?: string
}

export function ProcessingStatus({
  step,
  error,
  fileName,
}: ProcessingStatusProps) {
  if (step === "idle") return null

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      {fileName && (
        <p className="text-sm font-medium text-card-foreground truncate">
          {fileName}
        </p>
      )}

      <div className="flex items-center gap-1">
        {STEPS.map((s, i) => {
          const status = getStepStatus(s.key, step)
          return (
            <div key={s.key} className="flex items-center gap-1 flex-1">
              <div className="flex flex-col items-center gap-1.5 flex-1">
                <div
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full border-2 transition-all duration-300",
                    status === "complete" &&
                      "border-primary bg-primary text-primary-foreground",
                    status === "active" &&
                      "border-primary bg-primary/10 text-primary",
                    status === "pending" &&
                      "border-muted bg-muted/50 text-muted-foreground",
                    status === "error" &&
                      "border-destructive bg-destructive/10 text-destructive"
                  )}
                >
                  {status === "complete" ? (
                    <Check className="h-4 w-4" />
                  ) : status === "active" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : status === "error" ? (
                    <AlertCircle className="h-4 w-4" />
                  ) : (
                    <span className="text-xs font-medium">{i + 1}</span>
                  )}
                </div>
                <span
                  className={cn(
                    "text-xs font-medium transition-colors",
                    status === "complete" && "text-primary",
                    status === "active" && "text-primary",
                    status === "pending" && "text-muted-foreground",
                    status === "error" && "text-destructive"
                  )}
                >
                  {s.label}
                </span>
              </div>

              {i < STEPS.length - 1 && (
                <div
                  className={cn(
                    "h-0.5 flex-1 rounded-full transition-colors duration-300 mb-5",
                    status === "complete" ? "bg-primary" : "bg-muted"
                  )}
                />
              )}
            </div>
          )
        })}
      </div>

      {step === "complete" && (
        <p className="text-sm text-primary font-medium">
          Document processed and stored successfully.
        </p>
      )}

      {step === "error" && error && (
        <p className="text-sm text-destructive">{error}</p>
      )}
    </div>
  )
}
