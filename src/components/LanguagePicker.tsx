import { Button, Modal, Stack, Text } from '@mantine/core'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { NATIVE_LANGUAGES } from '../i18n'

// Set once the user picks a UI language. Its absence = first visit → show the
// picker. Kept separate from i18next's own cache, which can hold the fallback
// language before the user has actually chosen.
const LANG_CHOSEN_KEY = 'pl-b1-lang-chosen'

/** On the very first visit (no saved choice) this blocks the app with a modal
 *  asking which language the user speaks, then persists it and lets them in. */
export function LanguagePicker() {
  const { i18n } = useTranslation()
  const [opened, setOpened] = useState(
    () => !localStorage.getItem(LANG_CHOSEN_KEY),
  )

  const choose = (code: string) => {
    i18n.changeLanguage(code)
    localStorage.setItem(LANG_CHOSEN_KEY, code)
    setOpened(false)
  }

  return (
    <Modal
      opened={opened}
      onClose={() => {}}
      withCloseButton={false}
      closeOnClickOutside={false}
      closeOnEscape={false}
      centered
      // Trilingual on purpose — shown before the user has chosen a language.
      title="🌍 Language · Язык · Мова"
    >
      <Stack gap="sm">
        <Text size="sm" c="dimmed">
          Choose your language · Выберите язык · Оберіть мову
        </Text>
        {NATIVE_LANGUAGES.map((l) => (
          <Button
            key={l.code}
            variant="light"
            color="red"
            size="md"
            fullWidth
            onClick={() => choose(l.code)}
          >
            {l.label}
          </Button>
        ))}
      </Stack>
    </Modal>
  )
}
