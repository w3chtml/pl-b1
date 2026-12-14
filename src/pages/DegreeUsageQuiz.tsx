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
import { useQuizData } from '../hooks/useQuizData'
import { shuffle } from '../lib/quizEngine'
import type { AdjDegreeItem } from '../types'

const SESSION = 30

// Comparative: niż + nominative / od + genitive — both correct.
const COMP_RIGHT = ['niż mój', 'od mojego']
const COMP_WRONG = ['niż mojego', 'od mój', 'ze wszystkich']
// Superlative: z(e) + genitive plural.
const SUP_RIGHT = ['ze wszystkich']
const SUP_WRONG = ['od wszystkich', 'niż wszyscy', 'niż mój', 'od mojego']

// Adverbs compare with a pronoun: niż + nominative / od + genitive.
// `bad` = extra wrong od-form (od mnie ✗ → ode mnie ✓).
const PRONOUNS: { nom: string; gen: string; bad?: string }[] = [
  { nom: 'ja', gen: 'ode mnie', bad: 'od mnie' },
  { nom: 'ty', gen: 'od ciebie' },
  { nom: 'ona', gen: 'od niej' },
  { nom: 'my', gen: 'od nas' },
  { nom: 'wy', gen: 'od was' },
  { nom: 'oni', gen: 'od nich' },
]

interface Question {
  item: AdjDegreeItem
  sup: boolean
  lead: string // sentence before the form: "Twój kot jest" / "Mój brat gotuje"
  form: string
  right: string[]
  options: string[]
}

const pick4 = (right: string[], wrong: string[]) =>
  shuffle([...right, ...shuffle(wrong).slice(0, 4 - right.length)])

function makeQ(item: AdjDegreeItem, adv: boolean): Question {
  const sup = Math.random() < 0.4
  const form = sup ? item.sup : item.comp
  if (!adv) {
    const right = sup ? SUP_RIGHT : COMP_RIGHT
    return {
      item,
      sup,
      lead: `Twój ${item.noun} jest`,
      form,
      right,
      options: pick4(right, sup ? SUP_WRONG : COMP_WRONG),
    }
  }
  const p = PRONOUNS[Math.floor(Math.random() * PRONOUNS.length)]
  const niz = `niż ${p.nom}`
  const od = p.gen
  const genBare = od.replace(/^ode? /, '')
  const right = sup ? SUP_RIGHT : [niz, od]
  const wrong = sup
    ? ['od wszystkich', 'niż wszyscy', niz, od]
    : [`niż ${genBare}`, `od ${p.nom}`, 'ze wszystkich', ...(p.bad ? [p.bad] : [])]
  return {
    item,
    sup,
    lead: `Mój brat ${item.verb}`,
    form,
    right,
    options: pick4(right, wrong),
  }
}

function build(pool: AdjDegreeItem[], adv: boolean): Question[] {
  return shuffle(adv ? pool.filter((p) => p.verb) : pool)
    .slice(0, SESSION)
    .map((item) => makeQ(item, adv))
}

/** Comparison with niż / od (comparative) and z / ze (superlative):
 *  "Twój kot jest grubszy ___" → niż mój ✓ / od mojego ✓;
 *  "Twój kot jest najgrubszy ___" → ze wszystkich ✓. Select every correct ending.
 *  Adverbs (degreeSet "adv"): "Mój brat gotuje lepiej ___" → niż my ✓ / od nas ✓. */
export function DegreeUsageQuiz() {
  const { t } = useTranslation()
  const { topicId } = useParams<{ topicId: string }>()
  const { data, loading, error } = useQuizData()

  const topic = data?.topics.find((tp) => tp.id === topicId)
  const adv = topic?.degreeSet === 'adv'
  const pool = useMemo(
    () => (adv ? data?.adverbDegrees : data?.degrees) ?? [],
    [data, adv],
  )

  const usable = useMemo(() => (adv ? pool.filter((p) => p.verb) : pool), [pool, adv])
  const s = useAdaptiveSession({
    pool: usable,
    keyOf: (it) => `du:${adv ? 'adv' : 'adj'}:${it.id}`,
    buildCount: () => build(pool, adv),
    make: (it) => makeQ(it, adv),
    itemOf: (q) => q.item,
    deps: [adv],
  })
  const questions = s.items
  const index = s.index
  const correct = s.correct

  const [selected, setSelected] = useState<string[]>([])
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    setSelected([])
    setChecked(false)
  }, [s.session])

  const total = questions.length
  const finished = s.finished
  const q = questions[index]

  const isRight =
    !!q && selected.length === q.right.length && q.right.every((r) => selected.includes(r))

  const toggle = (opt: string) => {
    if (checked) return
    setSelected((s) => (s.includes(opt) ? s.filter((x) => x !== opt) : [...s, opt]))
  }

  const check = () => {
    setChecked(true)
    s.record(isRight)
  }

  const next = () => {
    setSelected([])
    setChecked(false)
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
              <Stack align="center" justify="center" gap={8} h="100%">
                <Text size="sm" c="dimmed">
                  {t('degreeUsage.prompt')}
                </Text>
                <Title order={2} ta="center" fz={26}>
                  {q.lead} <u>{q.form}</u> ___
                </Title>
              </Stack>
            </Card>

            <Stack gap="sm">
              {q.options.map((opt) => {
                const on = selected.includes(opt)
                const good = q.right.includes(opt)
                let color = 'red'
                let variant: 'light' | 'filled' | 'outline' = on ? 'filled' : 'light'
                if (checked) {
                  if (good) {
                    color = 'green'
                    variant = on ? 'filled' : 'outline'
                  } else if (on) {
                    color = 'red'
                    variant = 'filled'
                  } else {
                    color = 'gray'
                    variant = 'outline'
                  }
                }
                return (
                  <Button
                    key={opt}
                    onClick={() => toggle(opt)}
                    color={color}
                    variant={variant}
                    size="md"
                    fz={18}
                    fullWidth
                  >
                    {checked && good ? '✓ ' : on ? '● ' : ''}
                    {opt}
                  </Button>
                )
              })}
            </Stack>

            {!checked ? (
              <Center>
                <Button color="red" onClick={check} disabled={selected.length === 0}>
                  {t('degreeUsage.check')}
                </Button>
              </Center>
            ) : (
              <Stack gap="xs" align="center" mt="xs">
                <Text c={isRight ? 'green' : 'red'} fw={600}>
                  {isRight ? t('gender.correct') : t('gender.wrong')}
                </Text>
                {q.right.map((r) => (
                  <Text key={r} size="lg" ta="center">
                    {q.lead} {q.form} <b>{r}</b>.
                  </Text>
                ))}
                <Text size="sm" c="dimmed" ta="center">
                  {q.sup
                    ? t('degreeUsage.ruleSup')
                    : t(adv ? 'degreeUsage.ruleCompAdv' : 'degreeUsage.ruleComp')}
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
