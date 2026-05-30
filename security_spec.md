# Security Spec: Zero-Trust Data Invariants & TDD Suite

This document defines the strict data validation policies and safety assertions designed to guarantee clean relational state mapping and identity boundaries.

## 1. Core Data Invariants

1. **User Identity Isolation**: A user profile document ID (`/users/{userId}`) is strictly bound to the authenticated user's numeric UID. No user can modify or write into another student's account state.
2. **Uploader Authenticity**: When a notebook is uploaded to `/notes/{noteId}`, the `uploaderEmail` stored in the document must strictly align with the authenticated author's email representation.
3. **Immutability of Historical Milestones**: Standard static fields such as user creation timestamps, uploader IDs, and historical diagnostic keys cannot be overwritten post-creation.

## 2. The Adversarial "Dirty Dozen" Playloads

These test vectors showcase how our firestore schemas successfully reject malicious inputs:

| ID | Targeted Vector | Attack Description | Payload / Path | Result |
|---|---|---|---|---|
| 1 | Identity Hijack | Attempt to create user with mismatching document ID | `/users/victim_id` with UID `attacker_id` | `PERMISSION_DENIED` |
| 2 | XP Injection | Direct attempt to write unearned XP parameters | `/users/attacker_id` stat setting `{xp: 9999999}` | `PERMISSION_DENIED` |
| 3 | Ghost Upload | Uploading notes as other users, spoofing name | `/notes/n_123` with `uploaderEmail: senku@science.edu` | `PERMISSION_DENIED` |
| 4 | SQL Injection | Note IDs containing escape strings | `/notes/n_select_all*` | `PERMISSION_DENIED` |
| 5 | Denial of Wallet | Injecting a 2MB base64 string as a note title | Title size > 1MB string payload | `PERMISSION_DENIED` |
| 6 | System Poisoning | Attempt to update system quiz configurations | `/quizzes/q1` | `PERMISSION_DENIED` |
| 7 | Profile State Shortcutting | Forcing a student level directly to Level 100 | Stats level set manually | `PERMISSION_DENIED` |
| 8 | Timetable Corruption | Submitting junk arrays as weekly slots | Timetable payload with strings in slots | `PERMISSION_DENIED` |
| 9 | Rating Manipulation | Artificially increasing note likes by 500 in one transaction | Likes set directly to `likes += 500` | `PERMISSION_DENIED` |
| 10 | Unauthenticated Probing | Reading notes collection without authenticating | Collection get requests | `PERMISSION_DENIED` |
| 11 | Anonymous Poison | Writing public documents using anonymous credentials | Anon write session | `PERMISSION_DENIED` |
| 12 | Orphaned Records | Setting uploader ID to nonexistent accounts | Create notebook with invalid userId | `PERMISSION_DENIED` |
