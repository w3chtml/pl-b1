import type { NativeLanguage } from '../../i18n'
import type { Exercise, VocabularyItem } from '../../types'

/** A generator turns a pool of vocabulary into many exercises — one (or more)
 *  per matching word — so the exercise set grows automatically with the data. */
export type Generator = (
  pool: VocabularyItem[],
  nativeLang: NativeLanguage,
) => Exercise[]

const PRONOUN_BY_GENDER: Record<string, string> = {
  m: 'on (he)',
  f: 'ona (she)',
  n: 'ono (it)',
}

/** "He / She / It": for every noun with a gender, ask which pronoun replaces it.
 *  Disabled in topics.json for the MVP, but wired up to prove the design. */
const pronounByGender: Generator = (pool) =>
  pool
    .filter((w) => w.gender)
    .map((w) => ({
      id: `gen-pron-${w.id}`,
      prompt: w.term,
      answer: PRONOUN_BY_GENDER[w.gender as string],
    }))

export const GENERATORS: Record<string, Generator> = {
  pronounByGender,
}
