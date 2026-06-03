'use client'
import { createContext, useContext, useEffect, useState } from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from '@/lib/firebase/config'
import { COLLECTIONS } from '@/lib/firebase/collections'
import type { UserProfile } from '@/lib/types'

interface AuthContextValue {
  user:    User | null
  profile: UserProfile | null
  loading: boolean
}

const AuthContext = createContext<AuthContextValue>({
  user: null, profile: null, loading: true,
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user,    setUser]    = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const snap = await getDoc(doc(db, COLLECTIONS.USERS, firebaseUser.uid))
          const data = snap.exists() ? (snap.data() as UserProfile) : null
          setProfile(data ? { ...data, uid: firebaseUser.uid } : null)
          setUser(firebaseUser)

          if (data?.role) {
            document.cookie = `eval-role=${data.role}; path=/; max-age=86400; SameSite=Strict`
          }
        } catch (e) {
          setProfile(null)
          setUser(firebaseUser)
          document.cookie = 'eval-role=; path=/; max-age=0'
        }
      } else {
        setUser(null)
        setProfile(null)
        document.cookie = 'eval-role=; path=/; max-age=0'
      }
      setLoading(false)
    })
    return () => unsub()
  }, [])

  return (
    <AuthContext.Provider value={{ user, profile, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider')
  return ctx
}
