/**
 * Verification test specification for the "Dirty Dozen" adversarial payloads
 * against firestore.rules (to be executed against Firebase Emulator Suite).
 */
export const DIRTY_DOZEN_CASES = [
  {
    name: '01. Self-Admin Escalation on /users/{uid}',
    operation: 'create',
    path: '/users/student_123',
    auth: { uid: 'student_123', email: 'student@example.com', email_verified: true },
    payload: { role: 'admin', status: 'approved' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '02. Unverified Admin Email Spoof',
    operation: 'list',
    path: '/studentProfiles',
    auth: { uid: 'spoof_1', email: 'g.prabironly@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '03. Ghost Field Shadow Update on /studentProfiles/{uid}',
    operation: 'update',
    path: '/studentProfiles/student_123',
    auth: { uid: 'student_123', email: 'student@example.com', email_verified: true },
    payload: { fullName: 'Updated Name', isVerified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '04. Blanket Student Scraping',
    operation: 'list',
    path: '/studentProfiles',
    auth: { uid: 'student_123', email: 'student@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '05. Restricted Document Read by Anonymous User',
    operation: 'get',
    path: '/documents/doc_restricted_1',
    auth: null,
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '06. Inline Blob Bypass on admin_only DocumentBlob',
    operation: 'get',
    path: '/documentBlobs/doc_admin_1',
    auth: { uid: 'student_123', email: 'student@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '07. ID Poisoning with illegal characters',
    operation: 'create',
    path: '/subjects/bad$id',
    auth: { uid: 'admin_1', email: 'g.prabironly@gmail.com', email_verified: true },
    payload: { id: 'bad$id', title: 'Test' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '08. Timestamp Backdating on blogPosts',
    operation: 'create',
    path: '/blogPosts/post_1',
    auth: { uid: 'admin_1', email: 'g.prabironly@gmail.com', email_verified: true },
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '09. Immutable authorUid Tampering on blogComments',
    operation: 'update',
    path: '/blogComments/comment_1',
    auth: { uid: 'student_123', email: 'student@example.com', email_verified: true },
    payload: { authorUid: 'other_uid' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '10. Contact Inbox Scraping by Student',
    operation: 'list',
    path: '/contactMessages',
    auth: { uid: 'student_123', email: 'student@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '11. Unbounded Array Exhaustion (>20 tags)',
    operation: 'create',
    path: '/documents/doc_many_tags',
    auth: { uid: 'admin_1', email: 'g.prabironly@gmail.com', email_verified: true },
    payload: { tags: Array.from({ length: 30 }, (_, i) => `tag_${i}`) },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '12. Student Self-Approval Bypass',
    operation: 'update',
    path: '/studentProfiles/student_123',
    auth: { uid: 'student_123', email: 'student@example.com', email_verified: true },
    payload: { status: 'approved' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '13. Student Write or Draft Read on /researchPublications/{pubId}',
    operation: 'create',
    path: '/researchPublications/pub_fake_1',
    auth: { uid: 'student_123', email: 'student@example.com', email_verified: true },
    payload: { id: 'pub_fake_1', category: 'journals', title: 'Test', authors: ['A. Student'], year: 2025, referenceText: 'Test', published: true },
    expected: 'PERMISSION_DENIED'
  }
];
