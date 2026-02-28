import { Index } from "@upstash/vector"

export interface DocumentMetadata {
  documentId: string
  documentName: string
  fileType: string
  chunkIndex: number
  totalChunks: number
  content: string
  uploadedAt: string
}

let indexInstance: Index<DocumentMetadata> | null = null

export function getVectorIndex(): Index<DocumentMetadata> {
  if (!indexInstance) {
    const url = process.env.UPSTASH_VECTOR_REST_URL
    const token = process.env.UPSTASH_VECTOR_REST_TOKEN

    if (!url || !token) {
      throw new Error(
        "Missing UPSTASH_VECTOR_REST_URL or UPSTASH_VECTOR_REST_TOKEN environment variables"
      )
    }

    indexInstance = new Index<DocumentMetadata>({ url, token })
  }

  return indexInstance
}
