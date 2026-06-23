import { Alert, Center, Loader } from '@mantine/core'
import type { ReactNode } from 'react'

/** Small shared wrapper for the loading / error states of useQuizData. */
export function DataState({
  loading,
  error,
  children,
}: {
  loading: boolean
  error: string | null
  children: ReactNode
}) {
  if (loading) {
    return (
      <Center py="xl">
        <Loader color="red" />
      </Center>
    )
  }
  if (error) {
    return (
      <Alert color="red" title="Could not load data" m="md">
        {error}
      </Alert>
    )
  }
  return <>{children}</>
}
