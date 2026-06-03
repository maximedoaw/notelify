import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  GoogleAuthProvider,
  signInWithPopup,
  createUserWithEmailAndPassword,
  type UserCredential,
  updateProfile,
} from 'firebase/auth'
import { doc, setDoc } from 'firebase/firestore'
import { auth, db } from './config'
import { COLLECTIONS } from './collections'
import type { UserProfile } from '@/lib/types'

export async function signIn(email: string, password: string): Promise<UserCredential> {
  return signInWithEmailAndPassword(auth, email, password)
}

export async function signInWithGoogle(): Promise<UserCredential> {
  const provider = new GoogleAuthProvider()
  const cred = await signInWithPopup(auth, provider)
  // ensure displayName synced to profile collection
  const user = cred.user
  try {
    const profile: Partial<UserProfile> = {
      uid: user.uid,
      email: user.email ?? '',
      displayName: user.displayName ?? '',
      role: 'student',
      active: true,
      createdAt: new Date().toISOString(),
    }
    await setDoc(doc(db, COLLECTIONS.USERS, user.uid), profile, { merge: true })
  } catch (e) {
    // swallow — user is authenticated but profile write failed
  }
  return cred
}

export async function signUp(email: string, password: string, displayName: string, role: string = 'student'): Promise<UserCredential> {
  const cred = await createUserWithEmailAndPassword(auth, email, password)
  const user = cred.user
  try {
    // update firebase profile displayName
    await updateProfile(user, { displayName })
  } catch (e) {
    // ignore
  }

  const profile: UserProfile = {
    uid: user.uid,
    email: user.email ?? email,
    displayName,
    role: role as UserProfile['role'],
    active: true,
    createdAt: new Date().toISOString(),
  }

  await setDoc(doc(db, COLLECTIONS.USERS, user.uid), profile)

  return cred
}

export async function signOut(): Promise<void> {
  await firebaseSignOut(auth)
}
