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
import { useQuizData } from '../hooks/useQuizData'
import { shuffle } from '../lib/quizEngine'
import type { YearItem } from '../types'

// The three ways a year is drilled. Each maps to a case form + how the option
// is wrapped in a natural phrase.
type Mode = 'spell' | 'wktorym' | 'kiedy'
const MODES: Mode[] = ['spell', 'wktorym', 'kiedy']

function formFor(item: YearItem, mode: Mode): string {
  if (mode === 'wktorym') return item.loc
  if (mode === 'kiedy') return item.gen
  return item.nom
}

function wrap(form: string, mode: Mode): string {
  if (mode === 'wktorym') return `w ${form} roku`
  if (mode === 'kiedy') return `${form} roku`
  return form
}

interface Question extends YearItem {
  mode: Mode
}

export function YearQuiz() {
  const { t } = useTranslation()
  const { topicId } = useParams<{ topicId: string }>()
  const { data, loading, error } = useQuizData()

  const topic = data?.topics.find((tp) => tp.id === topicId)

  // Every year becomes three questions (spell / w którym roku / kiedy).
  const allQuestions = useMemo<Question[]>(() => {
    if (!data) return []
    return data.years.flatMap((y) => MODES.map((mode) => ({ ...y, mode })))
  }, [data])

  const [version, setVersion] = useState(0)
  const items = useMemo(
    () => shuffle(allQuestions).slice(0, 30),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allQuestions, version],
  )

  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [correct, setCorrect] = useState(0)

  useEffect(() => {
    setIndex(0)
    setPicked(null)
    setCorrect(0)
  }, [items])

  const total = items.length
  const finished = total > 0 && index >= total
  const current = items[index]
  const correctAnswer = current
    ? wrap(formFor(current, current.mode), current.mode)
    : ''

  // The same year in all three cases, wrapped for the current mode — so the
  // choice is purely about the endings.
  const options = useMemo(() => {
    if (!current) return []
    const variants = [
      wrap(current.nom, current.mode),
      wrap(current.loc, current.mode),
      wrap(current.gen, current.mode),
    ]
    return shuffle([...new Set(variants)])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, index])

  const choose = (option: string) => {
    if (picked) return
    setPicked(option)
    if (option === correctAnswer) setCorrect((c) => c + 1)
  }

  const next = () => {
    setPicked(null)
    setIndex((i) => i + 1)
  }

  const restart = () => setVersion((v) => v + 1)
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
              <Stack align="center" justify="center" gap={6} h="100%">
                <Text size="sm" c="dimmed" ta="center">
                  {t(`years.${current.mode}`)}
                </Text>
                <Title order={1} ta="center" fz={44}>
                  {current.year}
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
                    fz={17}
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
                <Text size="md" ta="center" fw={700}>
                  {current.year} — {correctAnswer}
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
