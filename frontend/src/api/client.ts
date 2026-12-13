import type {
  AchievementsResponse,
  AuthResponse,
  CasebookResponse,
  CategoriesResponse,
  CategoryItemsResponse,
  ClassicCardsResponse,
  ClassicGuessResponse,
  DailyStatusResponse,
  DetectiveAnswerChoice,
  DetectiveStateResponse,
  HealthResponse,
  HintsStateResponse,
  LeaderboardResponse,
  LeaderboardSortBy,
  LoginPayload,
  RecordGamePayload,
  RecordGameResponse,
  RegisterPayload,
  ResetStatsResponse,
  StatsSummary,
  UpdateProfilePayload,
  UserProfile,
} from '../types/game'

const GUEST_ID_KEY = 'ugadaika_guest_id'
const TOKEN_KEY = 'ugadaika_token'

export function getOrCreateGuestId(): string {
  if (typeof window === 'undefined') return 'default-guest'
  const existing = window.localStorage.getItem(GUEST_ID_KEY)
  if (existing && existing.trim()) {
    return existing
  }
  const generated =
    typeof window.crypto !== 'undefined' && typeof window.crypto.randomUUID === 'function'
      ? window.crypto.randomUUID()
      : `guest-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  window.localStorage.setItem(GUEST_ID_KEY, generated)
  return generated
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null
  const token = window.localStorage.getItem(TOKEN_KEY)
  return token && token.trim() ? token : null
}

export function setStoredToken(token: string | null): void {
  if (typeof window === 'undefined') return
  if (token) {
    window.localStorage.setItem(TOKEN_KEY, token)
  } else {
    window.localStorage.removeItem(TOKEN_KEY)
  }
}

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  headers.set('X-Guest-Id', getOrCreateGuestId())

  const token = getStoredToken()
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(path, {
      ...init,
      headers,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new ApiError(
      'Не удалось связаться с сервером. Убедитесь, что бэкенд запущен на порту 8000.',
      0,
    )
  }

  if (!response.ok) {
    let detail = `Ошибка сервера (HTTP ${response.status})`
    try {
      const errorBody = (await response.json()) as {
        detail?: string | Array<{ msg?: string }>
      }
      if (typeof errorBody.detail === 'string' && errorBody.detail.trim()) {
        detail = errorBody.detail
      } else if (Array.isArray(errorBody.detail) && errorBody.detail[0]?.msg) {
        detail = errorBody.detail[0].msg.replace(/^Value error,\s*/i, '')
      }
    } catch {
      // Ignore non-JSON error body and keep fallback message.
    }
    throw new ApiError(detail, response.status)
  }

  return (await response.json()) as T
}

export function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  return apiRequest<HealthResponse>('/api/health', { signal })
}

export function fetchCategories(signal?: AbortSignal): Promise<CategoriesResponse> {
  return apiRequest<CategoriesResponse>('/api/categories', { signal })
}

export function fetchCategoryItems(
  categoryId: string,
  signal?: AbortSignal,
): Promise<CategoryItemsResponse> {
  return apiRequest<CategoryItemsResponse>(
    `/api/categories/${encodeURIComponent(categoryId)}/items`,
    { signal },
  )
}

export function fetchClassicCards(
  categoryId: string,
  signal?: AbortSignal,
): Promise<ClassicCardsResponse> {
  return apiRequest<ClassicCardsResponse>(
    `/api/games/classic/${encodeURIComponent(categoryId)}/cards`,
    { signal },
  )
}

export function submitClassicGuess(
  categoryId: string,
  answers: boolean[],
): Promise<ClassicGuessResponse> {
  return apiRequest<ClassicGuessResponse>('/api/games/classic/guess', {
    method: 'POST',
    body: JSON.stringify({ category_id: categoryId, answers }),
  })
}

export function startDetectiveGame(
  categoryId: string,
): Promise<DetectiveStateResponse> {
  return apiRequest<DetectiveStateResponse>('/api/games/detective/start', {
    method: 'POST',
    body: JSON.stringify({ category_id: categoryId }),
  })
}

export function answerDetectiveQuestion(
  sessionId: string,
  answer: DetectiveAnswerChoice,
): Promise<DetectiveStateResponse> {
  return apiRequest<DetectiveStateResponse>(
    `/api/games/detective/${encodeURIComponent(sessionId)}/answer`,
    {
      method: 'POST',
      body: JSON.stringify({ answer }),
    },
  )
}

export function confirmDetectiveGuess(
  sessionId: string,
  confirmed: boolean,
): Promise<DetectiveStateResponse> {
  return apiRequest<DetectiveStateResponse>(
    `/api/games/detective/${encodeURIComponent(sessionId)}/confirm`,
    {
      method: 'POST',
      body: JSON.stringify({ confirmed }),
    },
  )
}

export function startHintsGame(categoryId: string): Promise<HintsStateResponse> {
  return apiRequest<HintsStateResponse>('/api/games/hints/start', {
    method: 'POST',
    body: JSON.stringify({ category_id: categoryId }),
  })
}

export function submitHintsGuess(
  sessionId: string,
  guess: string,
): Promise<HintsStateResponse> {
  return apiRequest<HintsStateResponse>(
    `/api/games/hints/${encodeURIComponent(sessionId)}/guess`,
    {
      method: 'POST',
      body: JSON.stringify({ guess }),
    },
  )
}

export function requestNextHint(sessionId: string): Promise<HintsStateResponse> {
  return apiRequest<HintsStateResponse>(
    `/api/games/hints/${encodeURIComponent(sessionId)}/next-hint`,
    {
      method: 'POST',
    },
  )
}

export function giveUpHintsGame(sessionId: string): Promise<HintsStateResponse> {
  return apiRequest<HintsStateResponse>(
    `/api/games/hints/${encodeURIComponent(sessionId)}/give-up`,
    {
      method: 'POST',
    },
  )
}

export function recordGameResult(
  payload: RecordGamePayload,
): Promise<RecordGameResponse> {
  return apiRequest<RecordGameResponse>('/api/stats/record', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchStatistics(signal?: AbortSignal): Promise<StatsSummary> {
  return apiRequest<StatsSummary>('/api/stats', { signal })
}

export function fetchAchievements(
  signal?: AbortSignal,
): Promise<AchievementsResponse> {
  return apiRequest<AchievementsResponse>('/api/achievements', { signal })
}

export function resetStatistics(): Promise<ResetStatsResponse> {
  return apiRequest<ResetStatsResponse>('/api/stats/reset', {
    method: 'POST',
  })
}

export function registerUser(payload: RegisterPayload): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      guest_id: payload.guest_id ?? getOrCreateGuestId(),
    }),
  })
}

export function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getMe(signal?: AbortSignal): Promise<UserProfile> {
  return apiRequest<UserProfile>('/api/auth/me', { signal })
}

export function updateProfile(payload: UpdateProfilePayload): Promise<UserProfile> {
  return apiRequest<UserProfile>('/api/auth/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function fetchCasebook(signal?: AbortSignal): Promise<CasebookResponse> {
  return apiRequest<CasebookResponse>('/api/casebook', { signal })
}

export function fetchDailyToday(signal?: AbortSignal): Promise<DailyStatusResponse> {
  return apiRequest<DailyStatusResponse>('/api/daily/today', { signal })
}

export function submitDailyGuess(guess: string): Promise<DailyStatusResponse> {
  return apiRequest<DailyStatusResponse>('/api/daily/today/guess', {
    method: 'POST',
    body: JSON.stringify({ guess }),
  })
}

export function requestDailyNextHint(): Promise<DailyStatusResponse> {
  return apiRequest<DailyStatusResponse>('/api/daily/today/next-hint', {
    method: 'POST',
  })
}

export function giveUpDaily(): Promise<DailyStatusResponse> {
  return apiRequest<DailyStatusResponse>('/api/daily/today/give-up', {
    method: 'POST',
  })
}

export function fetchLeaderboard(
  sortBy: LeaderboardSortBy = 'xp',
  limit = 20,
  signal?: AbortSignal,
): Promise<LeaderboardResponse> {
  const params = new URLSearchParams({
    sort_by: sortBy,
    limit: String(limit),
  })
  return apiRequest<LeaderboardResponse>(`/api/leaderboard?${params.toString()}`, {
    signal,
  })
}
