import { createSign } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

type ServiceAccount = {
  projectId: string;
  clientEmail: string;
  privateKey: string;
};

export type PushPayload = {
  title: string;
  body: string;
  href?: string;
};

let cachedAccessToken: { token: string; expiresAt: number } | null = null;

function readServiceAccount(): ServiceAccount | null {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson) as {
        project_id?: string;
        client_email?: string;
        private_key?: string;
      };
      if (parsed.project_id && parsed.client_email && parsed.private_key) {
        return {
          projectId: parsed.project_id,
          clientEmail: parsed.client_email,
          privateKey: parsed.private_key.replace(/\\n/g, "\n"),
        };
      }
    } catch {
      return null;
    }
  }

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.trim();
  if (!projectId || !clientEmail || !privateKey) return null;

  return {
    projectId,
    clientEmail,
    privateKey: privateKey.replace(/\\n/g, "\n"),
  };
}

export function isPushConfigured(): boolean {
  return readServiceAccount() !== null;
}

function base64Url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

async function getGoogleAccessToken(account: ServiceAccount): Promise<string | null> {
  const now = Math.floor(Date.now() / 1000);
  if (cachedAccessToken && cachedAccessToken.expiresAt > now + 60) {
    return cachedAccessToken.token;
  }

  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64Url(
    JSON.stringify({
      iss: account.clientEmail,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );

  const unsigned = `${header}.${claim}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  const signature = base64Url(signer.sign(account.privateKey));
  const assertion = `${unsigned}.${signature}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });

  if (!res.ok) return null;
  const json = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!json.access_token) return null;

  cachedAccessToken = {
    token: json.access_token,
    expiresAt: now + (json.expires_in ?? 3600),
  };
  return json.access_token;
}

async function sendToToken(
  projectId: string,
  accessToken: string,
  deviceToken: string,
  payload: PushPayload,
): Promise<{ ok: boolean; removeToken?: boolean }> {
  const res = await fetch(
    `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/messages:send`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: {
          token: deviceToken,
          notification: {
            title: payload.title,
            body: payload.body,
          },
          data: payload.href ? { href: payload.href } : undefined,
          android: {
            priority: "high",
            notification: {
              channel_id: "default",
              sound: "default",
            },
          },
          apns: {
            payload: {
              aps: {
                sound: "default",
              },
            },
          },
        },
      }),
    },
  );

  if (res.ok) return { ok: true };

  try {
    const body = (await res.json()) as {
      error?: {
        status?: string;
        details?: Array<{ errorCode?: string }>;
      };
    };
    const errorCode = body.error?.details?.[0]?.errorCode ?? body.error?.status;
    if (errorCode === "UNREGISTERED" || errorCode === "NOT_FOUND") {
      return { ok: false, removeToken: true };
    }
  } catch {
    // Ignorar error de parseo.
  }

  return { ok: false };
}

export async function sendPushToProfiles(
  profileIds: string[],
  payload: PushPayload,
): Promise<number> {
  const uniqueIds = Array.from(new Set(profileIds.filter(Boolean)));
  if (uniqueIds.length === 0) return 0;

  const account = readServiceAccount();
  if (!account) return 0;

  try {
    const admin = createAdminClient();
    const { data: rows, error } = await admin
      .from("device_push_tokens")
      .select("token")
      .in("profile_id", uniqueIds);

    if (error || !rows || rows.length === 0) return 0;

    const accessToken = await getGoogleAccessToken(account);
    if (!accessToken) return 0;

    const staleTokens: string[] = [];
    let sent = 0;

    await Promise.all(
      rows.map(async ({ token }) => {
        const result = await sendToToken(
          account.projectId,
          accessToken,
          token,
          payload,
        );
        if (result.ok) {
          sent++;
        } else if (result.removeToken) {
          staleTokens.push(token);
        }
      }),
    );

    if (staleTokens.length > 0) {
      await admin
        .from("device_push_tokens")
        .delete()
        .in("token", staleTokens);
    }

    return sent;
  } catch {
    return 0;
  }
}

export async function sendPushToProfile(
  profileId: string,
  payload: PushPayload,
): Promise<number> {
  return sendPushToProfiles([profileId], payload);
}
