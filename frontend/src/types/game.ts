export type DetectiveMood =
  | 'curious'
  | 'thinking'
  | 'excited'
  | 'confident'
  | 'surprised'
  | 'celebrating'
  | 'confused'

export type DetectiveAnswerChoice = 'yes' | 'no' | 'unknown'
export type DetectiveStatus = 'question' | 'guess' | 'won' | 'contradiction'
export type HintsStatus = 'playing' | 'won' | 'lost'
export type GameModeId = 'classic' | 'detective' | 'hints'

export type ScreenId =
  | 'home'
  | 'categories'
  | 'modes'
  | 'classic'
  | 'detective'
  | 'hints'
  | 'result'
  | 'goodbye'

export interface HealthResponse {
  status: string
  project: string
}

export interface CatalogItem {
  id: number
  name: string
  aliases: string[]
  description: string
  interesting_fact: string
  emoji: string
  hints: string[]
  traits: Record<string, boolean>
}

export interface CategoryItemSummary {
  id: number
  name: string
  emoji: string
}

export interface ModeRuleInfo {
  id: GameModeId
  title: string
  subtitle: string
  description: string
  rules: string[]
}

export interface CategorySummary {
  id: string
  title: string
  description: string
  icon: string
  accent_color: string
  items_count: number
}

export interface CategoriesResponse {
  categories: CategorySummary[]
  modes: ModeRuleInfo[]
}

export interface CategoryItemsResponse {
  category_id: string
  title: string
  items: CategoryItemSummary[]
}

export interface BinaryCard {
  card_index: number
  weight: number
  title: string
  items: CategoryItemSummary[]
}

export interface ClassicCardsResponse {
  category_id: string
  category_title: string
  cards: BinaryCard[]
}

export interface ClassicGuessResponse {
  guessed_number: number
  item: CatalogItem
  detective_mood: DetectiveMood
  detective_message: string
}

export interface DetectiveQuestion {
  trait_key: string
  text: string
}

export interface DetectiveStateResponse {
  session_id: string
  category_id: string
  status: DetectiveStatus
  question_number: number
  remaining_count: number
  total_count: number
  detective_mood: DetectiveMood
  detective_message: string
  question: DetectiveQuestion | null
  guess_item: CatalogItem | null
}

export interface HintsStateResponse {
  session_id: string
  category_id: string
  status: HintsStatus
  hints_revealed: string[]
  total_hints: number
  attempts_count: number
  detective_mood: DetectiveMood
  detective_message: string
  is_correct: boolean | null
  revealed_item: CatalogItem | null
}

export interface GameResultData {
  mode: GameModeId
  category: CategorySummary
  item: CatalogItem
  outcome: 'won' | 'lost'
  detectiveMood: DetectiveMood
  detectiveMessage: string
  statLabel: string
}
