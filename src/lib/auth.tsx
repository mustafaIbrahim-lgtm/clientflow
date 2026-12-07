import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import * as db from './api'
import type { Profile, Workspace } from './types'

interface AuthState {
  profile: Profile | null
  workspace: Workspace | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, name: string) => Promise<void>
  signOut: () => void
  refresh: () => void
  isDemo: boolean
}

const Ctx = createContext<AuthState>({} as AuthState)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [workspace, setWorkspace] = useState<Workspace | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(() => {
    setProfile(db.currentProfile())
    setWorkspace(db.currentWorkspace())
  }, [])

  useEffect(() => {
    let alive = true
    ;(async () => {
      try { await db.ready } catch (e) { console.error(e) }
      if (!alive) return
      refresh()
      setLoading(false)
    })()
    return () => { alive = false }
  }, [refresh])

  const signIn = useCallback(async (email: string, password: string) => {
    await db.signIn(email, password)
    refresh()
  }, [refresh])

  const signUp = useCallback(async (email: string, password: string, name: string) => {
    await db.signUp(email, password, name)
    refresh()
  }, [refresh])

  const signOut = useCallback(() => { void db.signOut(); refresh() }, [refresh])

  return (
    <Ctx.Provider value={{ profile, workspace, loading, signIn, signUp, signOut, refresh, isDemo: !db.isSupabase }}>
      {children}
    </Ctx.Provider>
  )
}
