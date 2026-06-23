import {
  Box,
  Button,
  Card,
  Center,
  Container,
  Group,
  Progress,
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
import { buildCountingQuiz, polishCountForm, type CountForm } from '../lib/quizEngine'

export function CountingQuiz() {
  const { t, i18n } = useTranslation()
  const { topicId } = useParams<{ topicId: string }>()
  const { data, loading, error } = useQuizData()
  const nativeLang = i18n.language.split('-')[0] as NativeLanguage

  const topic = data?.topics.find((tp) => tp.id === topicId)
  const countable = data?.countables.find((c) => c.id === topic?.countableId)

  const [version, setVersion] = useState(0)
  const numbers = useMemo(() => buildCountingQuiz(40), [version])

  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<CountForm | null>(null)
  const [correct, setCorrect] = useState(0)

  useEffect(() => {
    setIndex(0)
    setPicked(null)
    setCorrect(0)
  }, [numbers])

  const total = numbers.length
  const finished = total > 0 && index >= total
  const n = numbers[index]
  const answerForm = n != null ? polishCountForm(n) : 'one'

  const choose = (form: CountForm) => {
    if (picked) return
    setPicked(form)
    if (form === answerForm) setCorrect((c) => c + 1)
  }

  const next = () => {
    setPicked(null)
    setIndex((i) => i + 1)
  }

  const restart = () => setVersion((v) => v + 1)
  const backTo = topic ? `/level/${topic.level}` : '/'

  const forms: CountForm[] = ['one', 'few', 'many']
  const meaning = countable?.translations[nativeLang] ?? countable?.translations.en ?? ''

  return (
    <Container size="sm" pt={0} pb="xl">
      <Group mb={0}>
        <Button component={Link} to={backTo} variant="subtle" color="red">
          ← {t('training.back')}
        </Button>
      </Group>

      <DataState loading={loading} error={error}>
        {!countable || total === 0 ? (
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
                <Button component={Link} to="/" variant="default">
                  {t('results.home')}
                </Button>
              </Group>
            </Stack>
          </Card>
        ) : (
          <Stack gap="md">
            <Box>
              <Text size="sm" c="dimmed" ta="center" mb={4}>
                {t('training.progress', { current: index + 1, total })}
              </Text>
              <Progress value={(index / total) * 100} color="red" />
            </Box>

            <Card shadow="sm" padding="xl" radius="md" withBorder mih={160}>
              <Stack align="center" justify="center" gap={4} h="100%">
                <Text size="sm" c="dimmed">
                  {t('counting.prompt', { meaning })}
                </Text>
                <Title order={1} ta="center" fz={36}>
                  {n} __
                </Title>
              </Stack>
            </Card>

            <Group grow align="stretch">
              {forms.map((form) => {
                let color: string | undefined
                let variant: 'light' | 'filled' | 'outline' = 'light'
                if (picked) {
                  if (form === answerForm) {
                    color = 'green'
                    variant = 'filled'
                  } else if (form === picked) {
                    color = 'red'
                    variant = 'filled'
                  } else {
                    variant = 'outline'
                  }
                }
                return (
                  <Button
                    key={form}
                    onClick={() => choose(form)}
                    color={color ?? 'red'}
                    variant={picked ? variant : 'light'}
                    size="lg"
                    fz={20}
                    disabled={!!picked && form !== answerForm && form !== picked}
                  >
                    {countable[form]}
                  </Button>
                )
              })}
            </Group>

            {picked && (
              <Stack gap="xs" align="center">
                <Text c={picked === answerForm ? 'green' : 'red'} fw={600}>
                  {picked === answerForm ? t('gender.correct') : t('gender.wrong')}
                </Text>
                <Text size="md" ta="center">
                  <Text span fw={700}>
                    {n} {countable[answerForm]}
                  </Text>{' '}
                  — {meaning}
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
