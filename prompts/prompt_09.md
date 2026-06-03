# 09 — Règles de sécurité Firestore

> **Contexte :** Voir `00_regles_et_contexte.md`. L'application est fonctionnelle (`08` terminé).  
> **Résultat attendu :** Les règles Firestore sont déployées et sécurisent l'accès à chaque collection selon les rôles.

---

## `firestore.rules`

Copie ce fichier à la racine du projet et déploie-le avec `firebase deploy --only firestore:rules`.

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // ── Helpers ───────────────────────────────────────────────────────────────

    function isAuth() {
      return request.auth != null;
    }

    function getRole() {
      return get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role;
    }

    function isRole(role) {
      return isAuth() && getRole() == role;
    }

    function isOwner(uid) {
      return isAuth() && request.auth.uid == uid;
    }

    // ── Utilisateurs ──────────────────────────────────────────────────────────

    match /users/{uid} {
      // Lecture : son propre profil, ou DSI, ou DAAC
      allow read: if isAuth() && (isOwner(uid) || isRole('dsi') || isRole('daac'));

      // Création : DSI uniquement (via API route Admin SDK)
      allow create: if isRole('dsi');

      // Mise à jour : DSI peut tout modifier
      //               L'utilisateur peut modifier son profil sauf role/active/uid
      allow update: if isRole('dsi')
        || (isOwner(uid)
            && !request.resource.data.diff(resource.data)
                .affectedKeys().hasAny(['role', 'active', 'uid']));

      allow delete: if isRole('dsi');
    }

    // ── Classes ───────────────────────────────────────────────────────────────

    match /classes/{classId} {
      // Tout utilisateur connecté peut lire (pour les selects/dropdowns)
      allow read:  if isAuth();

      // Seuls DAAC et DSI peuvent modifier
      allow write: if isRole('daac') || isRole('dsi');
    }

    // ── Matières ──────────────────────────────────────────────────────────────

    match /subjects/{subjectId} {
      allow read:  if isAuth();
      allow write: if isRole('daac') || isRole('dsi');
    }

    // ── Évaluations ───────────────────────────────────────────────────────────

    match /evaluations/{evalId} {
      // Tout utilisateur connecté peut lire
      allow read: if isAuth();

      // Seul un enseignant peut créer
      allow create: if isRole('teacher');

      // Mise à jour :
      //   - L'enseignant propriétaire peut modifier si statut draft/open/rejected
      //   - DAAC peut modifier (validation / rejet)
      //   - DSI peut tout modifier
      allow update: if
        (isRole('teacher')
          && resource.data.teacherId == request.auth.uid
          && resource.data.status in ['draft', 'open', 'rejected'])
        || isRole('daac')
        || isRole('dsi');

      allow delete: if isRole('dsi');
    }

    // ── Notes ─────────────────────────────────────────────────────────────────

    match /grades/{gradeId} {
      // Lecture selon le rôle :
      //   - DSI et DAAC : tout
      //   - Enseignant : ses propres notes
      //   - Étudiant : ses propres notes validées seulement
      allow read: if isAuth() && (
        isRole('dsi')
        || isRole('daac')
        || (isRole('teacher') && resource.data.teacherId == request.auth.uid)
        || (isRole('student')
            && resource.data.studentId == request.auth.uid
            && resource.data.status == 'validated')
      );

      // Création : enseignant uniquement (lors de l'init de l'évaluation)
      allow create: if isRole('teacher');

      // Mise à jour :
      //   - L'enseignant propriétaire si statut draft
      //   - DAAC pour la validation
      //   - DSI
      allow update: if
        (isRole('teacher')
          && resource.data.teacherId == request.auth.uid
          && resource.data.status == 'draft')
        || isRole('daac')
        || isRole('dsi');
    }

    // ── Notifications ─────────────────────────────────────────────────────────

    match /notifications/{notifId} {
      // L'utilisateur peut lire et mettre à jour ses propres notifications
      allow read, update: if isAuth() && resource.data.userId == request.auth.uid;

      // Création autorisée à tout utilisateur connecté
      // (en production, limiter au serveur via API route + Admin SDK)
      allow create: if isAuth();
    }
  }
}
```

---

## Déploiement

```bash
# S'assurer d'être connecté à Firebase CLI
firebase login

# Déployer uniquement les règles Firestore
firebase deploy --only firestore:rules

# Vérifier que les règles sont actives dans la console Firebase
# Project Settings → Firestore → Rules
```

---

## `firestore.indexes.json`

Crée ce fichier pour les requêtes composées utilisées dans l'application :

```json
{
  "indexes": [
    {
      "collectionGroup": "grades",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "evaluationId", "order": "ASCENDING" },
        { "fieldPath": "studentId",    "order": "ASCENDING" }
      ]
    },
    {
      "collectionGroup": "grades",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "studentId", "order": "ASCENDING" },
        { "fieldPath": "status",    "order": "ASCENDING" }
      ]
    },
    {
      "collectionGroup": "evaluations",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "teacherId",  "order": "ASCENDING" },
        { "fieldPath": "createdAt",  "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "notifications",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "userId",    "order": "ASCENDING" },
        { "fieldPath": "read",      "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    }
  ],
  "fieldOverrides": []
}
```

Déploie les index :

```bash
firebase deploy --only firestore:indexes
```

---

## Critères de succès

- Un étudiant ne peut pas lire les notes d'un autre étudiant
- Un étudiant ne peut pas lire ses notes tant qu'elles ne sont pas `validated`
- Un enseignant ne peut pas modifier une évaluation `submitted` ou `validated`
- Un utilisateur non-DSI ne peut pas créer de compte (création via API route Admin SDK uniquement)
- Les index évitent les erreurs Firestore `requires an index` sur les requêtes composées