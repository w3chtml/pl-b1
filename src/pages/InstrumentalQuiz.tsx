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
import { shuffle } from '../lib/quizEngine'

export function InstrumentalQuiz() {
  const { t, i18n } = useTranslation()
  const { topicId } = useParams<{ topicId: string }>()
  const { data, loading, error } = useQuizData()
  const nativeLang = i18n.language.split('-')[0] as NativeLanguage

  const topic = data?.topics.find((tp) => tp.id === topicId)

  const sessionPool = useMemo(() => data?.instrumentals ?? [], [data])
  const s = useAdaptiveSession({
    pool: sessionPool,
    keyOf: (q) => `ins:${q.subject}|${q.adjNom} ${q.nounNom}`,
    buildCount: () => shuffle(sessionPool).slice(0, 30),
    make: (q) => q,
    itemOf: (q) => q,
    deps: [data],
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
  const correctAnswer = current ? `${current.adjInstr} ${current.nounInstr}` : ''

  // Four options, same words, differing only in endings: both inflected
  // (correct), neither, adjective-only, noun-only.
  const options = useMemo(() => {
    if (!current) return []
    const variants = [
      `${current.adjInstr} ${current.nounInstr}`,
      `${current.adjNom} ${current.nounNom}`,
      `${current.adjInstr} ${current.nounNom}`,
      `${current.adjNom} ${current.nounInstr}`,
    ]
    return shuffle([...new Set(variants)])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, index])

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
            <SessionHeader s={s} />

            <Card shadow="sm" padding="xl" radius="md" withBorder mih={160}>
              <Stack align="center" justify="center" gap={6} h="100%">
                <Text size="sm" c="dimmed">
                  {t('instrumental.prompt')}
                </Text>
                <Title order={2} ta="center" fz={28}>
                  {current.subject} jest ___
                </Title>
                <Text size="sm" c="dimmed">
                  ({current.adjNom} {current.nounNom})
                </Text>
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
                <Text size="md" ta="center">
                  <Text span fw={700}>
                    {current.subject} jest {correctAnswer}
                  </Text>{' '}
                  — {meaning}
                </Text>
                <Button color="red" onClick={next} mt="xs">
                  {t('gender.next')}
                </Button>
                {topic?.formTable && <FormTable table={topic.formTable} />}
              </Stack>
            )}
          </Stack>
        )}
      </DataState>
    </Container>
  )
}
