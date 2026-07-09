import {
  ActionIcon,
  Button,
  Group,
  Menu,
  Modal,
  Select,
  Stack,
  Text,
  Title,
  useComputedColorScheme,
  useMantineColorScheme,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { NATIVE_LANGUAGES } from '../i18n'
import { resetVocabProgress } from '../lib/progress'

// Text size = Mantine's global rem scale (scales all sizes, incl. our fz values).
const FONT_SCALE_KEY = 'pl-b1-font-scale'
const FONT_SCALES = [
  { value: '1', labelKey: 'header.fontSmall' },
  { value: '1.15', labelKey: 'header.fontBigger' },
  { value: '1.3', labelKey: 'header.fontBiggest' },
] as const

export function Header() {
  const { t, i18n } = useTranslation()
  const { setColorScheme } = useMantineColorScheme()
  const computed = useComputedColorScheme('light', { getInitialValueInEffect: true })

  const toggleTheme = () =>
    setColorScheme(computed === 'dark' ? 'light' : 'dark')

  const [fontScale, setFontScale] = useState(
    () => localStorage.getItem(FONT_SCALE_KEY) ?? '1',
  )
  const changeFontScale = (value: string) => {
    setFontScale(value)
    localStorage.setItem(FONT_SCALE_KEY, value)
    document.documentElement.style.setProperty('--mantine-scale', value)
  }

  const [resetOpen, resetHandlers] = useDisclosure(false)
  const confirmReset = () => {
    resetVocabProgress()
    resetHandlers.close()
  }

  return (
    <Group h="100%" px="md" justify="space-between" wrap="nowrap">
      <Link to="/" style={{ textDecoration: 'none' }}>
        <Title
          order={3}
          c="red"
          fz="clamp(1rem, 3.5vw, 1.35rem)"
          style={{ whiteSpace: 'nowrap', lineHeight: 1.1 }}
        >
          🇵🇱 pl-b1
        </Title>
      </Link>

      <Group gap={6} wrap="nowrap">
        <Text size="sm" c="dimmed" visibleFrom="xs">
          {t('header.iSpeak')}
        </Text>
        <Select
          aria-label={t('header.iSpeak')}
          data={NATIVE_LANGUAGES.map((l) => ({ value: l.code, label: l.label }))}
          value={i18n.language.split('-')[0]}
          onChange={(value) => value && i18n.changeLanguage(value)}
          allowDeselect={false}
          checkIconPosition="right"
          w={{ base: 104, sm: 130 }}
          size="sm"
        />
        <Menu shadow="md" width={170} position="bottom-end">
          <Menu.Target>
            <ActionIcon
              variant="default"
              size="lg"
              aria-label={t('header.fontSize')}
              title={t('header.fontSize')}
            >
              <Text fw={700}>A</Text>
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Label>{t('header.fontSize')}</Menu.Label>
            {FONT_SCALES.map((s) => (
              <Menu.Item
                key={s.value}
                onClick={() => changeFontScale(s.value)}
                rightSection={fontScale === s.value ? '✓' : null}
              >
                {t(s.labelKey)}
              </Menu.Item>
            ))}
          </Menu.Dropdown>
        </Menu>

        <ActionIcon
          onClick={toggleTheme}
          variant="default"
          size="lg"
          aria-label={t('header.toggleTheme')}
          title={t('header.toggleTheme')}
        >
          {computed === 'dark' ? '☀️' : '🌙'}
        </ActionIcon>

        <ActionIcon
          onClick={resetHandlers.open}
          variant="default"
          size="lg"
          aria-label={t('header.resetProgress')}
          title={t('header.resetProgress')}
        >
          ↺
        </ActionIcon>
      </Group>

      <Modal
        opened={resetOpen}
        onClose={resetHandlers.close}
        title={t('reset.title')}
        centered
      >
        <Stack gap="md">
          <Text size="sm">{t('reset.body')}</Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={resetHandlers.close}>
              {t('reset.cancel')}
            </Button>
            <Button color="red" onClick={confirmReset}>
              {t('reset.confirm')}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Group>
  )
}
