import OpenAI from "openai"

let client: OpenAI | null = null

function getClient(): OpenAI {
  if (!client) {
    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) {
      throw new Error("Missing OPENAI_API_KEY environment variable")
    }
    client = new OpenAI({ apiKey })
  }
  return client
}

const EMBEDDING_MODEL = "text-embedding-3-small"
const MAX_BATCH_SIZE = 100

export async function generateEmbeddings(
  texts: string[]
): Promise<number[][]> {
  const openai = getClient()
  const allEmbeddings: number[][] = []

  for (let i = 0; i < texts.length; i += MAX_BATCH_SIZE) {
    const batch = texts.slice(i, i + MAX_BATCH_SIZE)

    const response = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: batch,
    })

    const batchEmbeddings = response.data
      .sort((a, b) => a.index - b.index)
      .map((item) => item.embedding)

    allEmbeddings.push(...batchEmbeddings)
  }

  return allEmbeddings
}
