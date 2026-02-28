"use client"

import { useCallback, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { Upload, FileText, X } from "lucide-react"
import { ProcessingStatus, type PipelineStep } from "./processing-status"

const ACCEPTED_TYPES = [
  "application/pdf",
  "text/plain",
  "text/markdown",
  "text/x-markdown",
]
const ACCEPTED_EXTENSIONS = [".pdf", ".txt", ".md", ".markdown"]
const MAX_SIZE = 10 * 1024 * 1024

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function isValidFile(file: File): boolean {
  const ext = "." + file.name.split(".").pop()?.toLowerCase()
  return (
    (ACCEPTED_TYPES.includes(file.type) ||
      ACCEPTED_EXTENSIONS.includes(ext)) &&
    file.size <= MAX_SIZE &&
    file.size > 0
  )
}

interface DocumentUploadProps {
  onUploadComplete?: () => void
}

export function DocumentUpload({ onUploadComplete }: DocumentUploadProps) {
  const [isDragOver, setIsDragOver] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [processing, setProcessing] = useState<{
    step: PipelineStep
    error?: string
    fileName?: string
    currentIndex?: number
    total?: number
  }>({ step: "idle" })
  const inputRef = useRef<HTMLInputElement>(null)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)

    const files = Array.from(e.dataTransfer.files).filter(isValidFile)
    if (files.length > 0) {
      setSelectedFiles((prev) => [...prev, ...files])
    }
  }, [])

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []).filter(isValidFile)
      if (files.length > 0) {
        setSelectedFiles((prev) => [...prev, ...files])
      }
      if (inputRef.current) {
        inputRef.current.value = ""
      }
    },
    []
  )

  const removeFile = useCallback((index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const uploadFiles = useCallback(async () => {
    if (selectedFiles.length === 0) return

    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i]

      try {
        setProcessing({
          step: "uploading",
          fileName: file.name,
          currentIndex: i,
          total: selectedFiles.length,
        })

        const formData = new FormData()
        formData.append("file", file)

        setProcessing((prev) => ({ ...prev, step: "parsing" }))

        // Small delay for visual feedback
        await new Promise((r) => setTimeout(r, 300))
        setProcessing((prev) => ({ ...prev, step: "chunking" }))

        await new Promise((r) => setTimeout(r, 300))
        setProcessing((prev) => ({ ...prev, step: "embedding" }))

        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        })

        if (!response.ok) {
          const data = await response.json()
          throw new Error(data.error || "Upload failed")
        }

        setProcessing((prev) => ({ ...prev, step: "storing" }))
        await new Promise((r) => setTimeout(r, 300))

        setProcessing((prev) => ({ ...prev, step: "complete" }))
        await new Promise((r) => setTimeout(r, 1000))
      } catch (err) {
        setProcessing((prev) => ({
          ...prev,
          step: "error",
          error:
            err instanceof Error ? err.message : "An unknown error occurred",
        }))
        await new Promise((r) => setTimeout(r, 2000))
      }
    }

    setSelectedFiles([])
    setProcessing({ step: "idle" })
    onUploadComplete?.()
  }, [selectedFiles, onUploadComplete])

  const isProcessing = processing.step !== "idle"

  return (
    <div className="flex flex-col gap-4">
      {/* Drop zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !isProcessing && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        aria-label="Upload documents"
        className={cn(
          "relative flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-8 transition-all cursor-pointer",
          isDragOver
            ? "border-primary bg-primary/5 scale-[1.01]"
            : "border-border hover:border-primary/50 hover:bg-accent/50",
          isProcessing && "pointer-events-none opacity-60"
        )}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <Upload className="h-6 w-6 text-primary" />
        </div>
        <div className="flex flex-col items-center gap-1 text-center">
          <p className="text-sm font-medium text-foreground">
            Drop files here or click to browse
          </p>
          <p className="text-xs text-muted-foreground">
            PDF, TXT, Markdown - up to 10MB each
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.txt,.md,.markdown"
          multiple
          onChange={handleFileSelect}
          className="sr-only"
          aria-hidden="true"
        />
      </div>

      {/* Selected files */}
      {selectedFiles.length > 0 && !isProcessing && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-foreground">
            {selectedFiles.length} file{selectedFiles.length !== 1 ? "s" : ""}{" "}
            selected
          </p>
          <div className="flex flex-col gap-1.5">
            {selectedFiles.map((file, index) => (
              <div
                key={`${file.name}-${index}`}
                className="flex items-center gap-3 rounded-md border border-border bg-card px-3 py-2"
              >
                <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="text-sm text-card-foreground truncate flex-1">
                  {file.name}
                </span>
                <span className="text-xs text-muted-foreground shrink-0">
                  {formatFileSize(file.size)}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    removeFile(index)
                  }}
                  className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
                  aria-label={`Remove ${file.name}`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <button
            onClick={uploadFiles}
            className="mt-2 flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Upload className="h-4 w-4" />
            Upload and Process{" "}
            {selectedFiles.length > 1
              ? `${selectedFiles.length} Files`
              : "File"}
          </button>
        </div>
      )}

      {/* Processing status */}
      {isProcessing && (
        <div className="flex flex-col gap-2">
          {processing.total && processing.total > 1 && (
            <p className="text-xs text-muted-foreground">
              Processing file {(processing.currentIndex ?? 0) + 1} of{" "}
              {processing.total}
            </p>
          )}
          <ProcessingStatus
            step={processing.step}
            error={processing.error}
            fileName={processing.fileName}
          />
        </div>
      )}
    </div>
  )
}
