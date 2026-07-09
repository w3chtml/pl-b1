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
import { Link } from 'react-router-dom'
import { DataState } from '../components/DataState'
import { useQuizData } from '../hooks/useQuizData'

export function HomePage() {
  const { t } = useTranslation()
  const { data, loading, error } = useQuizData()

  return (
    <Container size="lg" py="xl">
      <Stack gap="xs" align="center" mb="xl">
        <Title order={1} ta="center">
          {t('home.title')}
        </Title>
        <Text c="dimmed" ta="center">
          {t('home.subtitle')}
        </Text>
      </Stack>

      <DataState loading={loading} error={error}>
        <Title order={4} mb="md">
          {t('home.chooseLevel')}
        </Title>
        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="lg">
          {data?.levels.map((level) => {
            const count = data.vocabulary.filter((w) => w.level === level.id).length
            return (
              <Card key={level.id} shadow="sm" padding="lg" radius="md" withBorder>
                <Group justify="space-between" mb="xs">
                  <Badge size="lg" color="red" variant="filled">
                    {t(`levels.${level.id}.badge`, { defaultValue: level.id })}
                  </Badge>
                  {count > 0 && (
                    <Text size="sm" c="dimmed">
                      {t('home.wordCount', { count })}
                    </Text>
                  )}
                </Group>
                <Title order={3}>{t(`levels.${level.id}.title`)}</Title>
                <Text c="dimmed" size="sm" mt={4} mb="md">
                  {t(`levels.${level.id}.desc`)}
                </Text>
                <Button
                  component={Link}
                  to={`/level/${level.id}`}
                  color="red"
                  fullWidth
                  mt="auto"
                >
                  {t('home.start')}
                </Button>
              </Card>
            )
          })}
        </SimpleGrid>
      </DataState>
    </Container>
  )
}
