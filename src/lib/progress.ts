// Vocabulary learning progress, persisted to localStorage (Leitner-style boxes).
// Keyed by word id so it's shared across UI languages and across vocab topics.

const KEY = 'pl-b1-progress-v1'
const MAX_BOX = 5
/** A word counts as "learned" once answered correctly at least once (box ≥ 1).
 *  A wrong answer drops it back to box 0 (un-learned). Boxes still climb to
 *  MAX_BOX so the selection weighting keeps de-prioritizing well-known words. */
export const LEARNED_BOX = 1

export interface WordProgress {
  box: number
  seen: number
  correct: number
  wrong: number
  last: number
}

interface Store {
  vocab: Record<string, WordProgress>
}

function read(): Store {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && parsed.vocab) return parsed as Store
    }
  } catch {
    // ignore corrupt / unavailable storage
  }
  return { vocab: {} }
}

function write(store: Store): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(store))
  } catch {
    // ignore quota / unavailable storage
  }
}

export function getVocabProgress(): Record<string, WordProgress> {
  return read().vocab
}

/** Record one answer: correct → move up a box; wrong → back to box 0. */
export function recordVocabAnswer(id: string, correct: boolean): void {
  const store = read()
  const p = store.vocab[id] ?? { box: 0, seen: 0, correct: 0, wrong: 0, last: 0 }
  p.seen += 1
  if (correct) {
    p.correct += 1
    p.box = Math.min(MAX_BOX, p.box + 1)
  } else {
    p.wrong += 1
    p.box = 0
  }
  p.last = Date.now()
  store.vocab[id] = p
  write(store)
}

export function resetVocabProgress(): void {
  const store = read()
  store.vocab = {}
  write(store)
}

/** How many of the given word ids are "learned" (box ≥ LEARNED_BOX). */
export function learnedCount(
  ids: string[],
  progress: Record<string, WordProgress> = getVocabProgress(),
): number {
  let n = 0
  for (const id of ids) if ((progress[id]?.box ?? 0) >= LEARNED_BOX) n++
  return n
}
