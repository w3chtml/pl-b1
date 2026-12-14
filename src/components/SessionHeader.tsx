import { Box, Group, Progress, SegmentedControl, Text } from '@mantine/core'
import { useTranslation } from 'react-i18next'
import type { SessionMode } from '../hooks/useAdaptiveSession'

interface Props {
  s: {
    mode: SessionMode
    setMode: (m: SessionMode) => void
    infinite: boolean
    index: number
    total: number
    correct: number
    mastered: number
    poolSize: number
    size: number
  }
}

/** "N questions / ∞ Infinite" toggle + progress, accuracy and mastered stats. */
export function SessionHeader({ s }: Props) {
  const { t } = useTranslation()
  return (
    <>
      <SegmentedControl
        value={s.mode}
        onChange={(v) => s.setMode(v as SessionMode)}
        data={[
          { value: 'count', label: t('session.count', { count: s.size }) },
          { value: 'infinite', label: t('training.modeInfinite') },
        ]}
        size="xs"
        fullWidth
      />
      <Box>
        <Group justify="space-between" mb={4}>
          <Text size="sm" c="dimmed">
            {s.infinite
              ? t('training.answered', { count: s.index })
              : t('training.progress', { current: s.index + 1, total: s.total })}
          </Text>
          <Group gap="xs">
            {s.infinite && s.index > 0 && (
              <Text size="sm" c="dimmed">
                {t('exam.accuracy', {
                  correct: s.correct,
                  incorrect: s.index - s.correct,
                  pct: Math.round((s.correct / s.index) * 100),
                })}
              </Text>
            )}
            <Text size="sm" c="dimmed">
              {t('exam.masteredProgress', { learned: s.mastered, total: s.poolSize })}
            </Text>
          </Group>
        </Group>
        {!s.infinite && <Progress value={(s.index / s.total) * 100} color="red" />}
      </Box>
    </>
  )
}
