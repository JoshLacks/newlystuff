import { NextResponse } from "next/server"
import { getVectorIndex, type DocumentMetadata } from "@/lib/upstash"

export interface DocumentInfo {
  id: string
  name: string
  fileType: string
  chunks: number
  uploadedAt: string
}

export async function GET() {
  try {
    const index = getVectorIndex()

    // Use range to fetch all vectors with metadata
    const documentsMap = new Map<string, DocumentInfo>()
    let cursor = "0"
    let hasMore = true

    while (hasMore) {
      const result = await index.range({
        cursor,
        limit: 1000,
        includeMetadata: true,
      })

      for (const vector of result.vectors) {
        const meta = vector.metadata as DocumentMetadata | undefined
        if (meta && !documentsMap.has(meta.documentId)) {
          documentsMap.set(meta.documentId, {
            id: meta.documentId,
            name: meta.documentName,
            fileType: meta.fileType,
            chunks: meta.totalChunks,
            uploadedAt: meta.uploadedAt,
          })
        }
      }

      if (
        !result.nextCursor ||
        result.nextCursor === "" ||
        result.nextCursor === cursor
      ) {
        hasMore = false
      } else {
        cursor = result.nextCursor
      }
    }

    const documents = Array.from(documentsMap.values()).sort(
      (a, b) =>
        new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    )

    return NextResponse.json({ documents })
  } catch (error) {
    console.error("Fetch documents error:", error)
    return NextResponse.json(
      { error: "Failed to fetch documents." },
      { status: 500 }
    )
  }
}
