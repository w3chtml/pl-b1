import {
  Button,
  Card,
  Center,
  Container,
  Group,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { DataState } from '../components/DataState'
import { SessionHeader } from '../components/SessionHeader'
import { useAdaptiveSession } from '../hooks/useAdaptiveSession'
import type { NativeLanguage } from '../i18n'
import { useQuizData } from '../hooks/useQuizData'
import { filterVocabulary, shuffle, translate } from '../lib/quizEngine'
import type { VocabularyItem } from '../types'

const SESSION = 30

type Direction = 'toPolish' | 'fromPolish'

interface Question {
  item: VocabularyItem
  direction: Direction
}

/** Generic vocabulary multiple-choice quiz for any word list (topic filter).
 *  Each question randomly goes native → Polish or
 *  Polish → native; the 3 distractors come from the same word list. */
export function WordPickQuiz() {
  const { t, i18n } = useTranslation()
  const { topicId } = useParams<{ topicId: string }>()
  const { data, loading, error } = useQuizData()
  const nativeLang = i18n.language.split('-')[0] as NativeLanguage

  const topic = data?.topics.find((tp) => tp.id === topicId)
  const pool = useMemo(
    () => (topic && data ? filterVocabulary(data.vocabulary, topic.filter) : []),
    [topic, data],
  )

  const makeQ = (item: VocabularyItem): Question => ({
    item,
    direction: Math.random() < 0.5 ? 'toPolish' : 'fromPolish',
  })
  const s = useAdaptiveSession({
    pool,
    keyOf: (it) => `wp:${it.id}`,
    buildCount: () => shuffle(pool).slice(0, SESSION).map(makeQ),
    make: makeQ,
    itemOf: (q) => q.item,
    deps: [],
  })
  const questions = s.items
  const index = s.index
  const correct = s.correct

  const [picked, setPicked] = useState<string | null>(null)

  useEffect(() => {
    setPicked(null)
  }, [s.session])

  const total = questions.length
  const finished = s.finished
  const current = questions[index]

  const label = (it: VocabularyItem, dir: Direction) =>
    dir === 'toPolish' ? it.term : translate(it, nativeLang)

  const correctAnswer = current ? label(current.item, current.direction) : ''
  const prompt = current
    ? current.direction === 'toPolish'
      ? translate(current.item, nativeLang)
      : current.item.term
    : ''

  const options = useMemo(() => {
    if (!current) return []
    const distractors = shuffle(
      Array.from(
        new Set(
          pool
            .filter((it) => it.id !== current.item.id)
            .map((it) => label(it, current.direction)),
        ),
      ).filter((o) => o !== correctAnswer),
    ).slice(0, 3)
    return shuffle([correctAnswer, ...distractors])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions, index, nativeLang])

  const choose = (option: string) => {
    if (picked) return
    setPicked(option)
    s.record(option === correctAnswer)
  }

  const next = () => {
    setPicked(null)
    s.advance()
  }

  const restart = s.restart
  const backTo = topic ? `/level/${topic.level}` : '/'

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
            <SessionHeader s={s} />

            <Card shadow="sm" padding="xl" radius="md" withBorder mih={160}>
              <Stack align="center" justify="center" gap={6} h="100%">
                <Text size="sm" c="dimmed">
                  {t(`wordPick.${current.direction}`)}
                </Text>
                <Title order={2} ta="center" fz={28}>
                  {prompt}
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
                <Text size="lg">
                  <b>{current.item.term}</b> — {translate(current.item, nativeLang)}
                </Text>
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
