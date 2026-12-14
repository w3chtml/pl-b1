import {
  Box,
  Button,
  Card,
  Center,
  Container,
  Group,
  Loader,
  Progress,
  SegmentedControl,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { DataState } from '../components/DataState'
import type { NativeLanguage } from '../i18n'
import { useQuizData } from '../hooks/useQuizData'
import {
  buildExercises,
  buildVocabSession,
  filterVocabulary,
  pickVocab,
} from '../lib/quizEngine'
import {
  getVocabProgress,
  learnedCount,
  recordVocabAnswer,
} from '../lib/progress'
import type { Exercise, Topic } from '../types'

// Each specialised quiz is its own lazily-loaded chunk.
const GenderQuiz = lazy(() =>
  import('./GenderQuiz').then((m) => ({ default: m.GenderQuiz })),
)
const CountingQuiz = lazy(() =>
  import('./CountingQuiz').then((m) => ({ default: m.CountingQuiz })),
)
const RegisterQuiz = lazy(() =>
  import('./RegisterQuiz').then((m) => ({ default: m.RegisterQuiz })),
)
const NumberQuiz = lazy(() =>
  import('./NumberQuiz').then((m) => ({ default: m.NumberQuiz })),
)
const ConjugationQuiz = lazy(() =>
  import('./ConjugationQuiz').then((m) => ({ default: m.ConjugationQuiz })),
)
const InstrumentalQuiz = lazy(() =>
  import('./InstrumentalQuiz').then((m) => ({ default: m.InstrumentalQuiz })),
)
const AccusativeQuiz = lazy(() =>
  import('./AccusativeQuiz').then((m) => ({ default: m.AccusativeQuiz })),
)
const GenitiveQuiz = lazy(() =>
  import('./GenitiveQuiz').then((m) => ({ default: m.GenitiveQuiz })),
)
const GenitivePluralQuiz = lazy(() =>
  import('./GenitivePluralQuiz').then((m) => ({ default: m.GenitivePluralQuiz })),
)
const LocativeQuiz = lazy(() =>
  import('./LocativeQuiz').then((m) => ({ default: m.LocativeQuiz })),
)
const ShoppingQuiz = lazy(() =>
  import('./ShoppingQuiz').then((m) => ({ default: m.ShoppingQuiz })),
)
const FutureBycQuiz = lazy(() =>
  import('./FutureBycQuiz').then((m) => ({ default: m.FutureBycQuiz })),
)
const PrepositionQuiz = lazy(() =>
  import('./PrepositionQuiz').then((m) => ({ default: m.PrepositionQuiz })),
)
const YearQuiz = lazy(() =>
  import('./YearQuiz').then((m) => ({ default: m.YearQuiz })),
)
const ExamQuiz = lazy(() =>
  import('./ExamQuiz').then((m) => ({ default: m.ExamQuiz })),
)
const PastVerbQuiz = lazy(() =>
  import('./PastVerbQuiz').then((m) => ({ default: m.PastVerbQuiz })),
)
const MotionVerbQuiz = lazy(() =>
  import('./MotionVerbQuiz').then((m) => ({ default: m.MotionVerbQuiz })),
)
const PronounCaseQuiz = lazy(() =>
  import('./PronounCaseQuiz').then((m) => ({ default: m.PronounCaseQuiz })),
)
const DegreeQuiz = lazy(() =>
  import('./DegreeQuiz').then((m) => ({ default: m.DegreeQuiz })),
)
const DegreeUsageQuiz = lazy(() =>
  import('./DegreeUsageQuiz').then((m) => ({ default: m.DegreeUsageQuiz })),
)
const WordPickQuiz = lazy(() =>
  import('./WordPickQuiz').then((m) => ({ default: m.WordPickQuiz })),
)

// Topic types that have a dedicated quiz component (everything else is the
// flashcard rendered by this page).
const SPECIAL_QUIZZES: Partial<Record<Topic['type'], React.LazyExoticComponent<() => React.JSX.Element>>> = {
  gender: GenderQuiz,
  counting: CountingQuiz,
  register: RegisterQuiz,
  numbers: NumberQuiz,
  conjugation: ConjugationQuiz,
  instrumental: InstrumentalQuiz,
  accusative: AccusativeQuiz,
  genitive: GenitiveQuiz,
  genitiveplural: GenitivePluralQuiz,
  locative: LocativeQuiz,
  shopping: ShoppingQuiz,
  pastverb: PastVerbQuiz,
  futurebyc: FutureBycQuiz,
  preposition: PrepositionQuiz,
  year: YearQuiz,
  exam: ExamQuiz,
  motion: MotionVerbQuiz,
  pronouncase: PronounCaseQuiz,
  wordpick: WordPickQuiz,
  degree: DegreeQuiz,
  degreeusage: DegreeUsageQuiz,
}

export function TrainingPage() {
  const { t, i18n } = useTranslation()
  const { topicId } = useParams<{ topicId: string }>()
  const { data, loading, error } = useQuizData()

  const nativeLang = i18n.language.split('-')[0] as NativeLanguage
  const topic = data?.topics.find((tp) => tp.id === topicId)

  // The full word pool for this (vocabulary) topic — used for the "learned X / Y"
  // stat and for progress-weighted selection.
  const pool = useMemo(
    () =>
      topic?.type === 'vocabulary' && data
        ? filterVocabulary(data.vocabulary, topic.filter)
        : [],
    [topic, data],
  )
  const poolIds = useMemo(() => pool.map((w) => w.id), [pool])

  const isVocab = topic?.type === 'vocabulary'

  // 'count' = fixed 20-card session; 'infinite' = endless practice (stop via Back).
  const [mode, setMode] = useState<'count' | 'infinite'>('count')

  // Current Leitner boxes for the pool words (read fresh each time).
  const boxesFor = (ids: string[]): Record<string, number> => {
    const prog = getVocabProgress()
    const b: Record<string, number> = {}
    for (const id of ids) b[id] = prog[id]?.box ?? 0
    return b
  }

  // Rebuilding is driven by `version`; native-language / mode changes rebuild too.
  const [version, setVersion] = useState(0)
  const base = useMemo(
    () => {
      if (!topic || !data) return []
      if (topic.type === 'vocabulary') {
        return buildVocabSession(
          pool,
          nativeLang,
          boxesFor(poolIds),
          mode === 'infinite' ? 1 : 20,
        )
      }
      return buildExercises(topic, data.vocabulary, nativeLang)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [topic, data, nativeLang, version, mode, pool],
  )

  // In Infinite mode, extra cards are appended as the user goes.
  const [extra, setExtra] = useState<Exercise[]>([])
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [correct, setCorrect] = useState(0)
  // Bumped on each recorded answer so the "learned X / Y" stat updates live.
  const [progressTick, setProgressTick] = useState(0)

  // Reset the session whenever the base set changes (lang switch / restart / mode).
  useEffect(() => {
    setExtra([])
    setIndex(0)
    setRevealed(false)
    setCorrect(0)
  }, [base])

  const queue = useMemo(() => [...base, ...extra], [base, extra])
  const infinite = isVocab && mode === 'infinite'
  const total = queue.length
  const current = queue[index]
  const finished = !infinite && total > 0 && index >= total

  const learned = useMemo(
    () => learnedCount(poolIds),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [poolIds, progressTick],
  )

  const answer = (knew: boolean) => {
    const cur = queue[index]
    if (cur && isVocab) {
      recordVocabAnswer(cur.id, knew)
      setProgressTick((n) => n + 1)
    }
    if (knew) setCorrect((c) => c + 1)
    setRevealed(false)
    if (infinite) {
      const nextCard = pickVocab(pool, nativeLang, boxesFor(poolIds), cur?.id)
      if (nextCard) setExtra((e) => [...e, nextCard])
    }
    setIndex((i) => i + 1)
  }

  const restart = () => setVersion((v) => v + 1)

  const backTo = topic ? `/level/${topic.level}` : '/'

  // Topics with a dedicated quiz delegate to the matching lazy component.
  // (Placed after all hooks so hook order stays stable across renders.)
  const SpecialQuiz = topic ? SPECIAL_QUIZZES[topic.type] : undefined
  if (SpecialQuiz) {
    return (
      <Suspense
        fallback={
          <Center py="xl">
            <Loader color="red" />
          </Center>
        }
      >
        <SpecialQuiz />
      </Suspense>
    )
  }

  return (
    <Container size="sm" pt={0} pb="xl">
      <Group mb={0}>
        <Button component={Link} to={backTo} variant="subtle" color="red">
          ← {t('training.back')}
        </Button>
      </Group>

      <DataState loading={loading} error={error}>
        {total === 0 ? (
          <Center py="xl">
            <Text c="dimmed">{t('training.empty')}</Text>
          </Center>
        ) : finished ? (
          <Card shadow="sm" padding="xl" radius="md" withBorder>
            <Stack align="center" gap="md">
              <Title order={2}>{t('results.title')}</Title>
              <Text size="lg">{t('results.score', { correct, total })}</Text>
              <Group>
                <Button color="red" onClick={restart}>
                  {t('results.retry')}
                </Button>
                <Button component={Link} to={backTo} variant="default">
                  {t('results.home')}
                </Button>
              </Group>
            </Stack>
          </Card>
        ) : !current ? (
          <Center py="xl">
            <Loader color="red" />
          </Center>
        ) : (
          <Stack gap="md">
            {isVocab && (
              <SegmentedControl
                value={mode}
                onChange={(v) => setMode(v as 'count' | 'infinite')}
                data={[
                  { value: 'count', label: t('training.modeCount') },
                  { value: 'infinite', label: t('training.modeInfinite') },
                ]}
                size="xs"
                fullWidth
              />
            )}
            <Box>
              <Group justify="space-between" mb={4}>
                <Text size="sm" c="dimmed">
                  {infinite
                    ? t('training.answered', { count: index })
                    : t('training.progress', { current: index + 1, total })}
                </Text>
                <Text size="sm" c="dimmed">
                  {t('training.learned', { learned, total: poolIds.length })}
                </Text>
              </Group>
              {!infinite && <Progress value={(index / total) * 100} color="red" />}
            </Box>

            <Card shadow="sm" padding="xl" radius="md" withBorder mih={220}>
              <Stack align="center" justify="center" gap="lg" h="100%">
                <Title order={1} ta="center" fz={36}>
                  {current.prompt}
                </Title>
                {revealed && (
                  <Text c="red" ta="center" fw={600} fz={22}>
                    {current.answer}
                  </Text>
                )}
              </Stack>
            </Card>

            {revealed ? (
              <Group grow>
                <Button color="gray" variant="light" fz={18} onClick={() => answer(false)}>
                  {t('training.didntKnow')}
                </Button>
                <Button color="red" fz={18} onClick={() => answer(true)}>
                  {t('training.knew')}
                </Button>
              </Group>
            ) : (
              <Button color="red" size="md" fz={18} onClick={() => setRevealed(true)}>
                {t('training.showAnswer')}
              </Button>
            )}
          </Stack>
        )}
      </DataState>
    </Container>
  )
}
