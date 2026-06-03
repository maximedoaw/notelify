export function getFirebaseErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    const code = (error as { code?: string }).code
    const map: Record<string, string> = {
      'auth/wrong-password':    'Mot de passe incorrect.',
      'auth/user-not-found':    'Aucun compte trouvé avec cet email.',
      'auth/too-many-requests': 'Trop de tentatives. Réessayez plus tard.',
      'permission-denied':      'Accès refusé.',
    }
    return code ? (map[code] ?? error.message) : error.message
  }
  return 'Une erreur inattendue est survenue.'
}
