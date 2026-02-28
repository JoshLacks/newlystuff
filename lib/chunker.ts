export interface ChunkOptions {
  chunkSize?: number
  chunkOverlap?: number
}

const DEFAULT_CHUNK_SIZE = 1000
const DEFAULT_CHUNK_OVERLAP = 200

const SEPARATORS = ["\n\n", "\n", ". ", "! ", "? ", "; ", ", ", " ", ""]

export function chunkText(
  text: string,
  options: ChunkOptions = {}
): string[] {
  const chunkSize = options.chunkSize ?? DEFAULT_CHUNK_SIZE
  const chunkOverlap = options.chunkOverlap ?? DEFAULT_CHUNK_OVERLAP

  const cleanedText = text.replace(/\r\n/g, "\n").trim()

  if (cleanedText.length <= chunkSize) {
    return cleanedText.length > 0 ? [cleanedText] : []
  }

  return recursiveSplit(cleanedText, SEPARATORS, chunkSize, chunkOverlap)
}

function recursiveSplit(
  text: string,
  separators: string[],
  chunkSize: number,
  chunkOverlap: number
): string[] {
  const chunks: string[] = []

  const separator = findBestSeparator(text, separators)

  const splits =
    separator === ""
      ? text.split("")
      : text.split(separator).filter((s) => s.length > 0)

  let currentChunk = ""

  for (const split of splits) {
    const piece = separator === "" ? split : split
    const wouldBe = currentChunk
      ? currentChunk + separator + piece
      : piece

    if (wouldBe.length <= chunkSize) {
      currentChunk = wouldBe
    } else {
      if (currentChunk.length > 0) {
        chunks.push(currentChunk.trim())
      }

      if (piece.length > chunkSize) {
        const nextSeparators = separators.slice(
          separators.indexOf(separator) + 1
        )
        if (nextSeparators.length > 0) {
          const subChunks = recursiveSplit(
            piece,
            nextSeparators,
            chunkSize,
            chunkOverlap
          )
          chunks.push(...subChunks)
          currentChunk = ""
        } else {
          for (let i = 0; i < piece.length; i += chunkSize - chunkOverlap) {
            chunks.push(piece.slice(i, i + chunkSize).trim())
          }
          currentChunk = ""
        }
      } else {
        if (chunkOverlap > 0 && currentChunk.length > 0) {
          const overlapText = currentChunk.slice(-chunkOverlap)
          currentChunk = overlapText + separator + piece
        } else {
          currentChunk = piece
        }
      }
    }
  }

  if (currentChunk.trim().length > 0) {
    chunks.push(currentChunk.trim())
  }

  return chunks.filter((c) => c.length > 0)
}

function findBestSeparator(text: string, separators: string[]): string {
  for (const sep of separators) {
    if (sep === "") return sep
    if (text.includes(sep)) return sep
  }
  return ""
}
