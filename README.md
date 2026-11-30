# Painter

Painter is a single-page social art app. The current source includes Firebase email/password authentication and Firestore-backed profiles/posts/follows, plus an authenticated Vercel Blob upload endpoint for public images and videos.

## Deploy with Vercel

1. Import this repository into the Vercel project named `painter`.
2. In Vercel Storage, create a **public** Blob store and connect it to the `painter` project for Production and Preview. Vercel supplies the server-side Blob token as an environment variable; never paste that token into browser code or chat.
3. Deploy. The Blob upload route verifies Firebase ID tokens and restricts uploads to the signed-in user's own `users/{uid}/...` folder. Upload limit: 25 MB.
4. In Firebase Console, enable Email/Password Authentication and publish `firestore.rules` under **Cloud Firestore → Rules**.

Vercel Hobby Blob usage is limited. Check current usage and pricing before sharing the app widely. Public Blob URLs are viewable by anyone who has the URL.

## Local preview

The local preview intentionally keeps media uploads disabled. Uploads are enabled on the deployed Vercel `.vercel.app` site only after a Blob store is connected.
