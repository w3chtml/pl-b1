import {
  Box,
  Button,
  Card,
  Center,
  Container,
  Group,
  Progress,
  SegmentedControl,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { DataState } from '../components/DataState'
import type { NativeLanguage } from '../i18n'
import { useQuizData } from '../hooks/useQuizData'
import { shuffle } from '../lib/quizEngine'
import { getVocabProgress, recordVocabAnswer } from '../lib/progress'
import type { ExamItem } from '../types'

// A question is "mastered" (and stops appearing) after this many correct
// answers in a row — like a vocabulary card climbing its Leitner box. A wrong
// answer resets it to 0, so mastery means 3+ consecutive correct.
const MASTERED_BOX = 3

// Stable progress key per question (namespaced so it can't clash with vocab ids).
const examId = (item: ExamItem) => `exam:${item.prompt}`

const boxOf = (item: ExamItem, prog: ReturnType<typeof getVocabProgress>) =>
  prog[examId(item)]?.box ?? 0

/** Pick the next question in infinite mode: a random not-yet-mastered question
 *  weighted toward the least-known (lowest box), avoiding an immediate repeat. */
function pickNext(
  bank: ExamItem[],
  excludeId: string | undefined,
): ExamItem | undefined {
  const prog = getVocabProgress()
  const pending = bank.filter(
    (it) => boxOf(it, prog) < MASTERED_BOX && examId(it) !== excludeId,
  )
  if (pending.length === 0) return undefined
  const weights = pending.map((it) => MASTERED_BOX - boxOf(it, prog))
  const totalW = weights.reduce((a, b) => a + b, 0)
  let r = Math.random() * totalW
  for (let i = 0; i < pending.length; i++) {
    r -= weights[i]
    if (r <= 0) return pending[i]
  }
  return pending[pending.length - 1]
}

export function ExamQuiz() {
  const { t, i18n } = useTranslation()
  const { topicId } = useParams<{ topicId: string }>()
  const { data, loading, error } = useQuizData()
  const nativeLang = i18n.language.split('-')[0] as NativeLanguage

  const topic = data?.topics.find((tp) => tp.id === topicId)
  const bank = useMemo(() => data?.examA1 ?? [], [data])

  // 'count' = one pass through all not-yet-mastered questions; 'infinite' =
  // endless practice (stop via Back), questions appended as you go.
  const [mode, setMode] = useState<'count' | 'infinite'>('count')
  const [version, setVersion] = useState(0)
  // Bumped after each answer so the live "mastered" count stays current.
  const [progressTick, setProgressTick] = useState(0)

  // Base session = every question not yet mastered, shuffled.
  const base = useMemo(() => {
    const prog = getVocabProgress()
    return shuffle(bank.filter((it) => boxOf(it, prog) < MASTERED_BOX))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bank, version, mode])

  const masteredCount = useMemo(() => {
    const prog = getVocabProgress()
    return bank.filter((it) => boxOf(it, prog) >= MASTERED_BOX).length
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bank, version, progressTick])

  // In infinite mode, extra questions are appended as the user goes.
  const [extra, setExtra] = useState<ExamItem[]>([])
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [correct, setCorrect] = useState(0)

  useEffect(() => {
    setExtra([])
    setIndex(0)
    setPicked(null)
    setCorrect(0)
  }, [base])

  const queue = useMemo(() => [...base, ...extra], [base, extra])
  const infinite = mode === 'infinite'
  const total = queue.length
  const finished = !infinite && total > 0 && index >= total
  const allMastered = bank.length > 0 && masteredCount >= bank.length
  const current = queue[index]
  const correctAnswer = current?.answer ?? ''

  const options = useMemo(() => {
    if (!current) return []
    return shuffle([...new Set([current.answer, ...current.distractors])])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, index])

  const choose = (option: string) => {
    if (picked || !current) return
    setPicked(option)
    const isCorrect = option === correctAnswer
    if (isCorrect) setCorrect((c) => c + 1)
    recordVocabAnswer(examId(current), isCorrect)
    setProgressTick((n) => n + 1)
  }

  const next = () => {
    setPicked(null)
    if (infinite) {
      const nextCard = pickNext(bank, current ? examId(current) : undefined)
      if (nextCard) setExtra((e) => [...e, nextCard])
    }
    setIndex((i) => i + 1)
  }

  // Restart / continue → rebuild the pool, dropping questions now mastered.
  const restart = () => setVersion((v) => v + 1)
  const backTo = topic ? `/level/${topic.level}` : '/'
  const meaning = current
    ? current.translations[nativeLang] ?? current.translations.en ?? ''
    : ''

  return (
    <Container size="sm" pt={0} pb="xl">
      <Group mb={0}>
        <Button component={Link} to={backTo} variant="subtle" color="red">
          ← {t('training.back')}
        </Button>
      </Group>

      <DataState loading={loading} error={error}>
        {allMastered ? (
          <Card shadow="sm" padding="xl" radius="md" withBorder>
            <Stack align="center" gap="md">
              <Title order={2}>{t('exam.mastered')}</Title>
              <Text c="dimmed" ta="center">
                {t('exam.masteredAll', { total: bank.length })}
              </Text>
              <Button component={Link} to={backTo} variant="default">
                {t('results.home')}
              </Button>
            </Stack>
          </Card>
        ) : total === 0 ? (
          <Center py="xl">
            <Text c="dimmed">{t('training.empty')}</Text>
          </Center>
        ) : finished ? (
          <Card shadow="sm" padding="xl" radius="md" withBorder>
            <Stack align="center" gap="md">
              <Title order={2}>{t('results.title')}</Title>
              <Text size="lg">{t('results.score', { correct, total })}</Text>
              <Text c="dimmed">
                {t('exam.masteredProgress', { learned: masteredCount, total: bank.length })}
              </Text>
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
            <Text c="dimmed">{t('exam.masteredAll', { total: bank.length })}</Text>
          </Center>
        ) : (
          <Stack gap="md">
            <SegmentedControl
              value={mode}
              onChange={(v) => setMode(v as 'count' | 'infinite')}
              data={[
                { value: 'count', label: t('exam.modeCount') },
                { value: 'infinite', label: t('training.modeInfinite') },
              ]}
              size="xs"
              fullWidth
            />
            <Box>
              <Group justify="space-between" mb={4}>
                <Text size="sm" c="dimmed">
                  {infinite
                    ? t('training.answered', { count: index })
                    : t('training.progress', { current: index + 1, total })}
                </Text>
                <Group gap="xs">
                  {infinite && index > 0 && (
                    <Text size="sm" c="dimmed">
                      {t('exam.accuracy', {
                        correct,
                        incorrect: index - correct,
                        pct: Math.round((correct / index) * 100),
                      })}
                    </Text>
                  )}
                  <Text size="sm" c="dimmed">
                    {t('exam.masteredProgress', { learned: masteredCount, total: bank.length })}
                  </Text>
                </Group>
              </Group>
              {!infinite && <Progress value={(index / total) * 100} color="red" />}
            </Box>

            <Card shadow="sm" padding="xl" radius="md" withBorder mih={140}>
              <Stack align="center" justify="center" gap={6} h="100%">
                <Text size="sm" c="dimmed">
                  {t('exam.prompt')}
                </Text>
                <Title order={3} ta="center" fz={24}>
                  {current.prompt}
                </Title>
              </Stack>
            </Card>

            <Stack gap="sm">
              {options.map((opt) => {
                let color: string | undefined
                let variant: 'light' | 'filled' | 'outline' = 'light'
                if (picked) {
                  if (opt === correctAnswer) {
                    color = 'green'
                    variant = 'filled'
                  } else if (opt === picked) {
                    color = 'red'
                    variant = 'filled'
                  } else {
                    variant = 'outline'
                  }
                }
                return (
                  <Button
                    key={opt}
                    onClick={() => choose(opt)}
                    color={color ?? 'red'}
                    variant={picked ? variant : 'light'}
                    size="md"
                    fz={18}
                    fullWidth
                    styles={{ label: { whiteSpace: 'normal' } }}
                    disabled={!!picked && opt !== correctAnswer && opt !== picked}
                  >
                    {opt}
                  </Button>
                )
              })}
            </Stack>

            {picked && (
              <Stack gap="xs" align="center" mt="xs">
                <Text c={picked === correctAnswer ? 'green' : 'red'} fw={600}>
                  {picked === correctAnswer ? t('gender.correct') : t('gender.wrong')}
                </Text>
                <Text size="md" ta="center">
                  <Text span fw={700}>
                    {current.prompt.includes('___')
                      ? current.prompt.replace('___', correctAnswer)
                      : correctAnswer}
                  </Text>{' '}
                  — {meaning}
                </Text>
                {picked !== correctAnswer && (
                  <Text size="sm" c="dimmed" ta="center">
                    📖 {t('exam.learnIn', { lesson: current.lesson })}
                  </Text>
                )}
                <Button color="red" onClick={next} mt="xs">
                  {t('gender.next')}
                </Button>
              </Stack>
            )}
          </Stack>
        )}
      </DataState>
    </Container>
  )
}
