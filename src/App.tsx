import { AppShell, Center, Loader } from '@mantine/core'
import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Header } from './components/Header'
import { LanguagePicker } from './components/LanguagePicker'

const HomePage = lazy(() =>
  import('./pages/HomePage').then((m) => ({ default: m.HomePage })),
)
const LevelPage = lazy(() =>
  import('./pages/LevelPage').then((m) => ({ default: m.LevelPage })),
)
const TrainingPage = lazy(() =>
  import('./pages/TrainingPage').then((m) => ({ default: m.TrainingPage })),
)

function RouteFallback() {
  return (
    <Center py="xl">
      <Loader color="red" />
    </Center>
  )
}

export default function App() {
  return (
    <AppShell header={{ height: 60 }} padding="md">
      <LanguagePicker />
      <AppShell.Header>
        <Header />
      </AppShell.Header>
      <AppShell.Main>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/level/:levelId" element={<LevelPage />} />
            <Route path="/train/:topicId" element={<TrainingPage />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </Suspense>
      </AppShell.Main>
    </AppShell>
  )
}
