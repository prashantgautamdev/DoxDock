import { describe, it, expect } from 'vitest'
import { dedupeFiles, skippedNotice } from './dedupeFiles.js'

function file(name, contents = new Uint8Array(100)) {
  return new File([contents], name, { type: 'application/octet-stream' })
}

describe('dedupeFiles', () => {
  it('returns all incoming when nothing exists', async () => {
    const incoming = [file('a.pdf'), file('b.pdf')]
    const { unique, skipped } = await dedupeFiles([], incoming)
    expect(unique).toHaveLength(2)
    expect(skipped).toBe(0)
  })

  it('skips files with the same name, size, and content', async () => {
    const existing = [file('a.pdf')]
    const incoming = [file('a.pdf'), file('b.pdf')]
    const { unique, skipped } = await dedupeFiles(existing, incoming)
    expect(unique).toHaveLength(1)
    expect(unique[0].name).toBe('b.pdf')
    expect(skipped).toBe(1)
  })

  it('deduplicates identical files within the same batch', async () => {
    const incoming = [file('a.pdf'), file('a.pdf')]
    const { unique, skipped } = await dedupeFiles([], incoming)
    expect(unique).toHaveLength(1)
    expect(skipped).toBe(1)
  })

  it('keeps same-name, same-size files when their contents differ', async () => {
    const existing = [file('document.pdf', new Uint8Array([1, 2, 3, 4]))]
    const incoming = [file('document.pdf', new Uint8Array([4, 3, 2, 1]))]
    const { unique, skipped } = await dedupeFiles(existing, incoming)
    expect(unique).toHaveLength(1)
    expect(skipped).toBe(0)
  })

  it('treats same name, different size as different', async () => {
    const existing = [file('a.pdf', new Uint8Array(100))]
    const incoming = [file('a.pdf', new Uint8Array(200))]
    const { unique, skipped } = await dedupeFiles(existing, incoming)
    expect(unique).toHaveLength(1)
    expect(skipped).toBe(0)
  })
})

describe('skippedNotice', () => {
  it('returns empty string when nothing skipped', () => {
    expect(skippedNotice(0)).toBe('')
  })

  it('formats singular', () => {
    expect(skippedNotice(1)).toBe('Skipped 1 file already added')
  })

  it('formats plural', () => {
    expect(skippedNotice(3)).toBe('Skipped 3 files already added')
  })
})
