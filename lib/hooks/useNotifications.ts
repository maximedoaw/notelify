'use client'
import { useEffect, useState, useCallback } from 'react'
import { collection, onSnapshot, query, where, writeBatch, doc } from 'firebase/firestore'
import { db } from '@/lib/firebase/config'
import { COLLECTIONS } from '@/lib/firebase/collections'
import type { Notification } from '@/lib/types'

export function useNotifications(uid: string) {
  const [notifs, setNotifs] = useState<Notification[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    if (!uid) {
      setNotifs([])
      setLoading(false)
      return
    }
    setLoading(true)
    const q = query(collection(db, COLLECTIONS.NOTIFICATIONS), where('userId', '==', uid))
    const unsub = onSnapshot(q, (snap) => {
      const arr: Notification[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))
      setNotifs(arr)
      setLoading(false)
    }, (err) => {
      setError(err)
      setLoading(false)
    })

    return () => unsub()
  }, [uid])

  const markAllRead = useCallback(async () => {
    if (!uid || notifs.length === 0) return
    try {
      const unread = notifs.filter((n) => !n.read)
      if (unread.length === 0) return
      const batch = writeBatch(db)
      for (const n of unread) {
        batch.update(doc(db, COLLECTIONS.NOTIFICATIONS, n.id), { read: true })
      }
      await batch.commit()
    } catch (e) {
      // ignore
    }
  }, [uid, notifs])

  const count = notifs.filter((n) => !n.read).length

  return { notifs, count, markAllRead, loading, error }
}
