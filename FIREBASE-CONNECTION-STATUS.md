# Vo.Teex Firebase connection status

This package now contains the Firebase web configuration supplied for project `voteex-official-2026` and initializes the Firebase JavaScript SDK, Authentication client, and Firestore client when the site loads.

## Important
- This is SDK initialization only. Registration/login screens, SMS verification flows, Firestore reads/writes, uploads, messaging, and production security rules are not yet implemented or tested.
- Firestore currently starts with deny-all production rules. Do not loosen them to public read/write. Deploy carefully designed rules only after the data model and access checks are ready.
- Firebase Storage was not enabled because the console requested a billing upgrade. This package does not upload media.
- The site remains a front-end preview until the remaining backend features are implemented and tested.
