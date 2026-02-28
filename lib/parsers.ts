export type SupportedFileType = "pdf" | "txt" | "md"

export function getFileType(filename: string): SupportedFileType | null {
  const ext = filename.split(".").pop()?.toLowerCase()
  switch (ext) {
    case "pdf":
      return "pdf"
    case "txt":
      return "txt"
    case "md":
    case "markdown":
      return "md"
    default:
      return null
  }
}

export async function parseFile(
  buffer: Buffer,
  fileType: SupportedFileType
): Promise<string> {
  switch (fileType) {
    case "pdf":
      return parsePDF(buffer)
    case "txt":
      return parseTXT(buffer)
    case "md":
      return parseMarkdown(buffer)
    default:
      throw new Error(`Unsupported file type: ${fileType}`)
  }
}

async function parsePDF(buffer: Buffer): Promise<string> {
  const pdfParse = (await import("pdf-parse")).default
  const data = await pdfParse(buffer)
  return data.text
}

function parseTXT(buffer: Buffer): string {
  return buffer.toString("utf-8")
}

function parseMarkdown(buffer: Buffer): string {
  const raw = buffer.toString("utf-8")
  return raw
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/`{3}[\s\S]*?`{3}/g, "")
    .replace(/`(.*?)`/g, "$1")
    .replace(/!\[.*?\]\(.*?\)/g, "")
    .replace(/\[([^\]]+)\]\(.*?\)/g, "$1")
    .replace(/^[-*+]\s+/gm, "")
    .replace(/^\d+\.\s+/gm, "")
    .replace(/^>\s+/gm, "")
    .replace(/---+/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB

export function validateFile(
  file: File
): { valid: true } | { valid: false; error: string } {
  const fileType = getFileType(file.name)

  if (!fileType) {
    return {
      valid: false,
      error: `Unsupported file type. Please upload PDF, TXT, or Markdown files.`,
    }
  }

  if (file.size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `File size exceeds 10MB limit.`,
    }
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: `File is empty.`,
    }
  }

  return { valid: true }
}
