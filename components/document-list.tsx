"use client"

import useSWR from "swr"
import { cn } from "@/lib/utils"
import { FileText, Trash2, Loader2, FileWarning } from "lucide-react"
import { useState } from "react"

interface DocumentInfo {
  id: string
  name: string
  fileType: string
  chunks: number
  uploadedAt: string
}

const fetcher = (url: string) => fetch(url).then((r) => r.json())

function FileTypeBadge({ type }: { type: string }) {
  const colorMap: Record<string, string> = {
    pdf: "bg-destructive/10 text-destructive",
    txt: "bg-primary/10 text-primary",
    md: "bg-accent text-accent-foreground",
  }

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium uppercase",
        colorMap[type] || "bg-muted text-muted-foreground"
      )}
    >
      {type}
    </span>
  )
}

function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

interface DocumentListProps {
  refreshKey?: number
}

export function DocumentList({ refreshKey }: DocumentListProps) {
  const { data, error, isLoading, mutate } = useSWR<{
    documents: DocumentInfo[]
  }>(`/api/documents?_=${refreshKey ?? 0}`, fetcher, {
    refreshInterval: 0,
    revalidateOnFocus: false,
  })

  const [deletingId, setDeletingId] = useState<string | null>(null)

  const handleDelete = async (doc: DocumentInfo) => {
    if (deletingId) return

    setDeletingId(doc.id)
    try {
      const response = await fetch(`/api/documents/${doc.id}`, {
        method: "DELETE",
      })

      if (response.ok) {
        mutate()
      }
    } catch {
      // Error is handled silently; user can retry
    } finally {
      setDeletingId(null)
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Loading documents...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
        <FileWarning className="h-8 w-8 text-muted-foreground" />
        <div>
          <p className="text-sm font-medium text-foreground">
            Failed to load documents
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Check your Upstash Vector connection and try again.
          </p>
        </div>
      </div>
    )
  }

  const documents = data?.documents || []

  if (documents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <FileText className="h-6 w-6 text-muted-foreground" />
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">
            No documents yet
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Upload documents above to get started.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-1.5">
      {documents.map((doc) => (
        <div
          key={doc.id}
          className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 transition-colors hover:bg-accent/30"
        >
          <FileText className="h-5 w-5 text-muted-foreground shrink-0" />

          <div className="flex flex-col gap-0.5 flex-1 min-w-0">
            <span className="text-sm font-medium text-card-foreground truncate">
              {doc.name}
            </span>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>{doc.chunks} chunks</span>
              <span className="text-border">|</span>
              <span>{formatDate(doc.uploadedAt)}</span>
            </div>
          </div>

          <FileTypeBadge type={doc.fileType} />

          <button
            onClick={() => handleDelete(doc)}
            disabled={deletingId === doc.id}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-md transition-colors shrink-0",
              deletingId === doc.id
                ? "text-muted-foreground cursor-not-allowed"
                : "text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            )}
            aria-label={`Delete ${doc.name}`}
          >
            {deletingId === doc.id ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
          </button>
        </div>
      ))}
    </div>
  )
}
