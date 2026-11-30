import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const FIREBASE_PROJECT_ID = 'painter-a91a3';
const firebaseKeys = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
);

async function verifyFirebaseIdToken(idToken: string): Promise<string> {
  const { payload } = await jwtVerify(idToken, firebaseKeys, {
    issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
    audience: FIREBASE_PROJECT_ID,
  });
  if (typeof payload.sub !== 'string' || !payload.sub) {
    throw new Error('Invalid Firebase user token');
  }
  return payload.sub;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // The browser checks this non-secret status before showing media upload controls.
  if (req.method === 'GET') {
    return res.status(200).json({ ready: Boolean(process.env.BLOB_READ_WRITE_TOKEN) });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const body = req.body as HandleUploadBody;
    const result = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        let idToken = '';
        try {
          idToken = JSON.parse(clientPayload || '{}').idToken || '';
        } catch {
          throw new Error('Invalid upload authentication');
        }
        if (!idToken) throw new Error('Please sign in before uploading');

        // Verify Firebase's signed ID token; never trust a user ID sent by the browser.
        const uid = await verifyFirebaseIdToken(idToken);
        const safePrefix = `users/${uid}/`;
        if (!pathname.startsWith(safePrefix) || pathname.includes('..')) {
          throw new Error('You may only upload files to your own Painter account');
        }

        return {
          addRandomSuffix: true,
          allowedContentTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/quicktime'],
          maximumSizeInBytes: 25 * 1024 * 1024,
          tokenPayload: JSON.stringify({ uid }),
        };
      },
    });
    return res.status(200).json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Upload failed';
    return res.status(400).json({ error: message });
  }
}
