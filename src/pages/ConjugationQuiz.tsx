import {
  Badge,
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
import { shuffle } from '../lib/quizEngine'
import type { Person, Verb } from '../types'

const PERSONS: Person[] = ['ja', 'ty', 'on', 'my', 'wy', 'oni']
// Polish pronoun text shown on the prompt (the meaning is localized separately).
const PRONOUN_PL: Record<Person, string> = {
  ja: 'ja',
  ty: 'ty',
  on: 'on / ona / ono',
  my: 'my',
  wy: 'wy',
  oni: 'oni / one',
}

interface Question {
  verb: Verb
  person: Person
}

export function ConjugationQuiz() {
  const { t, i18n } = useTranslation()
  const { topicId } = useParams<{ topicId: string }>()
  const { data, loading, error } = useQuizData()
  const nativeLang = i18n.language.split('-')[0] as NativeLanguage

  const topic = data?.topics.find((tp) => tp.id === topicId)

  const [version, setVersion] = useState(0)
  const questions = useMemo<Question[]>(() => {
    if (!data) return []
    const verbs = data.verbs.filter(
      (v) => !topic?.verbGroup || v.group === topic.verbGroup,
    )
    const all = verbs.flatMap((verb) =>
      PERSONS.map((person) => ({ verb, person })),
    )
    return shuffle(all).slice(0, 30)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, topic, version])

  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [correct, setCorrect] = useState(0)

  useEffect(() => {
    setIndex(0)
    setPicked(null)
    setCorrect(0)
  }, [questions])

  const total = questions.length
  const finished = total > 0 && index >= total
  const current = questions[index]
  const correctAnswer = current ? current.verb.forms[current.person] : ''

  // Options: the correct form + 3 distractors from the same verb's other forms.
  const options = useMemo(() => {
    if (!current) return []
    const others = PERSONS.map((p) => current.verb.forms[p]).filter(
      (form) => form !== correctAnswer,
    )
    return shuffle([correctAnswer, ...shuffle([...new Set(others)]).slice(0, 3)])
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
                <Text size="sm" c="dimmed">
                  {t('conjugation.prompt')}
                </Text>
                <Title order={2} ta="center" fz={28}>
                  {current.verb.infinitive}
                </Title>
                <Text size="sm" c="dimmed">
                  {current.verb.translations[nativeLang] ??
                    current.verb.translations.en ??
                    ''}
                </Text>
                <Badge size="lg" color="red" variant="light" mt="xs">
                  {PRONOUN_PL[current.person]} ({t(`conjugation.persons.${current.person}`)})
                </Badge>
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
                    {PRONOUN_PL[current.person]} {correctAnswer}
                  </Text>{' '}
                  ({current.verb.infinitive})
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
