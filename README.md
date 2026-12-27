# VoTex — Social feed + file sharing

A dark, responsive starter website built with HTML, CSS, JavaScript modules and Firebase.

## Included

- Public community feed (newest 50 posts)
- Email/password registration and login
- Display names
- Text posts and file attachments (up to 25 MB)
- Public download links for attached files
- Likes and comments
- Public Reels video feed (25 MB per video in this starter)
- Private one-to-one messaging
- Group chats with a hard 300-member maximum enforced by Firestore rules
- Friend requests that recipients can accept
- Optional Pro mode; members can follow users who enable Pro mode
- Delete your own posts and comments
- Firestore and Storage security rules
- Firebase Hosting configuration

## Branding

The website is branded as VoTex and uses the included premium purple-and-blue V logo.

## 1. Create a Firebase project

1. Go to https://console.firebase.google.com/ and create a project.
2. In Project settings → General → Your apps, choose the Web icon (`</>`) and register a web app.
3. Copy the Firebase configuration object.
4. Open `public/app.js` and replace all `PASTE_...` values in `firebaseConfig` with the values from your Firebase web app.
5. In Firebase Console → Authentication → Sign-in method, enable **Email/Password**.
6. In Firebase Console → Firestore Database, create a database. Choose a region close to your intended users where available.
7. In Firebase Console → Storage, get started and create the default bucket.

Do not publish your Firebase service-account key or Admin SDK credentials in this website. The web config is designed to be public; security comes from Authentication and the rules below.

## 2. Publish the security rules

In the Firebase Console:
- Firestore Database → Rules: paste the contents of `firebase/firestore.rules`, then Publish.
- Storage → Rules: paste the contents of `firebase/storage.rules`, then Publish.

These rules allow public posts and Reels to be viewed by visitors. Signed-in users can post, upload, message, create groups, and send friend requests. Group membership is capped at 300 by Firestore rules. Following is permitted only when the followed member has enabled Pro mode. Users can delete only their own posts/comments/files.

**Public file access:** anyone who gets a post's file URL can download it. Do not use this setup for private documents, personal information, or confidential files.

## 3. Run locally

You need Node.js and the Firebase CLI.

Install the CLI:
```bash
npm install -g firebase-tools
```

Sign in:
```bash
firebase login
```

From the project folder, connect the Firebase project:
```bash
firebase use --add
```

Choose the project you created. Then run:
```bash
firebase emulators:start
```

For a simple local preview, you can also use a local static server:
```bash
npx serve public
```
Open the local URL printed by the server. Firebase Authentication, Firestore and Storage will use your live Firebase project unless you configure the emulators in `public/app.js`.

## 4. Deploy the website

From the project folder:
```bash
firebase deploy
```

Firebase Hosting will provide a public URL similar to:
`https://YOUR-PROJECT-ID.web.app`

## 5. Before inviting the public

This is a functional starter project, not a fully moderated production social network. Before a large public launch, add:
- Abuse reporting, moderation and an admin workflow
- Rate limiting / anti-spam controls (typically with trusted backend functions)
- File type allow-listing and malware scanning
- Email verification, password reset and account deletion flows
- Pagination and scalable comment/like counts
- Firebase App Check and monitoring/budget alerts
- Privacy policy, terms of service and a copyright/takedown process

The UI currently limits a single upload to 25 MB. Firebase quotas and billing still apply. Set budget alerts in Google Cloud/Firebase and review your billing plan before opening uploads to the public.

## Project structure

```text
wechat-community/
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── firebase/
│   ├── firestore.rules
│   └── storage.rules
├── firebase.json
└── README.md
```


## Reels, chat, friends and Pro notes

- Reels are public videos and are limited to 25 MB per upload in this starter project.
- Private one-to-one messages are readable only by the two conversation participants. Group messages are readable only by group members.
- A group can contain at most 300 members. The limit is checked in the interface and enforced again by Firestore security rules. A group creator can add people from the Members list after opening that group.
- Members can send friend requests; only the recipient can accept.
- Pro mode is optional and controlled by each member. Other members see a Follow action only for Pro-mode profiles. Firestore also checks Pro mode before allowing a follow.
- Member discovery uses `publicProfiles` and does not expose account email addresses. Existing accounts receive a public profile when they next sign in.
- Deploy the updated Firestore and Storage rules before using these features.


## Email and phone sign-in

The login field accepts either an email address or an international phone number. Email accounts use a password. Phone accounts use Firebase SMS verification (OTP) and do not use a password. Enter phone numbers in E.164 format, for example `+260971234567`.

Before phone sign-in will work, open Firebase Console → Authentication → Sign-in method (or Providers), enable **Phone**, and save. Configure the project's authorized domains for the domain where the site is hosted. Firebase Phone Authentication uses a reCAPTCHA challenge and sends real SMS messages; SMS quotas, regional availability, and possible billing requirements are controlled by Firebase. For safe testing, configure Firebase test phone numbers in Authentication settings instead of repeatedly sending real SMS messages.
