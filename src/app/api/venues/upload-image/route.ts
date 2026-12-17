import { NextResponse } from "next/server";
import { createAdminClient, getServiceRoleKey } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ALLOWED_MIME = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/jpg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

function guessExtension(file: File): { ext: string; contentType: string } | null {
  const fromMime = ALLOWED_MIME.get(file.type.toLowerCase());
  if (fromMime) {
    return {
      ext: fromMime,
      contentType: file.type === "image/jpg" ? "image/jpeg" : file.type,
    };
  }
  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg")) {
    return { ext: "jpg", contentType: "image/jpeg" };
  }
  if (lowerName.endsWith(".png")) {
    return { ext: "png", contentType: "image/png" };
  }
  if (lowerName.endsWith(".webp")) {
    return { ext: "webp", contentType: "webp" };
  }
  return null;
}

async function authorizeVenueAccess(venueId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: NextResponse.json(
        { ok: false, error: "Tu sesión venció. Volvé a entrar." },
        { status: 401 },
      ),
    };
  }

  const hasServiceRole = Boolean(getServiceRoleKey());
  const authClient = hasServiceRole ? createAdminClient() : supabase;

  const [{ data: staff }, { data: profile }] = await Promise.all([
    authClient
      .from("venue_staff")
      .select("staff_role")
      .eq("venue_id", venueId)
      .eq("profile_id", user.id)
      .maybeSingle(),
    authClient
      .from("profiles")
      .select("is_admin")
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  if (!staff && !profile?.is_admin) {
    return {
      error: NextResponse.json(
        { ok: false, error: "No tenés permiso para editar fotos de este complejo." },
        { status: 403 },
      ),
    };
  }

  return { authClient, hasServiceRole };
}

function extractStoragePathFromPublicUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const marker = "/storage/v1/object/public/venues/";
    const idx = parsed.pathname.indexOf(marker);
    if (idx === -1) return null;
    return decodeURIComponent(parsed.pathname.slice(idx + marker.length));
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const venueId = String(formData.get("venueId") ?? "").trim();
    const courtId = String(formData.get("courtId") ?? "").trim();
    const kind = String(formData.get("kind") ?? "").trim();
    const file = formData.get("file");

    if (!venueId) {
      return NextResponse.json(
        { ok: false, error: "Falta el complejo." },
        { status: 400 },
      );
    }

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { ok: false, error: "No recibimos ninguna imagen." },
        { status: 400 },
      );
    }

    if (file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { ok: false, error: "La imagen no puede superar los 8 MB." },
        { status: 400 },
      );
    }

    const detected = guessExtension(file);
    if (!detected) {
      return NextResponse.json(
        { ok: false, error: "Formato inválido. Usá JPG, PNG o WebP." },
        { status: 400 },
      );
    }

    const auth = await authorizeVenueAccess(venueId);
    if ("error" in auth) return auth.error;
    const { authClient, hasServiceRole } = auth;

    let path: string;
    if (kind === "gallery") {
      const rand = Math.random().toString(36).slice(2, 8);
      path = `${venueId}/gallery/${Date.now()}-${rand}.${detected.ext}`;
    } else if (courtId) {
      path = `${venueId}/courts/${courtId}-${Date.now()}.${detected.ext}`;
    } else {
      path = `${venueId}/cover-${Date.now()}.${detected.ext}`;
    }

    const bytes = new Uint8Array(await file.arrayBuffer());

    let { error: uploadError } = await authClient.storage
      .from("venues")
      .upload(path, bytes, {
        contentType: detected.contentType,
        cacheControl: "31536000",
        upsert: false,
      });

    if (
      uploadError &&
      hasServiceRole &&
      uploadError.message.toLowerCase().includes("bucket")
    ) {
      await authClient.storage.createBucket("venues", { public: true });
      const retry = await authClient.storage
        .from("venues")
        .upload(path, bytes, {
          contentType: detected.contentType,
          cacheControl: "31536000",
          upsert: false,
        });
      uploadError = retry.error;
    }

    if (uploadError) {
      return NextResponse.json(
        { ok: false, error: uploadError.message || "No pudimos subir la foto." },
        { status: 500 },
      );
    }

    const { data } = authClient.storage.from("venues").getPublicUrl(path);
    return NextResponse.json({ ok: true, url: data.publicUrl, path });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "No pudimos subir la foto.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      venueId?: string;
      url?: string;
    } | null;

    const venueId = String(body?.venueId ?? "").trim();
    const url = String(body?.url ?? "").trim();

    if (!venueId || !url) {
      return NextResponse.json(
        { ok: false, error: "Datos incompletos." },
        { status: 400 },
      );
    }

    const storagePath = extractStoragePathFromPublicUrl(url);
    if (!storagePath || !storagePath.startsWith(`${venueId}/gallery/`)) {
      return NextResponse.json(
        { ok: false, error: "Foto inválida." },
        { status: 400 },
      );
    }

    const auth = await authorizeVenueAccess(venueId);
    if ("error" in auth) return auth.error;

    const { error } = await auth.authClient.storage
      .from("venues")
      .remove([storagePath]);

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message || "No pudimos eliminar la foto." },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "No pudimos eliminar la foto.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
