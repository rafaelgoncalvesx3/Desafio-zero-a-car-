# Security Specification — Zero 30

## 1. Data Invariants
1. **PII Isolation**: User email addresses exist exclusively in `/users/{userId}` and are readable/writable only by `request.auth.uid == userId`. No email or phone number is ever stored inside `/challenges/**`.
2. **Membership Master Gate**: Reading or writing `posts`, `comments`, `reactions`, or `members` inside `/challenges/{challengeId}` requires the caller to be an authenticated, email-verified user with an existing `/challenges/{challengeId}/members/{request.auth.uid}` document.
3. **Invite-Gated Joining**: Joining a challenge as a `'member'` requires providing the parent challenge's exact `inviteCode`. Users cannot self-assign `'owner'` unless they are `createdBy` on the parent challenge document.
4. **Authorship & Immutability**: Posts, comments, and reactions strictly bind `authorId` / `userId` to `request.auth.uid`. Fields `createdAt`, `challengeId`, `authorId`, `userId`, `postId`, `role`, `inviteCode`, and `joinedAt` cannot be modified after creation.
5. **Bounded Payloads & Temporal Integrity**: Every string has strict `.size()` limits matching `firebase-blueprint.json`. `tags` array is bounded to `<= 3` items and checked against an allowlist. All `createdAt` / `updatedAt` timestamps must equal `request.time`.
6. **Zero Blanket Lists**: `/challenges`, `/challengeInvites`, and `/users` explicitly disallow `list` queries. All allowed `list` rules enforce strict ownership or parent group membership.

## 2. The "Dirty Dozen" Attack Payloads
1. **Cross-user PII read**: User B attempts `GET /users/userA` -> `PERMISSION_DENIED`.
2. **Unverified email write**: User with `email_verified: false` attempts `POST /challenges/c1/posts/p1` -> `PERMISSION_DENIED`.
3. **Non-member feed scrape**: Stranger attempts `LIST /challenges/c1/posts` -> `PERMISSION_DENIED`.
4. **Self-assigned owner**: Joining member submits `role: "owner"` to `/challenges/c1/members/userB` -> `PERMISSION_DENIED`.
5. **Wrong invite code**: User attempts joining `/challenges/c1/members/userB` with `inviteCode: "000000"` -> `PERMISSION_DENIED`.
6. **Author spoofing**: Member A creates post with `authorId: "userB"` -> `PERMISSION_DENIED`.
7. **Shadow field injection**: Member A updates post including `{ "isAdmin": true }` -> `PERMISSION_DENIED`.
8. **Value poisoning (1MB note)**: Member A posts `note` with 5,000 characters -> `PERMISSION_DENIED`.
9. **ID poisoning**: Client attempts `CREATE /challenges/${"a".repeat(200)}` -> `PERMISSION_DENIED`.
10. **Client-forged timestamp**: Member A creates post with `createdAt: "2020-01-01T00:00:00Z"` -> `PERMISSION_DENIED`.
11. **Reaction impersonation**: Member A creates reaction `/reactions/p1_userB` with `userId: "userB"` -> `PERMISSION_DENIED`.
12. **Challenge scraping**: Any signed-in user attempts `LIST /challenges` or `LIST /challengeInvites` -> `PERMISSION_DENIED`.

## 3. Master Rules Matrix
| Collection | Get | List | Create | Update | Delete |
|---|---|---|---|---|---|
| `/users/{userId}` | Owner | Deny | Owner + Valid | Owner + Valid + Immutable | Deny |
| `/userChallenges/{userId}/items/{challengeId}` | Owner | Owner | Owner + Valid + Parent exists | Owner + Valid + Immutable | Owner |
| `/challengeInvites/{inviteCode}` | SignedIn | Deny | Verified + Creator of parent | Deny | Creator |
| `/challenges/{challengeId}` | Member or Creator | Deny | Verified + Creator + Valid | Creator + Valid + Immutable | Creator |
| `/challenges/{challengeId}/members/{memberId}` | Member | Member | Verified + Self + (Creator owner or Valid inviteCode) | Self + Valid + Immutable | Self (member) or Creator |
| `/challenges/{challengeId}/posts/{postId}` | Member | Member | Member + Author + Valid | Author + Valid + Immutable | Author or Creator |
| `/challenges/{challengeId}/photos/{photoId}` | Member | Member | Member + Author + Valid data URL (`<= 240KB`) + Post exists | Author + Valid + Immutable | Author or Creator |
| `/challenges/{challengeId}/comments/{commentId}` | Member | Member | Member + Author + Valid + Post exists | Deny | Author or Creator |
| `/challenges/{challengeId}/reactions/{reactionId}` | Member | Member | Member + Self + Deterministic ID + Post exists | Self + Valid + Immutable | Self |
