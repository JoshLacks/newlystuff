import { Database } from "lucide-react"

export function Header() {
  return (
    <header className="flex items-center gap-3 border-b border-border px-6 py-4">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
        <Database className="h-5 w-5 text-primary" />
      </div>
      <div className="flex flex-col">
        <h1 className="text-lg font-semibold text-foreground leading-tight text-balance">
          Document RAG Upload
        </h1>
        <p className="text-xs text-muted-foreground">
          Upload, chunk, embed, and store documents for retrieval
        </p>
      </div>
    </header>
  )
}
