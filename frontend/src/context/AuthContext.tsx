import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  getMe,
  getOrCreateGuestId,
  getStoredToken,
  loginUser,
  registerUser,
  setStoredToken,
  updateProfile as updateProfileApi,
} from '../api/client'
import type {
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
  UserProfile,
} from '../types/game'
import { AuthContext, type AuthContextValue } from './useAuth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(() =>
    Boolean(getStoredToken()),
  )

  useEffect(() => {
    getOrCreateGuestId()
    const token = getStoredToken()
    if (!token) return

    const controller = new AbortController()
    void getMe(controller.signal)
      .then((profile) => {
        if (!controller.signal.aborted) {
          setUser(profile)
          setIsAuthLoading(false)
        }
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setStoredToken(null)
        if (!controller.signal.aborted) {
          setUser(null)
          setIsAuthLoading(false)
        }
      })

    return () => controller.abort()
  }, [])

  const login = useCallback(async (payload: LoginPayload) => {
    const res = await loginUser(payload)
    setStoredToken(res.access_token)
    setUser(res.user)
    return res
  }, [])

  const register = useCallback(async (payload: RegisterPayload) => {
    const res = await registerUser(payload)
    setStoredToken(res.access_token)
    setUser(res.user)
    return res
  }, [])

  const logout = useCallback(() => {
    setStoredToken(null)
    setUser(null)
  }, [])

  const updateProfile = useCallback(async (payload: UpdateProfilePayload) => {
    const updated = await updateProfileApi(payload)
    setUser(updated)
    return updated
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isAuthLoading,
      login,
      register,
      logout,
      updateProfile,
    }),
    [user, isAuthLoading, login, register, logout, updateProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
