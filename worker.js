// ═══════════════════════════════════════════════
//  Cloudflare Worker — FCM Push Sender
//  Деплой: https://workers.cloudflare.com
// ═══════════════════════════════════════════════

const FCM_PROJECT_ID = "family-chat-lipkins";
const CLIENT_EMAIL   = "firebase-adminsdk-fbsvc@family-chat-lipkins.iam.gserviceaccount.com";
const PRIVATE_KEY    = `-----BEGIN PRIVATE KEY-----
MIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQDlrnG2TK8JcqaD
p9nQCyg0RT3Ydg16eTVVqfnpE4sZJsKknwOtXTxNaC0pGUAPIMunp/PnFWaoeQnh
2n5oT6Th440/G277ICa5Y15T9Xx48R2YV2qoPWXP0baghL0N23tnRCENBfn6SIax
kn9IpgPttajoCliMm5DluZ9oy0jMIcK2gkKwILctOqDYFz60LdZp7nA1pp5cGS6A
vWKPzGn2VB1q5WfcwTwKdixptd23aRTkO2AC5x152bp0RgZFBIArkB+HmwndIqeE
ssaZ85dII9v7z+tYLnXuXNKYcSsHS7DwVEKob0hRr8me7qiTGSaBzgwemyIpsYt8
cZKlefxBAgMBAAECggEABG0QEhODDv33hqjMz3pw5VBNRgyBANJw9uw43ZHhF78R
t/2ReFKIN4n8Ts2xWJPzoLuMPXCB4y677u8t3uw5UO9jONYE6uVzzEBFiygl+dL+
/0EgqXUkxF8LSNIYrjmZH0RmlPs/wIqLv+8YW/8eVcMZqhO4S54G1N/MGjH1U+us
RUUGPMSQqCZVuw1AJNClliMe76L47/xV6Ezb7sUJZkfWv7DJH5UX/H49aFwUsEd3
G63Ehmj8ogbd9li7H2Cb2Xs3ADwMDZ8cZq6SUQKdtsoWkQUfGxoPKpvP5yRdVXB6
3Lo4zG9SrZ3u32AYeoAbo2AgAwQZLrQNySb2BRDizQKBgQD/w9qmsp9RmUnDPPGv
47qKnfz5XtBdDdVoWUfaGkfzFCMJxPhj44syRvzM9wEBifQAMyF/a4oj2xDl2JAU
thoZ7VyEp5kM/BE5TfbGTCzOafCNuKyvALedFm7U6KZ0FvD5lg7/9cuKaPTfaN+d
yaTmtA6Pplq302Shw0RmM0qZBQKBgQDl5HTL40LpRqTtEYN43//xYhbH63sSxsS3
YToPMr/Fp5y5Z42c37Xuah6hshaJkdmLUBTAYDDtubXliqCddtkfmUmnHXw+yrQU
gguDQHZZgCJxW+n/IUqi/b0RrenNDn5uvfe4cBgFaKGuIYY+4S/Xg+BHnpdemn8m
//0l9DkLDQKBgQCF3f8NjSRyUycWd0mQ5EL41qRX6VZpvhna2hAPif3qrrmAHYZc
0fZDRICAzy/JnGkHybtYs/LDvZ9kjisri/yxYVkxXX9wGmbxdWsaczhoeW6c3vIT
Tu7L27f63CJzVKagG/iR5Ba6xSCV5pBUR/x1e/y7FzkYSh67xDaCv4nl+QKBgQDh
esSPoZRkJtTmbJINwW5QO4vqg+1PikMxNZxzgawUWgRe2NFNtyHC+LSYlYqDXdkI
SgBAe1giIk7lF6XXK9Vjp75UuZe+IqSjpLVUA6rQt9uQYb1NbkK9QK/roi8532hk
h9BrRw5YZ7qEhv8bt1RsRj15IXSH5nKmNtf9HN/CFQKBgGyhAM9i45YHa5r7hCxh
e7Bx8zcjgJHOrRK2DVyEWJrQef7sD4DRDzn8OX5CX2k4oEX4RUL4S9OgChOCxOiG
X6efXprNCI/T63hFG0PKZwqrwXgLZMo3FkW5lqpqMkJ/k43deWdPWfVHU5/pSQYV
uQx6UxmdfYm/U0SuUZHvNFks
-----END PRIVATE KEY-----`;

// ─── helpers ───────────────────────────────────

function b64url(str) {
  return btoa(str).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function pemToBuffer(pem) {
  const b64 = pem.replace(/-----[^-]+-----/g, '').replace(/\s/g, '');
  const bin = atob(b64);
  const buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return buf.buffer;
}

async function getAccessToken() {
  const now = Math.floor(Date.now() / 1000);
  const header  = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = b64url(JSON.stringify({
    iss:   CLIENT_EMAIL,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud:   'https://oauth2.googleapis.com/token',
    iat:   now,
    exp:   now + 3600,
  }));

  const sigInput = `${header}.${payload}`;
  const key = await crypto.subtle.importKey(
    'pkcs8', pemToBuffer(PRIVATE_KEY),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false, ['sign']
  );
  const sig = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5', key,
    new TextEncoder().encode(sigInput)
  );
  const sigB64 = btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

  const jwt = `${sigInput}.${sigB64}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${jwt}`
  });
  const data = await res.json();
  return data.access_token;
}

async function sendFCM(token, title, body, accessToken) {
  const res = await fetch(
    `https://fcm.googleapis.com/v1/projects/${FCM_PROJECT_ID}/messages:send`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: {
          token,
          notification: { title, body },
          webpush: {
            notification: {
              title,
              body,
              icon: 'https://em-content.zobj.net/source/google/387/speech-balloon_1f4ac.png',
              badge: 'https://em-content.zobj.net/source/google/387/speech-balloon_1f4ac.png',
              vibrate: [200, 100, 200],
            },
            fcm_options: { link: '/' }
          }
        }
      })
    }
  );
  return res.ok;
}

// ─── main handler ──────────────────────────────

export default {
  async fetch(request) {
    // CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST',
          'Access-Control-Allow-Headers': 'Content-Type',
        }
      });
    }

    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return new Response('Bad JSON', { status: 400 });
    }

    const { tokens, senderName, text } = body;
    if (!tokens?.length || !senderName || !text) {
      return new Response('Missing fields', { status: 400 });
    }

    try {
      const accessToken = await getAccessToken();
      const results = await Promise.allSettled(
        tokens.map(t => sendFCM(t, senderName, text, accessToken))
      );
      const sent = results.filter(r => r.status === 'fulfilled' && r.value).length;
      return new Response(JSON.stringify({ sent, total: tokens.length }), {
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        }
      });
    } catch (e) {
      return new Response(JSON.stringify({ error: e.message }), {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        }
      });
    }
  }
};
