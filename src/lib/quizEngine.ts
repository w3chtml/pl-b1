import type { NativeLanguage } from '../i18n'
import type { Exercise, Topic, VocabularyItem } from '../types'
import { GENERATORS } from './generators'

/** Fisher–Yates shuffle (returns a new array). */
export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function filterVocabulary(
  vocab: VocabularyItem[],
  filter: Topic['filter'] = {},
): VocabularyItem[] {
  return vocab.filter((item) => {
    if (filter.level && item.level !== filter.level) return false
    if (filter.pos && item.pos !== filter.pos) return false
    if (filter.category && item.category !== filter.category) return false
    return true
  })
}

/** Resolve a word's meaning in the learner's native language. Falls back through
 *  the other available languages (some imported words lack English) so there is
 *  always something to show. */
export function translate(item: VocabularyItem, nativeLang: NativeLanguage): string {
  const tr = item.translations
  return tr[nativeLang] ?? tr.en ?? tr.uk ?? tr.ru ?? '—'
}

/** Reorder so no two consecutive items share the same key (whenever possible),
 *  so the user never answers the exact same question twice in a row. Greedily
 *  emits the most-frequent remaining key that differs from the previous one. */
export function avoidAdjacentDuplicates<T>(
  items: T[],
  key: (item: T) => string | number,
): T[] {
  const groups = new Map<string | number, T[]>()
  for (const item of items) {
    const k = key(item)
    const g = groups.get(k)
    if (g) g.push(item)
    else groups.set(k, [item])
  }

  const result: T[] = []
  let lastKey: string | number | null = null
  for (let n = 0; n < items.length; n++) {
    let bestKey: string | number | null = null
    let bestLen = 0
    for (const [k, arr] of groups) {
      if (arr.length === 0 || k === lastKey) continue
      if (arr.length > bestLen) {
        bestLen = arr.length
        bestKey = k
      }
    }
    // Only the previous key has items left → an adjacent repeat is unavoidable.
    if (bestKey === null) {
      for (const [k, arr] of groups) {
        if (arr.length > 0) {
          bestKey = k
          break
        }
      }
    }
    const arr = groups.get(bestKey as string | number)!
    result.push(arr.pop()!)
    lastKey = bestKey
  }
  return result
}

export type CountForm = 'one' | 'few' | 'many'

/** Polish number → noun-form category.
 *  1 → one; 2-4 / 22-24 / … → few; everything else (5-21, teens, 0) → many. */
export function polishCountForm(n: number): CountForm {
  if (n === 1) return 'one'
  const lastTwo = n % 100
  const last = n % 10
  if (lastTwo >= 12 && lastTwo <= 14) return 'many'
  if (last >= 2 && last <= 4) return 'few'
  return 'many'
}

/** Take `n` numbers from a pool, distinct where possible (cycles a reshuffled
 *  pool only if `n` exceeds the pool size). */
function sample(pool: number[], n: number): number[] {
  const out: number[] = []
  while (out.length < n) {
    for (const x of shuffle(pool)) {
      if (out.length >= n) break
      out.push(x)
    }
  }
  return out
}

/** Generate a varied set of numbers for the counting quiz, mixing all three
 *  forms (including the tricky teens and 22-24 range). The "one" form is only
 *  the number 1, so it gets a modest share rather than flooding the round;
 *  "few" and "many" draw distinct, varied numbers. */
export function buildCountingQuiz(count = 20): number[] {
  const pools: Record<CountForm, number[]> = { one: [], few: [], many: [] }
  for (let n = 1; n <= 99; n++) pools[polishCountForm(n)].push(n)

  const oneCount = Math.max(2, Math.round(count * 0.15))
  const remaining = count - oneCount
  const fewCount = Math.round(remaining * 0.4)
  const manyCount = remaining - fewCount

  const numbers = shuffle([
    ...sample(pools.one, oneCount),
    ...sample(pools.few, fewCount),
    ...sample(pools.many, manyCount),
  ])
  // The same number (e.g. 1 → "rok") can appear several times; make sure two
  // identical questions are never adjacent.
  return avoidAdjacentDuplicates(numbers, (n) => n)
}

/** Pick the singular nouns (that have a known gender) for the ten/ta/to quiz,
 *  shuffled and capped to a digestible session length. */
export function buildGenderQuiz(
  vocab: VocabularyItem[],
  filter: Topic['filter'],
  limit = 30,
): VocabularyItem[] {
  const pool = filterVocabulary(vocab, filter).filter((item) => item.gender)
  return shuffle(pool).slice(0, limit)
}

/** Pick phrases that carry a formal/informal register, for the register quiz. */
export function buildRegisterQuiz(
  vocab: VocabularyItem[],
  filter: Topic['filter'],
  limit = 40,
): VocabularyItem[] {
  const pool = filterVocabulary(vocab, filter).filter((item) => item.register)
  return shuffle(pool).slice(0, limit)
}

// Selection weight by Leitner box: lower box (less known) = picked more often.
const VOCAB_BOX_WEIGHT = [12, 6, 3, 2, 1, 1]

/** Build a vocabulary-training session, weighted by learning progress: unknown
 *  / low-box words are far more likely to appear than well-known ones. Samples
 *  without replacement so a word never repeats within a session. */
export function buildVocabSession(
  pool: VocabularyItem[],
  nativeLang: NativeLanguage,
  boxes: Record<string, number>,
  limit = 20,
): Exercise[] {
  const items = [...pool]
  const weights = items.map((it) => {
    const box = boxes[it.id] ?? 0
    return VOCAB_BOX_WEIGHT[Math.min(box, VOCAB_BOX_WEIGHT.length - 1)]
  })

  const chosen: VocabularyItem[] = []
  const count = Math.min(limit, items.length)
  for (let n = 0; n < count; n++) {
    let total = 0
    for (const w of weights) total += w
    if (total <= 0) break
    let r = Math.random() * total
    let idx = weights.findIndex((w) => w > 0)
    for (let i = 0; i < items.length; i++) {
      if (weights[i] <= 0) continue
      r -= weights[i]
      if (r <= 0) {
        idx = i
        break
      }
    }
    chosen.push(items[idx])
    weights[idx] = 0 // remove from pool
  }

  return chosen.map((item) => ({
    id: item.id,
    prompt: item.term,
    answer: translate(item, nativeLang),
  }))
}

/** Pick a single progress-weighted vocabulary card (for Infinite mode), avoiding
 *  an immediate repeat of `excludeId`. Reads fresh boxes each call. */
export function pickVocab(
  pool: VocabularyItem[],
  nativeLang: NativeLanguage,
  boxes: Record<string, number>,
  excludeId?: string,
): Exercise | null {
  const candidates =
    excludeId && pool.length > 1 ? pool.filter((it) => it.id !== excludeId) : pool
  if (candidates.length === 0) return null
  let total = 0
  const weights = candidates.map((it) => {
    const w = VOCAB_BOX_WEIGHT[Math.min(boxes[it.id] ?? 0, VOCAB_BOX_WEIGHT.length - 1)]
    total += w
    return w
  })
  let r = Math.random() * total
  let idx = candidates.length - 1
  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i]
    if (r <= 0) {
      idx = i
      break
    }
  }
  const item = candidates[idx]
  return { id: item.id, prompt: item.term, answer: translate(item, nativeLang) }
}

/** Build the list of exercises for a topic. Vocabulary topics map each word to
 *  a prompt/answer card; generated topics run their named generator. */
export function buildExercises(
  topic: Topic,
  vocab: VocabularyItem[],
  nativeLang: NativeLanguage,
): Exercise[] {
  const pool = filterVocabulary(vocab, topic.filter)

  if (topic.type === 'generated') {
    const gen = topic.generator ? GENERATORS[topic.generator] : undefined
    return gen ? shuffle(gen(pool, nativeLang)) : []
  }

  return shuffle(
    pool.map((item) => ({
      id: item.id,
      prompt: item.term,
      answer: translate(item, nativeLang),
    })),
  )
}
