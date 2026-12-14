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
import { shuffle } from '../lib/quizEngine'
import type { AdjDegreeItem } from '../types'

const SESSION = 30
const DEGREES = ['pos', 'comp', 'sup'] as const
type Degree = 0 | 1 | 2

interface Question {
  item: AdjDegreeItem
  from: Degree // degree of the form shown
  to: Degree // transform: degree asked for (translate: same as `from`)
  toPolish: boolean // translate mode: native → Polish
}

const forms = (it: AdjDegreeItem) => [it.pos, it.comp, it.sup] as const

const rnd = <T,>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)]

// Hand-made wrong forms for the irregular adjectives (nieregularne).
const IRREGULAR_FAKE: Record<string, string> = {
  dobry: 'dobrzejszy',
  zły: 'złejszy',
  duży: 'duższy',
  mały: 'malszy',
}

/** A plausible but wrong comparative: swaps -szy ↔ -iejszy (gruby → grubiejszy,
 *  ładny → ładnszy), or a regular form for an irregular / analytic adjective.
 *  Items may carry their own `fake` (adverbs: the adjective form, taniej → tańszy). */
function fakeComp(it: AdjDegreeItem): string {
  if (it.fake) return it.fake
  if (IRREGULAR_FAKE[it.pos]) return IRREGULAR_FAKE[it.pos]
  const stem = it.pos.slice(0, -1)
  if (it.analytic) return `${stem}iejszy`
  return it.comp.endsWith('iejszy') ? `${stem}szy` : `${stem}iejszy`
}

/** Native-language translation of one degree of the adjective. */
function tr(it: AdjDegreeItem, d: Degree, lang: NativeLanguage): string {
  return (it.translations[lang] ?? it.translations.en ?? ['—', '—', '—'])[d]
}

export function DegreeQuiz() {
  const { t, i18n } = useTranslation()
  const { topicId } = useParams<{ topicId: string }>()
  const { data, loading, error } = useQuizData()
  const nativeLang = i18n.language.split('-')[0] as NativeLanguage

  const topic = data?.topics.find((tp) => tp.id === topicId)
  const mode = topic?.degreeMode ?? 'translate'
  const pool = useMemo(
    () => (topic?.degreeSet === 'adv' ? data?.adverbDegrees : data?.degrees) ?? [],
    [data, topic],
  )

  const makeQ = (item: AdjDegreeItem): Question => {
    const from = rnd([0, 1, 2] as const)
    const to = mode === 'transform' ? rnd(([0, 1, 2] as const).filter((d) => d !== from)) : from
    return { item, from, to, toPolish: Math.random() < 0.5 }
  }
  const s = useAdaptiveSession({
    pool,
    keyOf: (it) => `deg:${topic?.degreeSet ?? 'adj'}:${mode}:${it.id}`,
    buildCount: () => shuffle(pool).slice(0, SESSION).map(makeQ),
    make: makeQ,
    itemOf: (q) => q.item,
    deps: [mode],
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
  const q = questions[index]

  // What is shown, what is correct, and the 4 options.
  const { prompt, answer, options } = useMemo(() => {
    if (!q) return { prompt: '', answer: '', options: [] as string[] }
    const { item, from, to } = q
    const other = () => rnd(pool.filter((p) => p.id !== item.id))
    let prompt: string
    let answer: string
    let opts: string[]
    if (mode === 'transform') {
      prompt = forms(item)[from]
      answer = forms(item)[to]
      const fake =
        to === 0
          ? other().pos
          : to === 1
            ? fakeComp(item)
            : `naj${fakeComp(item)}`
      opts = [...forms(item), fake]
    } else if (q.toPolish) {
      prompt = tr(item, from, nativeLang)
      answer = forms(item)[from]
      opts = [...forms(item), forms(other())[from]]
    } else {
      prompt = forms(item)[from]
      answer = tr(item, from, nativeLang)
      opts = [0, 1, 2].map((d) => tr(item, d as Degree, nativeLang))
      opts.push(tr(other(), from, nativeLang))
    }
    // Dedupe; top up with other words' forms if a duplicate slipped in.
    const set = new Set(opts)
    while (set.size < 4) {
      const o = other()
      set.add(mode !== 'transform' && !q.toPolish ? tr(o, to, nativeLang) : forms(o)[to])
    }
    return { prompt, answer, options: shuffle([...set]) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions, index, nativeLang])

  const degreeName = (d: Degree) => t(`degree.${DEGREES[d]}`)

  const choose = (option: string) => {
    if (picked) return
    setPicked(option)
    s.record(option === answer)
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
              <Stack align="center" justify="center" gap={8} h="100%">
                <Text size="sm" c="dimmed">
                  {mode === 'transform'
                    ? t('degree.given')
                    : q.toPolish
                      ? t('degree.toPolish')
                      : t('degree.fromPolish')}
                </Text>
                <Title order={2} ta="center" fz={28}>
                  {prompt}
                </Title>
                {mode === 'transform' && (
                  <>
                    <Badge variant="light" color="gray" size="lg">
                      {degreeName(q.from)}
                    </Badge>
                    <Text fw={600} ta="center">
                      {t('degree.ask', { degree: degreeName(q.to) })}
                    </Text>
                  </>
                )}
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
                <Text size="lg" ta="center">
                  <b>{q.item.pos}</b> → <b>{q.item.comp}</b> → <b>{q.item.sup}</b>
                </Text>
                <Text size="sm" c="dimmed" ta="center">
                  {[0, 1, 2].map((d) => tr(q.item, d as Degree, nativeLang)).join(' → ')}
                </Text>
                {(q.item.irregular || q.item.analytic) && (
                  <Badge color={q.item.irregular ? 'orange' : 'blue'} variant="light">
                    {q.item.irregular ? t('degree.irregular') : t('degree.analytic')}
                  </Badge>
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
