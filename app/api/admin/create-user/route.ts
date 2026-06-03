import { NextResponse } from 'next/server'
import CreateUserSchema from '@/lib/schemas/user.schema'
import { z } from 'zod'

// Lazy require firebase-admin to avoid build issues when not installed
let admin: any
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  admin = require('firebase-admin')
} catch (e) {
  admin = null
}

function initAdmin() {
  if (!admin) throw new Error('firebase-admin not installed')
  if (admin.apps && admin.apps.length) return admin.app()

  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID!
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL!
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY!

  admin.initializeApp({
    credential: admin.credential.cert({
      projectId,
      clientEmail,
      privateKey: privateKey.replace(/\\n/g, '\n'),
    }),
  })

  return admin.app()
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const parsed = CreateUserSchema.parse(body)

    if (!admin) throw new Error('firebase-admin missing')
    const app = initAdmin()
    const auth = admin.auth(app)
    const firestore = admin.firestore(app)

    // create user in firebase auth
    const userRecord = await auth.createUser({
      email: parsed.email,
      emailVerified: false,
      password: parsed.password,
      displayName: parsed.displayName,
      disabled: false,
    })

    // create profile in Firestore
    const profile = {
      uid: userRecord.uid,
      email: parsed.email,
      displayName: parsed.displayName,
      role: parsed.role,
      classId: parsed.classId || null,
      active: true,
      createdAt: new Date().toISOString(),
    }

    await firestore.collection('users').doc(userRecord.uid).set(profile)

    return NextResponse.json({ ok: true })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ ok: false, errors: err.issues }, { status: 400 })
    }
    console.error(err)
    return NextResponse.json({ ok: false, error: (err as Error).message }, { status: 500 })
  }
}

// note: this route requires firebase-admin to be installed and server env vars to be set
