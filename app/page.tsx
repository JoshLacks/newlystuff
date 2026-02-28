"use client"

import { useState, useCallback } from "react"
import { Header } from "@/components/header"
import { DocumentUpload } from "@/components/document-upload"
import { DocumentList } from "@/components/document-list"

export default function Home() {
  const [refreshKey, setRefreshKey] = useState(0)

  const handleUploadComplete = useCallback(() => {
    setRefreshKey((prev) => prev + 1)
  }, [])

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />

      <main className="flex flex-1 flex-col items-center px-4 py-8">
        <div className="flex w-full max-w-2xl flex-col gap-8">
          {/* Upload Section */}
          <section>
            <div className="flex flex-col gap-1.5 mb-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Upload Documents
              </h2>
              <p className="text-xs text-muted-foreground">
                Files are parsed, chunked, embedded with OpenAI, and stored in
                Upstash Vector.
              </p>
            </div>
            <DocumentUpload onUploadComplete={handleUploadComplete} />
          </section>

          {/* Separator */}
          <div className="h-px bg-border" role="separator" />

          {/* Documents Section */}
          <section>
            <div className="flex flex-col gap-1.5 mb-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Stored Documents
              </h2>
              <p className="text-xs text-muted-foreground">
                Documents indexed in your vector database, ready for RAG
                retrieval.
              </p>
            </div>
            <DocumentList refreshKey={refreshKey} />
          </section>
        </div>
      </main>
    </div>
  )
}
