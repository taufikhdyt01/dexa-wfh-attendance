import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, useContext, useState, type ReactNode } from 'react'
import { api, TOKEN_KEY } from '../api/client'
import type { Employee } from '../api/types'

interface AuthState {
  user: Employee | null
  loading: boolean
  login: (email: string, password: string) => Promise<Employee>
  logout: () => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const me = useQuery({ queryKey: ['me', token], queryFn: api.me, enabled: !!token, retry: false })

  const login = async (email: string, password: string) => {
    const { accessToken, user } = await api.login(email, password)
    localStorage.setItem(TOKEN_KEY, accessToken)
    queryClient.setQueryData(['me', accessToken], user)
    setToken(accessToken)
    return user
  }

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
    queryClient.clear()
  }

  return (
    <AuthContext.Provider
      value={{ user: token ? (me.data ?? null) : null, loading: !!token && me.isPending, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// oxlint-disable-next-line react/only-export-components -- hook belongs with its provider
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
