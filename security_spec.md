# Firestore Security Specification («បណ្ណាល័យអក្សរសាស្ត្រខ្មែរ»)

## 1. Data Invariants & Access Model
1. **Default-Deny Safety Net**: Every path defaults to `allow read, write: if false`.
2. **Bootstrapped & Collection-Backed Admin (`isAdmin()`)**:
   - Verified bootstrapped owner email `teachersarath3@gmail.com` (`request.auth.token.email_verified == true && request.auth.token.email.lower() == 'teachersarath3@gmail.com'`) OR existence of `/admins/$(request.auth.uid)`.
3. **Paid Active Student Gate (`isPaidActiveUser()`)**:
   - Granted when `isAdmin()` OR verified Google user (`email_verified == true`) has either:
     - `/authorized_users/{callerEmailKey()}` with `isPaid == true`, `active == true`, and `expiresAt == null || expiresAt > request.time`, OR
     - `/users/{request.auth.uid}` with `isPaid == true`, `active == true`, and `expiresAt == null || expiresAt > request.time`.
4. **PII Isolation (`/users/{uid}` and `/authorized_users/{emailKey}`)**:
   - `/users/{uid}`: Readable only by owner (`uid == request.auth.uid`) or `isAdmin()`; self-registration strictly locks `role == 'user'`, `isPaid == false`, `active == false`, `expiresAt == null`; self-updates restricted to `['displayName', 'photoURL', 'lastLoginAt']`. Only `isAdmin()` may modify `isPaid`, `active`, `planName`, `expiresAt`, or `role`.
   - `/authorized_users/{emailKey}`: Only `isAdmin()` may list/create/update/delete. A verified user may `get` ONLY their own normalized `emailKey` (`emailKey == callerEmailKey()`) so they can check payment status without browsing other students' emails.
5. **Protected Course Content (`/protectedLessons/{lessonId}` and `/articleStats/{articleId}`)**:
   - Strictly unreadable (`PERMISSION_DENIED`) for unauthenticated, unverified, unpaid, deactivated, or expired users (`isPaidActiveUser()`).
   - Writes to `/protectedLessons` restricted strictly to `isAdmin()`.
   - `list` queries require bounded `request.query.limit != null && request.query.limit <= 200` and evaluate `resource.data`.
6. **Private User Study Notes (`/users/{uid}/notes/{noteId}`)**:
   - Master-gated on `isOwner(uid) && isPaidActiveUser()`, verifying `incoming().userId == uid`, `incoming().noteId == noteId`, and strict key/size/timestamp invariants.
7. **Public Payment Notice (`/settings/accessInfo`)**:
   - Single doc `get` allowed for unauthenticated/unpaid users to display teacher payment instructions; `list` denied (`false`); mutations restricted strictly to `isAdmin()`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Unauthenticated read of protected lessons**: `getDocs(collection(db, 'protectedLessons'))` without auth -> `PERMISSION_DENIED`
2. **Unpaid user reading protected lessons**: signed-in verified Gmail not in `authorized_users` calls `getDoc(doc('protectedLessons', 'lesson_01'))` -> `PERMISSION_DENIED`
3. **Expired subscription read**: `authorized_users/{emailKey}` with `isPaid: true, active: true, expiresAt: pastTimestamp` reads `/protectedLessons/lesson_01` -> `PERMISSION_DENIED`
4. **Deactivated subscription read**: `authorized_users/{emailKey}` with `isPaid: true, active: false` reads `/protectedLessons/lesson_01` -> `PERMISSION_DENIED`
5. **Self-escalation on user profile create**: user creates `/users/{uid}` with `{ role: 'admin', isPaid: true, active: true, ... }` -> `PERMISSION_DENIED`
6. **Self-escalation on user profile update**: user updates own `/users/{uid}` setting `{ isPaid: true, active: true }` -> `PERMISSION_DENIED`
7. **Shadow ghost field on user profile**: user creates `/users/{uid}` with extra field `superAdmin: true` -> `PERMISSION_DENIED`
8. **Cross-user PII scrape (`list /users`)**: non-admin queries `collection(db, 'users')` -> `PERMISSION_DENIED`
9. **Cross-student email scrape (`get /authorized_users/{otherEmailKey}`)**: non-admin reads another student's `authorized_users` doc -> `PERMISSION_DENIED`
10. **Forged / self-added `authorized_users` doc**: non-admin writes own `/authorized_users/{callerEmailKey()}` with `{ isPaid: true, active: true }` -> `PERMISSION_DENIED`
11. **Unverified email spoofing admin**: token with `email: 'teachersarath3@gmail.com', email_verified: false` writes to `/protectedLessons` -> `PERMISSION_DENIED`
12. **Unpaid user creating study note / oversized ID poisoning**: unpaid user writes `/users/{uid}/notes/{'a'.repeat(200)}` -> `PERMISSION_DENIED`
