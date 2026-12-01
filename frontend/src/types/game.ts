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
  image_url: string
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
  is_correct: boolOrNull
  revealed_item: CatalogItem | null
}

type boolOrNull = boolean | null

export interface GameResultData {
  mode: GameModeId
  category: CategorySummary
  item: CatalogItem
  outcome: 'won' | 'lost'
  detectiveMood: DetectiveMood
  detectiveMessage: string
  statLabel: string
  stepsCount: number
  sessionId?: string
  durationSeconds?: number
}

export interface ModeStatsItem {
  mode: string
  title: string
  played: number
  won: number
  win_rate: number
}

export interface CategoryStatsItem {
  category_id: string
  title: string
  played: number
  won: number
  win_rate: number
}

export interface StatsSummary {
  total_played: number
  total_won: number
  win_rate: number
  current_streak: number
  best_streak: number
  by_mode: ModeStatsItem[]
  by_category: CategoryStatsItem[]
}

export interface AchievementItem {
  id: string
  title: string
  description: string
  icon: string
  unlocked: boolean
  unlocked_at: string | null
}

export interface RecordGamePayload {
  session_id?: string
  category_id: string
  mode: GameModeId
  target_name: string
  won: boolean
  steps_count: number
  duration_seconds?: number
}

export interface RecordGameResponse {
  recorded_id: number
  stats: StatsSummary
  newly_unlocked_achievements: AchievementItem[]
}

export interface AchievementsResponse {
  unlocked_count: number
  total_count: number
  achievements: AchievementItem[]
}

export interface ResetStatsResponse {
  status: string
  stats: StatsSummary
}

export type BadgeIcon =
  | 'search'
  | 'shield'
  | 'compass'
  | 'key'
  | 'crown'
  | 'feather'

export type ProfileAccentColor =
  | 'coral'
  | 'emerald'
  | 'sky'
  | 'amber'
  | 'rose'
  | 'teal'

export interface UserProfile {
  id: number
  username: string
  display_name: string
  badge_icon: BadgeIcon
  accent_color: ProfileAccentColor
  created_at: string
}

export interface AuthResponse {
  access_token: string
  token_type: 'bearer'
  user: UserProfile
  migrated_games_count: number
}

export interface RegisterPayload {
  username: string
  display_name: string
  password: string
  guest_id?: string
}

export interface LoginPayload {
  username: string
  password: string
}

export interface UpdateProfilePayload {
  display_name?: string
  badge_icon?: BadgeIcon
  accent_color?: ProfileAccentColor
}
