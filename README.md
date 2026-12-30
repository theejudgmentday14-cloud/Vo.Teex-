# Vo.Teex futuristic interface preview

## Open
Extract the ZIP and open `index.html` in a browser, or upload the folder to Firebase Hosting.

## Included
- Original purple/blue folded-ribbon V with orbital ring logo in the top brand header and auth screens.
- Navigation row directly below the logo header: Home, Friends, Messages, Notifications, Reels.
- Dashboard is hidden for Standard members and shown for Pro members (the Settings screen includes a preview-only account-type switch).
- Responsive futuristic dark purple/electric-blue UI.
- Splash/auth entry, login, create account, home feed, friends, messages, private chat, notifications, reels, public groups, group chat, profile, dashboard, settings, events, AI Assistant, 360° Editor, Avatar Creator and Pro preview screens.

## Important implementation note
This is a front-end visual/interaction preview. Login, signup, phone OTP, posts, messaging, reactions, groups, calls, AI tools, uploads, moderation and Pro entitlements are not live backend services in this ZIP. The demo does not create Firebase users or write to Firestore. Secure account roles and Pro access must be enforced server-side before production.

The existing `firebase-config.js` is retained where available. Never place service-account credentials or private keys in browser code.
