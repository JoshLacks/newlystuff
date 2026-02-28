import { NextRequest, NextResponse } from "next/server"
import { getVectorIndex, type DocumentMetadata } from "@/lib/upstash"

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: documentId } = await params

    if (!documentId) {
      return NextResponse.json(
        { error: "Document ID is required" },
        { status: 400 }
      )
    }

    const index = getVectorIndex()

    // Find all vector IDs belonging to this document
    const vectorIds: string[] = []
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
        if (meta && meta.documentId === documentId) {
          vectorIds.push(vector.id as string)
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

    if (vectorIds.length === 0) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      )
    }

    // Delete in batches
    const BATCH_SIZE = 100
    for (let i = 0; i < vectorIds.length; i += BATCH_SIZE) {
      const batch = vectorIds.slice(i, i + BATCH_SIZE)
      await index.delete(batch)
    }

    return NextResponse.json({
      success: true,
      deleted: vectorIds.length,
    })
  } catch (error) {
    console.error("Delete document error:", error)
    return NextResponse.json(
      { error: "Failed to delete document." },
      { status: 500 }
    )
  }
}
