import { useEffect, useMemo, useState } from 'react'
import { getVocabProgress, recordVocabAnswer } from '../lib/progress'

// Shared "count / ∞ infinite" session for the multiple-choice quizzes.
// Every answer is recorded in the progress store (Leitner box per question):
// correct → box up (shown less), wrong → box 0 (shown most). In infinite mode
// the next question is a weighted random pick over the whole pool, and a
// wrongly answered question also comes back RETRY_GAP questions later.

const BOX_WEIGHT = [12, 6, 3, 2, 1, 1]
export const MASTERED_BOX = 3
const RETRY_GAP = 3

export type SessionMode = 'count' | 'infinite'

interface Options<P, Q> {
  /** Every possible item, for weighted picking and the "mastered" stat. */
  pool: P[]
  /** Stable, unique progress key per pool item (namespace it per quiz). */
  keyOf: (item: P) => string
  /** The fixed-length session used in count mode (existing quiz logic). */
  buildCount: () => Q[]
  /** Turn a pool item into a question (randomised parts allowed). */
  make: (item: P) => Q
  /** The pool item a question was made from. */
  itemOf: (q: Q) => P
  /** Values that should rebuild the session when they change. */
  deps: unknown[]
  /** Questions per count-mode session (for the toggle label). */
  size?: number
}

function pickWeighted<P>(pool: P[], keyOf: (p: P) => string, exclude?: P): P | undefined {
  const prog = getVocabProgress()
  const cands = pool.length > 1 && exclude !== undefined ? pool.filter((p) => p !== exclude) : pool
  if (cands.length === 0) return undefined
  const w = cands.map((p) => BOX_WEIGHT[Math.min(prog[keyOf(p)]?.box ?? 0, BOX_WEIGHT.length - 1)])
  let r = Math.random() * w.reduce((a, b) => a + b, 0)
  for (let i = 0; i < cands.length; i++) {
    r -= w[i]
    if (r <= 0) return cands[i]
  }
  return cands[cands.length - 1]
}

export function useAdaptiveSession<P, Q>(opts: Options<P, Q>) {
  const { pool, keyOf, buildCount, make, itemOf, deps, size = 30 } = opts
  const [mode, setMode] = useState<SessionMode>('count')
  const infinite = mode === 'infinite'
  const [version, setVersion] = useState(0)

  const base = useMemo<Q[]>(
    () => {
      if (!infinite) return buildCount()
      const first = pickWeighted(pool, keyOf)
      return first !== undefined ? [make(first)] : []
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [...deps, pool, version, mode],
  )

  const [extra, setExtra] = useState<Q[]>([])
  const [retries, setRetries] = useState<{ item: P; due: number }[]>([])
  const [index, setIndex] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    setExtra([])
    setRetries([])
    setIndex(0)
    setCorrect(0)
  }, [base])

  const items = useMemo(() => [...base, ...extra], [base, extra])
  const current: Q | undefined = items[index]

  const mastered = useMemo(() => {
    const prog = getVocabProgress()
    return pool.filter((p) => (prog[keyOf(p)]?.box ?? 0) >= MASTERED_BOX).length
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, tick])

  /** Record the answer to the current question. */
  const record = (ok: boolean) => {
    if (current === undefined) return
    const item = itemOf(current)
    if (ok) setCorrect((c) => c + 1)
    recordVocabAnswer(keyOf(item), ok)
    setTick((n) => n + 1)
    if (!ok && infinite) setRetries((r) => [...r, { item, due: index + RETRY_GAP }])
  }

  /** Move to the next question (infinite mode appends one first). */
  const advance = () => {
    if (infinite) {
      const cur = current !== undefined ? itemOf(current) : undefined
      const due = retries.find((r) => r.due <= index + 1 && r.item !== cur)
      const nextItem = due ? due.item : pickWeighted(pool, keyOf, cur)
      if (due) setRetries((r) => r.filter((x) => x !== due))
      if (nextItem !== undefined) setExtra((e) => [...e, make(nextItem)])
    }
    setIndex((i) => i + 1)
  }

  const total = items.length
  return {
    mode,
    setMode,
    infinite,
    items,
    index,
    current,
    total,
    finished: !infinite && total > 0 && index >= total,
    correct,
    mastered,
    poolSize: pool.length,
    size,
    session: base, // changes when the session is rebuilt (restart / mode switch)
    record,
    advance,
    restart: () => setVersion((v) => v + 1),
  }
}

export type AdaptiveSession = ReturnType<typeof useAdaptiveSession>
