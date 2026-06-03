"use client"

import { useEffect, useState, useCallback } from 'react'
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore'
import { db } from '@/lib/firebase/config'
import { COLLECTIONS } from '@/lib/firebase/collections'
import type { UserProfile } from '@/lib/types'

export function useUsers() {
  const [users, setUsers] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(() => {
    setLoading(true)
    const q = query(collection(db, COLLECTIONS.USERS), orderBy('createdAt', 'desc'))
    const unsub = onSnapshot(q, (snap) => {
      setUsers(snap.docs.map(d => ({ ...(d.data() as any), uid: d.id } as UserProfile)))
      setLoading(false)
    }, () => setLoading(false))

    return unsub
  }, [])

  useEffect(() => {
    const unsub = refresh()
    return () => unsub()
  }, [refresh])

  return { users, loading, refresh }
}

export default useUsers
