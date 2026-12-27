// Shared file-batch de-duplication for the "add files" flows.

/**
 * Build a stable identity from the file name, size, and content. Name and size
 * alone are not sufficient: different documents can legitimately share both.
 */
async function keyOf(file) {
  const contents = await file.arrayBuffer()
  const digest = await crypto.subtle.digest('SHA-256', contents)
  const hash = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
  return `${file.name}:${file.size}:${hash}`
}

/**
 * Split an incoming batch into the files worth adding and a count of the ones
 * skipped as duplicates. A file is a duplicate if its name, size, and content
 * match one already in `existing` OR one earlier in the same batch. Order of
 * the kept files is preserved.
 *
 * @param {File[]} existing - files already in the list
 * @param {File[]} incoming - the newly selected batch
 * @returns {Promise<{ unique: File[], skipped: number }>}
 */
export async function dedupeFiles(existing, incoming) {
  const existingKeys = await Promise.all(existing.map(keyOf))
  const seen = new Set(existingKeys)
  const unique = []
  let skipped = 0

  for (const file of incoming) {
    const key = await keyOf(file)
    if (seen.has(key)) {
      skipped += 1
      continue
    }
    seen.add(key)
    unique.push(file)
  }

  return { unique, skipped }
}

/** "Skipped N file(s) already added", or '' when nothing was skipped. */
export function skippedNotice(skipped) {
  if (skipped < 1) return ''
  return `Skipped ${skipped} file${skipped > 1 ? 's' : ''} already added`
}
