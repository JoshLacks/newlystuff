import { NextRequest, NextResponse } from "next/server"
import { getVectorIndex, type DocumentMetadata } from "@/lib/upstash"
import { generateEmbeddings } from "@/lib/openai"
import { chunkText } from "@/lib/chunker"
import { parseFile, getFileType, validateFile } from "@/lib/parsers"

export const maxDuration = 60

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get("file") as File | null

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    const validation = validateFile(file)
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 })
    }

    const fileType = getFileType(file.name)
    if (!fileType) {
      return NextResponse.json(
        { error: "Unsupported file type" },
        { status: 400 }
      )
    }

    // Step 1: Parse the file
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    let text: string

    try {
      text = await parseFile(buffer, fileType)
    } catch {
      return NextResponse.json(
        { error: "Failed to parse file. The file may be corrupted or empty." },
        { status: 422 }
      )
    }

    if (!text || text.trim().length === 0) {
      return NextResponse.json(
        { error: "No text content could be extracted from the file." },
        { status: 422 }
      )
    }

    // Step 2: Chunk the text
    const chunks = chunkText(text)

    if (chunks.length === 0) {
      return NextResponse.json(
        { error: "No meaningful content chunks could be created." },
        { status: 422 }
      )
    }

    // Step 3: Generate embeddings
    let embeddings: number[][]
    try {
      embeddings = await generateEmbeddings(chunks)
    } catch {
      return NextResponse.json(
        { error: "Failed to generate embeddings. Check your OpenAI API key." },
        { status: 500 }
      )
    }

    // Step 4: Upsert to Upstash Vector
    const documentId = crypto.randomUUID()
    const uploadedAt = new Date().toISOString()

    const vectors = chunks.map((chunk, index) => ({
      id: `${documentId}#${index}`,
      vector: embeddings[index],
      metadata: {
        documentId,
        documentName: file.name,
        fileType,
        chunkIndex: index,
        totalChunks: chunks.length,
        content: chunk.slice(0, 500),
        uploadedAt,
      } satisfies DocumentMetadata,
    }))

    const index = getVectorIndex()

    // Upsert in batches of 100
    const BATCH_SIZE = 100
    for (let i = 0; i < vectors.length; i += BATCH_SIZE) {
      const batch = vectors.slice(i, i + BATCH_SIZE)
      await index.upsert(batch)
    }

    return NextResponse.json({
      success: true,
      document: {
        id: documentId,
        name: file.name,
        fileType,
        chunks: chunks.length,
        uploadedAt,
      },
    })
  } catch (error) {
    console.error("Upload error:", error)
    return NextResponse.json(
      { error: "An unexpected error occurred during upload." },
      { status: 500 }
    )
  }
}
