# Security Specification & Threat Model — Dr. Prabir Ghosh Academic Portal

## 1. Data Invariants
1. **Admin Privilege Isolation**: Only the verified root admin (`g.prabironly@gmail.com` with `email_verified == true`) or an existing record in `/admins/{uid}` grants administrative permissions. Client-editable fields on `/users/{uid}` or `/studentProfiles/{uid}` can never self-assign `role: 'admin'` or self-approve a `pending` account when registration requires approval.
2. **PII Isolation**: `/users/{uid}` and `/studentProfiles/{uid}` contain emails and roll numbers. Single-document reads (`get`) are strictly restricted to the owning user or an admin; collection `list` queries are restricted to the admin.
3. **Restricted Content Enforcement**: Documents (`/documents/{docId}` and `/documentBlobs/{docId}`), Subjects (`/subjects/{subjectId}`), Pages (`/pages/{pageId}`), and Announcements (`/announcements/{announcementId}`) enforce `visibility` (`public`, `login_required`, `group_restricted`, `admin_only`) inside Firestore Security Rules — never relying on client UI visibility.
4. **No `get()`/`exists()` inside `allow list`**: Collection queries use `resource.data.visibility` and verified token identity (`isRootAdmin()`) so queries never trigger O(n) read amplification.
5. **Temporal & Structural Integrity**: Every document enforces strict `keys().hasAll(...)` and `keys().hasOnly(...)`, type/size bounds on all strings and bounded arrays (`<= 25` items), path ID validation (`^[a-zA-Z0-9_-]+$`), immutable `createdAt`/`uid` fields, and `request.time` timestamp enforcement.
6. **Public Write Protection**: `/contactMessages` and `/newsletterSubscribers` allow anonymous creation with strict field whitelisting and length caps (`status == 'unread'` / `'active'`), while reading, updating, or deleting submissions is strictly restricted to admins.
7. **Research Publications Draft Isolation**: `/researchPublications/{pubId}` restricts public/student `get` and `list` queries exclusively to `published == true`, while writes (`create`, `update`, `delete`) are restricted strictly to verified admins with schema validation.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Admin Escalation**: `POST /users/{uid}` with `{ role: 'admin', status: 'approved' }` by a student -> `PERMISSION_DENIED`.
2. **Unverified Admin Email Spoof**: Request with `email: 'g.prabironly@gmail.com'` and `email_verified: false` -> `PERMISSION_DENIED`.
3. **Ghost Field Shadow Update**: `PATCH /studentProfiles/{uid}` adding `{ isVerified: true }` -> `PERMISSION_DENIED`.
4. **Blanket Student Scraping**: `LIST /studentProfiles` by a signed-in student -> `PERMISSION_DENIED`.
5. **Restricted Document Read by Anonymous User**: `GET /documents/{docId}` where `visibility == 'login_required'` without auth -> `PERMISSION_DENIED`.
6. **Inline Blob Bypass**: `GET /documentBlobs/{docId}` where `visibility == 'admin_only'` by a student -> `PERMISSION_DENIED`.
7. **ID Poisoning**: Creating `/subjects/<1500-char-id>` or `/blogPosts/bad$id` -> `PERMISSION_DENIED`.
8. **Timestamp Backdating**: Creating `/blogPosts/{id}` with client-supplied `createdAt != request.time` -> `PERMISSION_DENIED`.
9. **Immutable Owner Tampering**: Updating `/blogComments/{id}` changing `authorUid` -> `PERMISSION_DENIED`.
10. **Contact Inbox Scraping**: `GET /contactMessages/{id}` or `LIST /contactMessages` by a student -> `PERMISSION_DENIED`.
11. **Unbounded Array Exhaustion**: Creating `/documents/{id}` with 50 tags -> `PERMISSION_DENIED`.
12. **Self-Approval Bypass**: Student updating their own `/studentProfiles/{uid}` from `status: 'pending'` to `status: 'approved'` -> `PERMISSION_DENIED`.
13. **Unpublished Research Scraping / Student Write**: `GET /researchPublications/{pubId}` where `published == false` or `POST /researchPublications/{pubId}` by a student -> `PERMISSION_DENIED`.

