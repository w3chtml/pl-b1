import {
  Badge,
  Button,
  Card,
  Container,
  Group,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { DataState } from '../components/DataState'
import { useQuizData } from '../hooks/useQuizData'
import { filterVocabulary } from '../lib/quizEngine'
import type { LevelId, Topic } from '../types'
import type { QuizData } from '../hooks/useQuizData'

// How many examples a topic offers — depends on which data set drives it.
function exampleCount(topic: Topic, data: QuizData): number {
  switch (topic.type) {
    case 'vocabulary':
    case 'wordpick':
      return filterVocabulary(data.vocabulary, topic.filter).length
    case 'gender':
      return filterVocabulary(data.vocabulary, topic.filter).filter((w) => w.gender).length
    case 'register':
      return filterVocabulary(data.vocabulary, topic.filter).filter((w) => w.register).length
    case 'numbers':
      return data.numbers.length
    case 'instrumental':
      return data.instrumentals.length
    case 'accusative':
      return data.accusatives.length
    case 'genitive':
      return data.genitives.length
    case 'genitiveplural':
      return data.genitivePlurals.length
    case 'locative':
      return data.locatives.length
    case 'shopping':
      return data.shopping.length
    case 'futurebyc':
      return data.futureByc.length
    case 'pastverb':
      return data.pastVerbs.filter((p) => p.verb === topic.pastVerb).length
    case 'degreeusage':
      return topic.degreeSet === 'adv'
        ? data.adverbDegrees.filter((a) => a.verb).length * 2
        : data.degrees.length * 2
    case 'degree':
      return (topic.degreeSet === 'adv' ? data.adverbDegrees : data.degrees).length * 3
    case 'motion':
      return data.motion.length
    case 'pronouncase':
      return data.pronounCases.filter((p) => p.case === topic.pronounCase).length
    case 'preposition':
      return data.prepositions.length
    case 'year':
      return data.years.length * 3 // spell / w którym roku / kiedy
    case 'exam':
      return data.examA1.length
    case 'conjugation':
      return (
        data.verbs.filter((v) => !topic.verbGroup || v.group === topic.verbGroup).length * 6
      )
    case 'counting':
      return 100 // drills the rule across numbers 1–100
    default:
      return 0
  }
}

export function LevelPage() {
  const { t } = useTranslation()
  const { levelId } = useParams<{ levelId: LevelId }>()
  const { data, loading, error } = useQuizData()

  const topics = data?.topics.filter((tp) => tp.level === levelId) ?? []

  return (
    <Container size="lg" py="md">
      <Group mb="md">
        <Button component={Link} to="/" variant="subtle" color="red">
          ← {t('level.back')}
        </Button>
      </Group>

      <DataState loading={loading} error={error}>
        <Group mb="md" gap="sm">
          <Badge size="lg" color="red" variant="filled">
            {levelId}
          </Badge>
          <Title order={2}>{t('level.chooseTopic')}</Title>
        </Group>

        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="lg">
          {topics.map((topic, i) => {
            const count = exampleCount(topic, data!)
            const card = (
              <Card
                key={topic.id}
                shadow="sm"
                padding="lg"
                radius="md"
                withBorder
                opacity={topic.enabled ? 1 : 0.6}
              >
                <Group justify="space-between" mb="xs" wrap="nowrap">
                  <Title order={4}>
                    <Text span c="dimmed" inherit>
                      [{i + 1}]
                    </Text>{' '}
                    {t(topic.titleKey)}
                  </Title>
                  {!topic.enabled && (
                    <Badge color="gray" variant="light">
                      {t('level.comingSoon')}
                    </Badge>
                  )}
                </Group>
                <Stack gap="xs" mt="md">
                  <Text size="sm" c="dimmed">
                    {topic.type === 'vocabulary'
                      ? t('home.wordCount', { count })
                      : t('level.examples', { count })}
                  </Text>
                  <Button
                    component={Link}
                    to={`/train/${topic.id}`}
                    color="red"
                    fullWidth
                    disabled={!topic.enabled}
                  >
                    {t('home.start')}
                  </Button>
                </Stack>
              </Card>
            )
            return card
          })}
        </SimpleGrid>
      </DataState>
    </Container>
  )
}
