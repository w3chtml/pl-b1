import {
  Badge,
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
import { FormTable } from '../components/FormTable'
import type { NativeLanguage } from '../i18n'
import { useQuizData } from '../hooks/useQuizData'
import { shuffle } from '../lib/quizEngine'
import { getVocabProgress, recordVocabAnswer } from '../lib/progress'
import type { PastVerbItem } from '../types'

// Infinite mode: progress-weighted practice. Each sentence has a Leitner box
// (shared progress store): correct → box up (shown less), wrong → box 0
// (shown most) and it also comes back RETRY_GAP questions later.
const BOX_WEIGHT = [12, 6, 3, 2, 1, 1]
const MASTERED_BOX = 3
const RETRY_GAP = 3

const itemId = (it: PastVerbItem) => `pv:${it.verb}|${it.sentence}`

function boxOf(it: PastVerbItem, prog = getVocabProgress()): number {
  return prog[itemId(it)]?.box ?? 0
}

/** Weighted random pick (low box = likelier), avoiding an immediate repeat. */
function pickWeighted(pool: PastVerbItem[], exclude?: PastVerbItem): PastVerbItem | undefined {
  const prog = getVocabProgress()
  const cands = pool.length > 1 && exclude ? pool.filter((p) => p !== exclude) : pool
  if (cands.length === 0) return undefined
  const w = cands.map((it) => BOX_WEIGHT[Math.min(boxOf(it, prog), BOX_WEIGHT.length - 1)])
  let r = Math.random() * w.reduce((a, b) => a + b, 0)
  for (let i = 0; i < cands.length; i++) {
    r -= w[i]
    if (r <= 0) return cands[i]
  }
  return cands[cands.length - 1]
}

export function PastVerbQuiz() {
  const { t, i18n } = useTranslation()
  const { topicId } = useParams<{ topicId: string }>()
  const { data, loading, error } = useQuizData()
  const nativeLang = i18n.language.split('-')[0] as NativeLanguage

  const topic = data?.topics.find((tp) => tp.id === topicId)

  // All sentences for this topic's verb, plus that verb's full set of forms
  // (used as the distractor pool).
  const verbItems = useMemo(
    () => data?.pastVerbs.filter((p) => p.verb === topic?.pastVerb) ?? [],
    [data, topic],
  )
  const forms = useMemo(
    () => Array.from(new Set(verbItems.map((p) => p.answer))),
    [verbItems],
  )

  // 'count' = 30 random questions; 'infinite' = endless weighted practice.
  const [mode, setMode] = useState<'count' | 'infinite'>('count')
  const infinite = mode === 'infinite'
  const [version, setVersion] = useState(0)
  const base = useMemo(
    () => {
      if (!infinite) return shuffle(verbItems).slice(0, 30)
      const first = pickWeighted(verbItems)
      return first ? [first] : []
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [verbItems, version, mode],
  )

  // Infinite mode appends questions as you go; wrong ones are re-queued.
  const [extra, setExtra] = useState<PastVerbItem[]>([])
  const [retries, setRetries] = useState<{ item: PastVerbItem; due: number }[]>([])
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [correct, setCorrect] = useState(0)
  const [progressTick, setProgressTick] = useState(0)

  useEffect(() => {
    setExtra([])
    setRetries([])
    setIndex(0)
    setPicked(null)
    setCorrect(0)
  }, [base])

  const items = useMemo(() => [...base, ...extra], [base, extra])
  const total = items.length
  const finished = !infinite && total > 0 && index >= total
  const current = items[index]

  const mastered = useMemo(() => {
    const prog = getVocabProgress()
    return verbItems.filter((it) => boxOf(it, prog) >= MASTERED_BOX).length
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verbItems, progressTick])
  const answer = current?.answer ?? ''

  const options = useMemo(() => {
    if (!current) return []
    const distractors = shuffle(forms.filter((f) => f !== answer)).slice(0, 3)
    return shuffle([answer, ...distractors])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, index, forms])

  const choose = (option: string) => {
    if (picked || !current) return
    setPicked(option)
    const ok = option === answer
    if (ok) setCorrect((c) => c + 1)
    recordVocabAnswer(itemId(current), ok)
    setProgressTick((n) => n + 1)
    if (!ok && infinite) setRetries((r) => [...r, { item: current, due: index + RETRY_GAP }])
  }

  const next = () => {
    setPicked(null)
    if (infinite) {
      const nextIndex = index + 1
      const due = retries.find((r) => r.due <= nextIndex && r.item !== current)
      const nextItem = due ? due.item : pickWeighted(verbItems, current)
      if (due) setRetries((r) => r.filter((x) => x !== due))
      if (nextItem) setExtra((e) => [...e, nextItem])
    }
    setIndex((i) => i + 1)
  }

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
        ) : (
          <Stack gap="md">
            <SegmentedControl
              value={mode}
              onChange={(v) => setMode(v as 'count' | 'infinite')}
              data={[
                { value: 'count', label: t('pastVerb.modeCount') },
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
                    {t('exam.masteredProgress', { learned: mastered, total: verbItems.length })}
                  </Text>
                </Group>
              </Group>
              {!infinite && <Progress value={(index / total) * 100} color="red" />}
            </Box>

            <Card shadow="sm" padding="xl" radius="md" withBorder mih={160}>
              <Stack align="center" justify="center" gap={8} h="100%">
                <Text size="sm" c="dimmed">
                  {t(topic?.promptKey ?? 'pastVerb.prompt', { verb: current.verb })}
                </Text>
                <Badge size="lg" color="red" variant="light">
                  {current.subjectLabel}
                </Badge>
                <Title order={3} ta="center" fz={24}>
                  {current.sentence}
                </Title>
              </Stack>
            </Card>

            <Stack gap="sm">
              {options.map((opt) => {
                let color: string | undefined
                let variant: 'light' | 'filled' | 'outline' = 'light'
                if (picked) {
                  if (opt === answer) {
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
                    disabled={!!picked && opt !== answer && opt !== picked}
                  >
                    {opt}
                  </Button>
                )
              })}
            </Stack>

            {picked && (
              <Stack gap="xs" align="center" mt="xs">
                <Text c={picked === answer ? 'green' : 'red'} fw={600}>
                  {picked === answer ? t('gender.correct') : t('gender.wrong')}
                </Text>
                <Text size="md" ta="center">
                  <Text span fw={700}>
                    {current.sentence.replace('___', answer)}
                  </Text>{' '}
                  — {meaning}
                </Text>
                <Button color="red" onClick={next} mt="xs">
                  {t('gender.next')}
                </Button>
                {topic?.formTable && <FormTable table={topic.formTable} highlight={answer} />}
              </Stack>
            )}
          </Stack>
        )}
      </DataState>
    </Container>
  )
}
