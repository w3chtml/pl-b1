import type { NativeLanguage } from './i18n'

export type LevelId = 'A1' | 'A1TEST' | 'A2' | 'B1'

export type PartOfSpeech =
  | 'noun'
  | 'verb'
  | 'adjective'
  | 'numeral'
  | 'phrase'
  | 'conjunction'

export type Gender = 'm' | 'f' | 'n'

/** A single vocabulary entry. `translations` is a map keyed by native language
 *  so adding a language never changes the structure. Grammar fields (`pos`,
 *  `gender`, `number`) are optional and used by generated topics (e.g. on/ona/ono). */
export interface VocabularyItem {
  id: string
  term: string // the Polish word being learned
  level: LevelId
  category: string
  pos?: PartOfSpeech
  gender?: Gender
  number?: 'sg' | 'pl'
  register?: 'formal' | 'informal' // for the formal/informal quiz
  translations: Partial<Record<NativeLanguage, string>>
}

export interface Level {
  id: LevelId
  order: number
}

/** Topics are declared in data. `vocabulary` topics use the word list directly;
 *  `generated` topics run a named generator over all matching words. */
export interface Topic {
  id: string
  level: LevelId
  type:
    | 'vocabulary'
    | 'generated'
    | 'gender'
    | 'counting'
    | 'register'
    | 'numbers'
    | 'conjugation'
    | 'instrumental'
    | 'accusative'
    | 'genitive'
    | 'genitiveplural'
    | 'locative'
    | 'shopping'
    | 'pastverb'
    | 'futurebyc'
    | 'preposition'
    | 'year'
    | 'exam'
    | 'motion'
    | 'pronouncase'
    | 'wordpick'
    | 'degree'
    | 'degreeusage'
  titleKey: string // i18n key, e.g. "topics.vocabulary"
  enabled: boolean // false => shown as "coming soon"
  generator?: string // for type:"generated", maps to a function in lib/generators
  countableId?: string // for type:"counting", which Countable to drill
  verbGroup?: string // for type:"conjugation", which verb group to drill
  pastVerb?: string // for type:"pastverb", which verb's past tense to drill
  promptKey?: string // optional i18n key overriding the quiz's default prompt
  // optional cheat-sheet table shown after answering (row = label + 1–2 forms;
  // a row with one form spans both columns)
  formTable?: { head: string[]; rows: string[][] }
  pronounCase?: string // for type:"pronouncase", which case (instr/acc/…) to drill
  degreeMode?: 'translate' | 'transform' // for type:"degree"
  degreeSet?: 'adj' | 'adv' // for type:"degree": adjectives (default) or adverbs
  filter?: {
    level?: LevelId
    pos?: PartOfSpeech
    category?: string
  }
}

/** One multiple-choice question in the big A1 exam. `prompt` is shown (often a
 *  sentence with a blank + a hint in parentheses); `answer` is correct and
 *  `distractors` are the wrong choices. Covers all A1 grammar from the workbook. */
export interface ExamItem {
  prompt: string
  answer: string
  distractors: string[]
  lesson: string // Krok po kroku lesson to revise, e.g. "L05"
  translations: Partial<Record<NativeLanguage, string>>
}

/** A year and its Polish ordinal name in three cases, for the years quiz.
 *  `nom` = how the year is written/said; `loc` = "w którym roku?" (…-ym roku);
 *  `gen` = "kiedy?" (…-ego roku). The quiz drills the endings by offering the
 *  same year in all three cases as options. */
export interface YearItem {
  year: number
  nom: string
  loc: string
  gen: string
}

/** A number and its Polish word, for the numbers quiz. */
export interface NumberWord {
  value: number
  pl: string
}

/** A "X is a [adjective noun]" example for the instrumental-case quiz. Each
 *  word is stored in nominative and instrumental so the quiz can build options
 *  that differ only in their endings. */
export interface InstrumentalItem {
  subject: string // On / Ona / Ono
  adjNom: string
  adjInstr: string
  nounNom: string
  nounInstr: string
  translations: Partial<Record<NativeLanguage, string>>
}

/** A "{verb} [adjective noun]" example for the accusative-case quiz. Like
 *  InstrumentalItem but framed by a transitive verb (Lubię/Mam/Znam…). */
export interface AccusativeItem {
  verb: string // Lubię / Mam / Znam / Widzę / Kupuję
  adjNom: string
  adjAcc: string
  nounNom: string
  nounAcc: string
  translations: Partial<Record<NativeLanguage, string>>
}

/** A "{frame} [adjective noun]" example for the genitive-case quiz, framed by a
 *  genitive trigger (Nie mam / Szukam / Nie ma). All genders change in genitive. */
export interface GenitiveItem {
  frame: string // Nie mam / Szukam / Nie ma
  adjNom: string
  adjGen: string
  nounNom: string
  nounGen: string
  translations: Partial<Record<NativeLanguage, string>>
}

/** A "{frame} dużo [adjective noun]" example for the genitive-PLURAL quiz
 *  (dopełniacz liczby mnogiej), framed by a quantifier like "dużo" (many).
 *  Same shape as GenitiveItem, but `*Nom` hold the singular dictionary form
 *  and `*Gen` the genitive-plural form. Covers all three genders. */
export type GenitivePluralItem = GenitiveItem

/** A "{frame} [adjective noun]" example for the locative-case quiz (miejscownik:
 *  o kim? o czym?), framed by a preposition (o / w / na / po). All genders soften
 *  in the locative. Stored in nominative and locative so options differ only in
 *  endings. */
export interface LocativeItem {
  frame: string // Myślę o / Byłem w / Mieszkam na
  adjNom: string
  adjLoc: string
  nounNom: string
  nounLoc: string
  translations: Partial<Record<NativeLanguage, string>>
}

/** A shopping "quantity + noun (+ adjective)" counting exercise. The Polish
 *  count form depends on the number (2–4 → nominative plural, 5+ → genitive
 *  plural) and on measure words (karton/butelka/kg + genitive). `prompt` shows
 *  the dictionary pieces (e.g. "5 + jogurt + owocowy"); `answer` is the correct
 *  phrase and `distractors` are wrong count forms. */
export interface ShoppingItem {
  prompt: string
  answer: string
  distractors: string[]
  translations: Partial<Record<NativeLanguage, string>>
}

/** A past-tense sentence with a blank — pick the verb form matching the
 *  subject's person/gender/number (byłem/była/czytaliśmy…). Distractors are
 *  drawn from the other past forms of the same `verb`. */
export interface PastVerbItem {
  verb: string // infinitive, e.g. "być", "czytać"
  subjectLabel: string // e.g. "ja ♀", "oni"
  sentence: string // contains "___"
  answer: string
  translations: Partial<Record<NativeLanguage, string>>
}

/** A future-tense sentence for the compound future of być — pick the auxiliary
 *  (będę/będziesz/będzie/będziemy/będziecie/będą) matching the subject. Same
 *  shape as PastVerbItem; distractors are the other future forms of być. */
export type FutureBycItem = PastVerbItem

/** A "where is it?" sentence with a blank — pick the preposition of place
 *  (na/w/przy/po/obok/koło/pod/nad/przed/za/między…) matching the meaning. The
 *  translated sentence is shown as a cue since several prepositions are
 *  grammatical; distractors are the other prepositions. */
export interface PrepositionItem {
  sentence: string // contains "___"
  answer: string
  translations: Partial<Record<NativeLanguage, string>>
}

/** A present-tense verbs-of-motion sentence. The 4 verbs (iść/chodzić/jechać/
 *  jeździć) are conjugated for `person`; the time + mode cues in the sentence
 *  pick the right one. */
export interface MotionItem {
  person: 'ja' | 'ty' | 'on' | 'my' | 'wy' | 'oni'
  sentence: string // contains "___"
  answer: string
  translations: Partial<Record<NativeLanguage, string>>
}

/** A personal-pronoun case sentence — pick the form (in the given `case`)
 *  matching the pronoun shown by `label`. e.g. instr: z nim; acc: go/niego. */
export interface PronounCaseItem {
  case: string // "instr", "acc", …
  label: string // nominative pronoun, e.g. "ja", "oni"
  sentence: string // contains "___"
  answer: string
  translations: Partial<Record<NativeLanguage, string>>
}

/** Grammatical persons used by the conjugation quiz. */
export type Person = 'ja' | 'ty' | 'on' | 'my' | 'wy' | 'oni'

/** A verb and its present-tense forms (the -m/-sz group), for the conjugation quiz. */
export interface Verb {
  infinitive: string
  group: string // conjugation group, e.g. "m-sz" or "e-isz"
  translations: Partial<Record<NativeLanguage, string>>
  forms: Record<Person, string>
}

/** A noun whose form changes with the preceding number (Polish counting):
 *  `one` (1), `few` (2-4, 22-24…), `many` (5-21, …). e.g. rok / lata / lat. */
export interface Countable {
  id: string
  one: string
  few: string
  many: string
  translations: Partial<Record<NativeLanguage, string>>
}

/** One thing to test in a session — produced by the quiz engine for either
 *  topic kind. `prompt` is shown first, `answer` revealed after. */
export interface Exercise {
  id: string
  prompt: string // shown first (Polish term, or generated sentence)
  answer: string // revealed (native translation, or expected form)
}

/** An adjective (or adverb) with its three degrees (stopniowanie przymiotników):
 *  stopień równy / wyższy / najwyższy. `translations[lang]` holds the three
 *  forms in the same order. `irregular` = nieregularne (dobry → lepszy);
 *  `analytic` = formed with bardziej / najbardziej. */
export interface AdjDegreeItem {
  id: string
  pos: string
  comp: string
  sup: string
  verb?: string // adverbs only: 3rd-person verb, "Mój brat {verb} lepiej niż my"
  noun?: string // adjectives only: masculine example noun: "Twój {noun} jest grubszy niż mój"
  fake?: string // hand-made wrong comparative used as a distractor
  irregular?: boolean
  analytic?: boolean
  translations: Partial<Record<NativeLanguage, [string, string, string]>>
}
