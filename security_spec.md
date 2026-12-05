# GraceNotes Security Specification

## 1. Data Invariants
1. Every document across `users/{userId}` and all subcollections (`prayers`, `notebooks`, `notes`, `verses`, `gratitudes`, `reflections`, `attachments`) is strictly private to the authenticated owner (`request.auth.uid == userId`) with verified email (`request.auth.token.email_verified == true` for writes).
2. No user can read, list, create, update, or delete another user's profile, prayers, notebooks, notes, Bible verses, gratitude entries, reflections, or attachments.
3. All document IDs (`userId`, `prayerId`, `notebookId`, `noteId`, `verseId`, `gratitudeId`, `reflectionId`, `attachmentId`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
4. `userId` and `createdAt` are immutable after document creation.
5. `createdAt` must equal `request.time` on creation; `updatedAt` must equal `request.time` on both creation and update.
6. All strings and bounded arrays (`tags`, `relatedVerses`, `customCategories`, `customBackgrounds`) enforce explicit `.size()` boundaries and element type checks.
7. Prayer entries must enforce `isPrivate == true` by default on creation.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Cross-User Read**: Authenticated User B attempts `get` on `/users/userA/prayers/prayer1`.
2. **Cross-User List**: Authenticated User B attempts `list` on `/users/userA/notes`.
3. **Identity Spoofing on Create**: Authenticated User A creates a prayer under `/users/userA/prayers/p1` with `userId: "userB"`.
4. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create a prayer entry.
5. **Shadow / Ghost Field Injection**: Authenticated User A creates a prayer with an undeclared field `isAdmin: true` or `publicShare: true`.
6. **ID Poisoning**: Authenticated User A attempts to create a note with document ID `../admin/hack` or a 500-char string.
7. **Immutable Field Mutation**: Authenticated User A updates a prayer entry attempting to change `createdAt` or `userId`.
8. **Client-Spoofed Timestamp**: Authenticated User A creates a gratitude entry with a backdated `createdAt` instead of `request.time`.
9. **Oversized Array / Denial of Wallet**: Authenticated User A creates a prayer with 50 tags or a 20,000-char tag element.
10. **Non-String Array Element**: Authenticated User A submits `tags: [12345]` instead of strings.
11. **Disallowed Attachment MIME Type**: Authenticated User A uploads an attachment with `mimeType: "text/html"` or `"application/javascript"`.
12. **Blanket User Profile Leak**: Authenticated User B attempts to list `/users` or read `/users/userA`.
