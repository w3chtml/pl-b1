import { useEffect, useState } from 'react'
import type {
  AccusativeItem,
  AdjDegreeItem,
  Countable,
  ExamItem,
  FutureBycItem,
  GenitiveItem,
  GenitivePluralItem,
  InstrumentalItem,
  Level,
  LocativeItem,
  MotionItem,
  NumberWord,
  PastVerbItem,
  PrepositionItem,
  PronounCaseItem,
  ShoppingItem,
  Topic,
  Verb,
  VocabularyItem,
  YearItem,
} from '../types'

// Target language to learn. A future "learn Czech" would add public/data/cs/.
const TARGET_LANG = 'pl'
const BASE = import.meta.env.BASE_URL // '/pl-b1/' — set by vite.config base

async function fetchJson<T>(file: string): Promise<T> {
  const res = await fetch(`${BASE}data/${TARGET_LANG}/${file}`)
  if (!res.ok) throw new Error(`Failed to load ${file}: ${res.status}`)
  return res.json() as Promise<T>
}

export interface QuizData {
  levels: Level[]
  topics: Topic[]
  vocabulary: VocabularyItem[]
  countables: Countable[]
  numbers: NumberWord[]
  verbs: Verb[]
  instrumentals: InstrumentalItem[]
  accusatives: AccusativeItem[]
  genitives: GenitiveItem[]
  genitivePlurals: GenitivePluralItem[]
  locatives: LocativeItem[]
  shopping: ShoppingItem[]
  pastVerbs: PastVerbItem[]
  futureByc: FutureBycItem[]
  motion: MotionItem[]
  pronounCases: PronounCaseItem[]
  prepositions: PrepositionItem[]
  years: YearItem[]
  examA1: ExamItem[]
  degrees: AdjDegreeItem[]
  adverbDegrees: AdjDegreeItem[]
}

export function useQuizData() {
  const [data, setData] = useState<QuizData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      fetchJson<Level[]>('levels.json'),
      fetchJson<Topic[]>('topics.json'),
      fetchJson<VocabularyItem[]>('vocabulary.json'),
      fetchJson<Countable[]>('countables.json'),
      fetchJson<NumberWord[]>('numbers.json'),
      fetchJson<Verb[]>('conjugations.json'),
      fetchJson<InstrumentalItem[]>('instrumental.json'),
      fetchJson<AccusativeItem[]>('accusative.json'),
      fetchJson<GenitiveItem[]>('genitive.json'),
      fetchJson<GenitivePluralItem[]>('genitive-plural.json'),
      fetchJson<LocativeItem[]>('locative.json'),
      fetchJson<ShoppingItem[]>('shopping.json'),
      fetchJson<PastVerbItem[]>('past-verbs.json'),
      fetchJson<FutureBycItem[]>('future-byc.json'),
      fetchJson<MotionItem[]>('motion-verbs.json'),
      fetchJson<PronounCaseItem[]>('pronoun-cases.json'),
      fetchJson<PrepositionItem[]>('prepositions.json'),
      fetchJson<YearItem[]>('years.json'),
      fetchJson<ExamItem[]>('exam-a1.json'),
      fetchJson<AdjDegreeItem[]>('adjective-degrees.json'),
      fetchJson<AdjDegreeItem[]>('adverb-degrees.json'),
    ])
      .then(
        ([
          levels,
          topics,
          vocabulary,
          countables,
          numbers,
          verbs,
          instrumentals,
          accusatives,
          genitives,
          genitivePlurals,
          locatives,
          shopping,
          pastVerbs,
          futureByc,
          motion,
          pronounCases,
          prepositions,
          years,
          examA1,
          degrees,
          adverbDegrees,
        ]) => {
          if (cancelled) return
          setData({
            levels: [...levels].sort((a, b) => a.order - b.order),
            topics,
            vocabulary,
            countables,
            numbers,
            verbs,
            instrumentals,
            accusatives,
            genitives,
            genitivePlurals,
            locatives,
            shopping,
            pastVerbs,
            futureByc,
            motion,
            pronounCases,
            prepositions,
            years,
            examA1,
            degrees,
            adverbDegrees,
          })
        },
      )
      .catch((e) => {
        if (!cancelled) setError(String(e))
      })
    return () => {
      cancelled = true
    }
  }, [])

  return { data, error, loading: !data && !error }
}
