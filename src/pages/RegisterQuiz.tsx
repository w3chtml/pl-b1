import {
  Badge,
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
import { filterVocabulary, buildRegisterQuiz, shuffle, translate } from '../lib/quizEngine'

export function RegisterQuiz() {
  const { t, i18n } = useTranslation()
  const { topicId } = useParams<{ topicId: string }>()
  const { data, loading, error } = useQuizData()
  const nativeLang = i18n.language.split('-')[0] as NativeLanguage

  const topic = data?.topics.find((tp) => tp.id === topicId)

  const sessionPool = useMemo(
    () => (topic && data ? filterVocabulary(data.vocabulary, topic.filter).filter((w) => w.register) : []),
    [topic, data],
  )
  const s = useAdaptiveSession({
    pool: sessionPool,
    keyOf: (w) => `reg:${w.id}`,
    buildCount: () => (topic && data ? buildRegisterQuiz(data.vocabulary, topic.filter) : []),
    make: (w) => w,
    itemOf: (w) => w,
    deps: [topic, data],
    size: 40,
  })
  const items = s.items
  const index = s.index
  const correct = s.correct

  const [picked, setPicked] = useState<string | null>(null)

  useEffect(() => {
    setPicked(null)
  }, [s.session])

  const total = items.length
  const finished = s.finished
  const current = items[index]
  const correctAnswer = current ? translate(current, nativeLang) : ''

  // Multiple-choice translation options: the correct one + 3 distractors drawn
  // from the other phrases in this topic.
  const options = useMemo(() => {
    if (!current) return []
    const distractors = shuffle(
      Array.from(
        new Set(
          sessionPool
            .filter((it) => it.id !== current.id)
            .map((it) => translate(it, nativeLang)),
        ),
      ).filter((tr) => tr !== correctAnswer),
    ).slice(0, 3)
    return shuffle([correctAnswer, ...distractors])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionPool, index, nativeLang])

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

            <Card shadow="sm" padding="xl" radius="md" withBorder mih={140}>
              <Stack align="center" justify="center" gap={6} h="100%">
                <Text size="sm" c="dimmed">
                  {t('register.prompt')}
                </Text>
                <Title order={2} ta="center" fz={28}>
                  {current.term}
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
                <Badge
                  size="lg"
                  color={current.register === 'formal' ? 'blue' : 'grape'}
                  variant="light"
                >
                  {current.register === 'formal'
                    ? t('register.wasFormal')
                    : t('register.wasInformal')}
                </Badge>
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
