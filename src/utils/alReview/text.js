/**
 * Splits text into at most `maxLines` lines of roughly `maxLen` characters,
 * breaking on spaces. Used to fit labels inside SVG shapes.
 */
export function wrapText (text, maxLen = 22, maxLines = 3) {
  const lines = []
  let line = ''
  for (const word of String(text ?? '').split(' ')) {
    const candidate = `${line} ${word}`.trim()
    if (candidate.length > maxLen && line) {
      lines.push(line)
      line = word
    } else {
      line = candidate
    }
  }
  if (line) lines.push(line)
  return lines.slice(0, maxLines)
}
