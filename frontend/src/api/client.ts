import type {
  AchievementsResponse,
  CategoriesResponse,
  CategoryItemsResponse,
  ClassicCardsResponse,
  ClassicGuessResponse,
  DetectiveAnswerChoice,
  DetectiveStateResponse,
  HealthResponse,
  HintsStateResponse,
  RecordGamePayload,
  RecordGameResponse,
  ResetStatsResponse,
  StatsSummary,
} from '../types/game'

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      headers: {
        'Content-Type': 'application/json',
        ...init?.headers,
      },
      ...init,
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
      const errorBody = (await response.json()) as { detail?: string }
      if (typeof errorBody.detail === 'string' && errorBody.detail.trim()) {
        detail = errorBody.detail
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
