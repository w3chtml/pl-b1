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
import { FormTable } from '../components/FormTable'
import type { NativeLanguage } from '../i18n'
import { useQuizData } from '../hooks/useQuizData'
import { filterVocabulary, buildGenderQuiz, translate } from '../lib/quizEngine'
import type { Gender } from '../types'

// The three demonstratives the learner chooses between.
const OPTIONS: { gender: Gender; word: string; roleKey: string }[] = [
  { gender: 'm', word: 'ten', roleKey: 'gender.he' },
  { gender: 'f', word: 'ta', roleKey: 'gender.she' },
  { gender: 'n', word: 'to', roleKey: 'gender.it' },
]

export function GenderQuiz() {
  const { t, i18n } = useTranslation()
  const { topicId } = useParams<{ topicId: string }>()
  const { data, loading, error } = useQuizData()
  const nativeLang = i18n.language.split('-')[0] as NativeLanguage

  const topic = data?.topics.find((tp) => tp.id === topicId)

  const sessionPool = useMemo(
    () => (topic && data ? filterVocabulary(data.vocabulary, topic.filter).filter((w) => w.gender) : []),
    [topic, data],
  )
  const s = useAdaptiveSession({
    pool: sessionPool,
    keyOf: (w) => `g:${w.id}`,
    buildCount: () => (topic && data ? buildGenderQuiz(data.vocabulary, topic.filter) : []),
    make: (w) => w,
    itemOf: (w) => w,
    deps: [topic, data],
  })
  const items = s.items
  const index = s.index
  const correct = s.correct

  const [picked, setPicked] = useState<Gender | null>(null)

  useEffect(() => {
    setPicked(null)
  }, [s.session])

  const total = items.length
  const finished = s.finished
  const current = items[index]

  const choose = (gender: Gender) => {
    if (picked) return // already answered this card
    setPicked(gender)
    s.record(gender === current.gender)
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
              <Stack align="center" justify="center" gap={4} h="100%">
                <Text size="sm" c="dimmed">
                  {t('gender.prompt')}
                </Text>
                <Title order={1} ta="center" fz={36}>
                  {current.term}
                </Title>
              </Stack>
            </Card>

            <Group grow align="stretch">
              {OPTIONS.map((opt) => {
                // Colour feedback once an answer is picked.
                let color: string | undefined
                let variant: 'light' | 'filled' | 'outline' = 'light'
                if (picked) {
                  if (opt.gender === current.gender) {
                    color = 'green'
                    variant = 'filled'
                  } else if (opt.gender === picked) {
                    color = 'red'
                    variant = 'filled'
                  } else {
                    variant = 'outline'
                  }
                }
                return (
                  <Button
                    key={opt.gender}
                    onClick={() => choose(opt.gender)}
                    color={color ?? 'red'}
                    variant={picked ? variant : 'light'}
                    size="lg"
                    h="auto"
                    py="sm"
                    disabled={!!picked && opt.gender !== current.gender && opt.gender !== picked}
                  >
                    <Stack gap={0} align="center">
                      <Text fw={700} fz={20}>
                        {opt.word}
                      </Text>
                      <Text size="sm" c="dimmed">
                        {t(opt.roleKey)}
                      </Text>
                    </Stack>
                  </Button>
                )
              })}
            </Group>

            {picked && (
              <Stack gap="xs" align="center">
                <Text c={picked === current.gender ? 'green' : 'red'} fw={600}>
                  {picked === current.gender ? t('gender.correct') : t('gender.wrong')}
                </Text>
                <Text size="md" ta="center">
                  <Text span fw={700}>
                    {current.term}
                  </Text>{' '}
                  — {translate(current, nativeLang)}
                </Text>
                <Button color="red" onClick={next} mt="xs">
                  {t('gender.next')}
                </Button>
                {topic?.formTable && <FormTable table={topic.formTable} highlight={({ m: 'ten', f: 'ta', n: 'to' } as Record<string, string>)[current.gender ?? '']} />}
              </Stack>
            )}
          </Stack>
        )}
      </DataState>
    </Container>
  )
}
