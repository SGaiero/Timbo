"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentProfile } from "@/core/auth/session";
import { businessMessage } from "@/core/errors/business-errors";
import type { FormState } from "@/core/forms/form-state";
import { err, ok, type Result } from "@/core/result/result";
import { argentinaLocalToIso } from "@/core/utils/datetime";
import { verifyMercadoPagoAccessToken } from "@/features/billing/booking-mercadopago";
import { createAdminClient, getServiceRoleKey } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const formatEnum = z.enum(["f5", "f7", "f8", "f11"]);
const surfaceEnum = z.enum(["synthetic", "natural", "hybrid", "hard"]);
const venueStatusEnum = z.enum(["draft", "active", "suspended"]);

function fail(error: unknown): FormState {
  return { status: "error", message: businessMessage(error as never) };
}

function revalidateVenue() {
  revalidatePath("/panel");
  revalidatePath("/panel/canchas");
  revalidatePath("/panel/reservas");
  revalidatePath("/panel/configuracion");
  revalidatePath("/panel/abono");
  revalidatePath("/canchas");
}

/* ------------------------------ Complejo ------------------------------ */

const createVenueSchema = z.object({
  name: z.string().trim().min(2, "Ingresá el nombre").max(80, "Máximo 80 caracteres"),
  address: z.string().trim().min(4, "Ingresá la dirección").max(160),
  cityId: z.coerce.number().int().positive("Elegí una ciudad"),
  phone: z.string().trim().max(30).optional(),
  description: z.string().trim().max(600).optional(),
});

export async function createVenue(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = createVenueSchema.safeParse({
    name: formData.get("name"),
    address: formData.get("address"),
    cityId: formData.get("cityId"),
    phone: formData.get("phone") ?? undefined,
    description: formData.get("description") ?? undefined,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Datos inválidos",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("create_venue", {
    p_name: parsed.data.name,
    p_address: parsed.data.address,
    p_city_id: parsed.data.cityId,
    ...(parsed.data.phone ? { p_phone: parsed.data.phone } : {}),
    ...(parsed.data.description ? { p_description: parsed.data.description } : {}),
  });

  if (error) return fail(error);

  revalidateVenue();
  return {
    status: "success",
    message:
      "Complejo creado. Agregá tu primera cancha y se publica solo.",
  };
}

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const ALLOWED_IMAGE_MIME = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

async function uploadVenueImage(
  supabase: Awaited<ReturnType<typeof createClient>>,
  venueId: string,
  pathPrefix: string,
  file: FormDataEntryValue | null,
): Promise<{ url?: string; error?: string }> {
  if (!(file instanceof File) || file.size === 0) return {};
  const ext = ALLOWED_IMAGE_MIME.get(file.type);
  if (!ext) {
    return { error: "Formato inválido. Usá JPG, PNG o WebP." };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { error: "La imagen no puede superar los 4 MB." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Tu sesión venció. Volvé a entrar." };

  const { data: staff } = await supabase
    .from("venue_staff")
    .select("staff_role")
    .eq("venue_id", venueId)
    .eq("profile_id", user.id)
    .maybeSingle();
  if (!staff) {
    return { error: "No tenés permiso para editar este complejo." };
  }

  const path = `${pathPrefix}-${Date.now()}.${ext}`;
  const storageClient = getServiceRoleKey() ? createAdminClient() : supabase;

  let { error: uploadError } = await storageClient.storage
    .from("venues")
    .upload(path, file, {
      contentType: file.type,
      cacheControl: "31536000",
      upsert: false,
    });

  if (
    uploadError &&
    getServiceRoleKey() &&
    uploadError.message.toLowerCase().includes("bucket")
  ) {
    await storageClient.storage.createBucket("venues", { public: true });
    const retry = await storageClient.storage
      .from("venues")
      .upload(path, file, {
        contentType: file.type,
        cacheControl: "31536000",
        upsert: false,
      });
    uploadError = retry.error;
  }

  if (uploadError) {
    return { error: businessMessage(uploadError) };
  }
  const { data } = storageClient.storage.from("venues").getPublicUrl(path);
  return { url: data.publicUrl };
}

const venueSettingsSchema = z.object({
  venueId: z.string().uuid(),
  name: z.string().trim().min(2, "Ingresá el nombre").max(80),
  address: z.string().trim().min(4, "Ingresá la dirección").max(160),
  phone: z.string().trim().max(30).optional(),
  description: z.string().trim().max(600).optional(),
  autoConfirm: z.coerce.boolean(),
  cancellationHours: z.coerce.number().int().min(0).max(168),
  depositPercent: z.coerce.number().int().min(10).max(100),
});

/**
 * Regla de negocio para publicar: al menos una cancha activa y cada cancha
 * activa necesita tarifa + grilla. La DB no lo exige porque el complejo puede
 * existir en borrador mientras se termina de cargar.
 */
async function checkVenueReady(
  supabase: Awaited<ReturnType<typeof createClient>>,
  venueId: string,
): Promise<string | null> {
  const { data: courts } = await supabase
    .from("courts")
    .select("id,name")
    .eq("venue_id", venueId)
    .eq("is_active", true);

  if (!courts || courts.length === 0) {
    return "Para publicar necesitás al menos una cancha activa.";
  }

  const courtIds = courts.map((court) => court.id);
  const [rates, availability] = await Promise.all([
    supabase.from("court_rates").select("court_id").in("court_id", courtIds),
    supabase.from("court_availability").select("court_id").in("court_id", courtIds),
  ]);

  const withRate = new Set((rates.data ?? []).map((rate) => rate.court_id));
  const withAvailability = new Set(
    (availability.data ?? []).map((slot) => slot.court_id),
  );
  const missing = courts.filter(
    (court) => !withRate.has(court.id) || !withAvailability.has(court.id),
  );

  if (missing.length > 0) {
    return `Completá tarifa y grilla horaria de: ${missing
      .map((court) => court.name)
      .join(", ")}.`;
  }

  return null;
}

async function maybeAutoPublishVenue(
  supabase: Awaited<ReturnType<typeof createClient>>,
  venueId: string,
): Promise<boolean> {
  const { data: venue } = await supabase
    .from("venues")
    .select("status")
    .eq("id", venueId)
    .maybeSingle();

  if (!venue || venue.status !== "draft") return false;

  const readiness = await checkVenueReady(supabase, venueId);
  if (readiness) return false;

  const { error } = await supabase.rpc("set_venue_visibility", {
    p_venue_id: venueId,
    p_publish: true,
  });

  return !error;
}

export async function updateVenueSettings(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = venueSettingsSchema.safeParse({
    venueId: formData.get("venueId"),
    name: formData.get("name"),
    address: formData.get("address"),
    phone: formData.get("phone") ?? undefined,
    description: formData.get("description") ?? undefined,
    autoConfirm: formData.get("autoConfirm") === "on",
    cancellationHours: formData.get("cancellationHours"),
    depositPercent: formData.get("depositPercent") ?? 100,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Datos inválidos",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { status: "error", message: "Tu sesión venció. Volvé a entrar." };
  }

  const hasServiceRole = Boolean(getServiceRoleKey());
  const db = hasServiceRole ? createAdminClient() : supabase;

  const [{ data: staff }, { data: profile }] = await Promise.all([
    db
      .from("venue_staff")
      .select("staff_role")
      .eq("venue_id", parsed.data.venueId)
      .eq("profile_id", user.id)
      .maybeSingle(),
    db
      .from("profiles")
      .select("is_admin")
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  if (!staff && !profile?.is_admin) {
    return {
      status: "error",
      message: "No tenés permiso para editar este complejo.",
    };
  }

  const rawCoverUrl = String(formData.get("coverUrl") ?? "").trim();
  let coverUrl: string | undefined =
    rawCoverUrl.startsWith("https://") || rawCoverUrl.startsWith("http://")
      ? rawCoverUrl
      : undefined;

  if (!coverUrl) {
    const coverUpload = await uploadVenueImage(
      supabase,
      parsed.data.venueId,
      `${parsed.data.venueId}/cover`,
      formData.get("cover"),
    );
    if (coverUpload.error) {
      return { status: "error", message: coverUpload.error };
    }
    coverUrl = coverUpload.url;
  }

  const { error } = await db
    .from("venues")
    .update({
      name: parsed.data.name,
      address: parsed.data.address,
      phone: parsed.data.phone ? parsed.data.phone : null,
      description: parsed.data.description ? parsed.data.description : null,
      auto_confirm: parsed.data.autoConfirm,
      cancellation_hours: parsed.data.cancellationHours,
      deposit_percent: parsed.data.depositPercent,
      ...(coverUrl ? { cover_url: coverUrl } : {}),
    })
    .eq("id", parsed.data.venueId);

  if (error) return fail(error);

  revalidateVenue();
  return { status: "success", message: "Complejo actualizado." };
}

export async function toggleVenuePublish(
  venueId: string,
  publish: boolean,
): Promise<Result<null>> {
  if (!venueId) return err("Complejo inválido.");

  const supabase = await createClient();
  if (publish) {
    const readiness = await checkVenueReady(supabase, venueId);
    if (readiness) return err(readiness);
  }

  const { error } = await supabase.rpc("set_venue_visibility", {
    p_venue_id: venueId,
    p_publish: publish,
  });

  if (error) return err(businessMessage(error));

  revalidateVenue();
  return ok(null);
}

export async function adminGrantVenueDays(
  venueId: string,
  days: number,
  amount?: number,
): Promise<Result<null>> {
  if (!venueId || !Number.isFinite(days) || days <= 0) {
    return err("Datos inválidos.");
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_grant_venue_days", {
    p_venue_id: venueId,
    p_days: Math.floor(days),
    ...(amount !== undefined ? { p_amount: amount } : {}),
  });

  if (error) return err(businessMessage(error));

  revalidatePath("/admin");
  revalidateVenue();
  return ok(null);
}

export async function adminSetVenueStatus(
  venueId: string,
  status: z.infer<typeof venueStatusEnum>,
): Promise<Result<null>> {
  const parsedStatus = venueStatusEnum.safeParse(status);
  if (!venueId || !parsedStatus.success) return err("Datos inválidos.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_venue_status", {
    p_venue_id: venueId,
    p_status: parsedStatus.data,
  });

  if (error) return err(businessMessage(error));

  revalidatePath("/admin");
  revalidateVenue();
  return ok(null);
}

export async function adminRevokeLastManualPayment(
  venueId: string,
): Promise<Result<null>> {
  if (!venueId) return err("Complejo inválido.");

  const profile = await getCurrentProfile();
  if (!profile?.isAdmin) return err("No autorizado.");
  if (!getServiceRoleKey()) {
    return err("Falta SUPABASE_SECRET_KEY en el servidor.");
  }

  const admin = createAdminClient();
  const [{ data: lastManual }, { data: venue }] = await Promise.all([ 
    admin
      .from("venue_payments")
      .select("id,days_granted")
      .eq("venue_id", venueId)
      .eq("provider", "manual")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    admin
      .from("venues")
      .select("active_until,status")
      .eq("id", venueId)
      .maybeSingle(),
  ]);

  if (!lastManual) {
    return err("No hay pagos manuales para anular en este complejo.");
  }

  const { error: deleteError } = await admin
    .from("venue_payments")
    .delete()
    .eq("id", lastManual.id);
  if (deleteError) return err(businessMessage(deleteError));

  if (venue) {
    const currentMs = venue.active_until
      ? new Date(venue.active_until).getTime()
      : 0;
    const nextMs = currentMs - lastManual.days_granted * 86_400_000;
    const stillValid = nextMs > Date.now();

    await admin
      .from("venues")
      .update({
        active_until: stillValid ? new Date(nextMs).toISOString() : null,
        ...( !stillValid && venue.status === "active" ? { status: "draft" } : {} ),
      })
      .eq("id", venueId);
  }

  revalidatePath("/admin");
  revalidateVenue();
  return ok(null);
}

function slugifyVenueName(name: string): string {
  const base = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "complejo"}-${suffix}`;
}

export async function adminApproveVenueRequest(
  userId: string,
): Promise<Result<null>> {
  if (!userId) return err("Usuario inválido.");

  const profile = await getCurrentProfile();
  if (!profile?.isAdmin) return err("No autorizado.");
  if (!getServiceRoleKey()) {
    return err("Falta SUPABASE_SERVICE_ROLE_KEY en el servidor.");
  }

  const admin = createAdminClient();
  const { data: userData, error: userError } =
    await admin.auth.admin.getUserById(userId);
  if (userError || !userData.user) {
    return err("No encontramos esa solicitud.");
  }

  const currentMeta = userData.user.user_metadata ?? {};
  const requestedVenue = currentMeta.requested_venue as
    | {
        name?: string;
        address?: string;
        cityId?: number;
        phone?: string;
      }
    | undefined;

  const { error: metaError } = await admin.auth.admin.updateUserById(userId, {
    user_metadata: {
      ...currentMeta,
      account_type: "venue",
      venue_approval: "approved",
    },
  });
  if (metaError) return err(businessMessage(metaError));

  await admin
    .from("profiles")
    .update({ account_type: "venue" })
    .eq("id", userId);

  const { data: existingStaff } = await admin
    .from("venue_staff")
    .select("venue_id")
    .eq("profile_id", userId)
    .limit(1);

  if (
    (!existingStaff || existingStaff.length === 0) &&
    requestedVenue?.name &&
    requestedVenue?.address &&
    requestedVenue?.cityId
  ) {
    const { data: createdVenue, error: venueError } = await admin
      .from("venues")
      .insert({
        name: requestedVenue.name,
        slug: slugifyVenueName(requestedVenue.name),
        address: requestedVenue.address,
        city_id: requestedVenue.cityId,
        phone: requestedVenue.phone ?? null,
        status: "draft",
      })
      .select("id")
      .single();

    if (!venueError && createdVenue) {
      await admin.from("venue_staff").insert({
        venue_id: createdVenue.id,
        profile_id: userId,
        staff_role: "owner",
      });
    }
  }

  revalidatePath("/admin");
  revalidateVenue();
  return ok(null);
}

export async function adminRejectVenueRequest(
  userId: string,
): Promise<Result<null>> {
  if (!userId) return err("Usuario inválido.");

  const profile = await getCurrentProfile();
  if (!profile?.isAdmin) return err("No autorizado.");
  if (!getServiceRoleKey()) {
    return err("Falta SUPABASE_SERVICE_ROLE_KEY en el servidor.");
  }

  const admin = createAdminClient();
  const { data: userData, error: userError } =
    await admin.auth.admin.getUserById(userId);
  if (userError || !userData.user) {
    return err("No encontramos esa solicitud.");
  }

  const currentMeta = userData.user.user_metadata ?? {};
  const { error: metaError } = await admin.auth.admin.updateUserById(userId, {
    user_metadata: {
      ...currentMeta,
      venue_approval: "rejected",
    },
  });
  if (metaError) return err(businessMessage(metaError));

  revalidatePath("/admin");
  return ok(null);
}

export async function adminDeleteUser(userId: string): Promise<Result<null>> {
  if (!userId) return err("Usuario inválido.");

  const profile = await getCurrentProfile();
  if (!profile?.isAdmin) return err("No autorizado.");
  if (userId === profile.id) {
    return err("No podés eliminar tu propia cuenta de administrador.");
  }
  if (!getServiceRoleKey()) {
    return err("Falta SUPABASE_SERVICE_ROLE_KEY en el servidor.");
  }

  const admin = createAdminClient();
  const { data: targetProfile } = await admin
    .from("profiles")
    .select("is_admin")
    .eq("id", userId)
    .maybeSingle();

  if (targetProfile?.is_admin) {
    return err("No podés eliminar otro administrador desde acá.");
  }

  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) return err(businessMessage(error));

  revalidatePath("/admin");
  revalidateVenue();
  return ok(null);
}

/* ------------------------------- Canchas ------------------------------ */

const createCourtSchema = z.object({
  venueId: z.string().uuid(),
  name: z.string().trim().min(2, "Ingresá el nombre de la cancha").max(40),
  format: formatEnum,
  surface: surfaceEnum,
  isCovered: z.coerce.boolean(),
  sortOrder: z.coerce.number().int().min(0).max(99),
  pricePerHour: z.coerce.number().min(0, "Precio inválido").max(10_000_000),
  rateWeekday: z.union([z.literal(""), z.coerce.number().int().min(0).max(6)]),
  rateStartsAt: z.string().regex(/^\d{2}:\d{2}$/, "Hora de tarifa inválida"),
  rateEndsAt: z.string().regex(/^\d{2}:\d{2}$/, "Hora de tarifa inválida"),
  availabilityWeekday: z.string().min(1, "Elegí los días de apertura"),
  opensAt: z.string().regex(/^\d{2}:\d{2}$/, "Hora de apertura inválida"),
  closesAt: z.string().regex(/^\d{2}:\d{2}$/, "Hora de cierre inválida"),
  slotMinutes: z.coerce.number().int().min(30).max(180),
});

export async function createCourt(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = createCourtSchema.safeParse({
    venueId: formData.get("venueId"),
    name: formData.get("name"),
    format: formData.get("format"),
    surface: formData.get("surface"),
    isCovered: formData.get("isCovered") === "on",
    sortOrder: formData.get("sortOrder") ?? 0,
    pricePerHour: formData.get("pricePerHour"),
    rateWeekday: formData.get("rateWeekday") ?? "",
    rateStartsAt: formData.get("rateStartsAt") ?? "00:00",
    rateEndsAt: formData.get("rateEndsAt") ?? "24:00",
    availabilityWeekday: formData.get("availabilityWeekday") ?? "all",
    opensAt: formData.get("opensAt") ?? "09:00",
    closesAt: formData.get("closesAt") ?? "23:00",
    slotMinutes: formData.get("slotMinutes") ?? 60,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Datos inválidos",
    };
  }

  if (parsed.data.rateStartsAt >= parsed.data.rateEndsAt) {
    return {
      status: "error",
      message: "La tarifa debe terminar después de empezar.",
    };
  }

  if (parsed.data.opensAt >= parsed.data.closesAt) {
    return {
      status: "error",
      message: "El horario de cierre debe ser posterior al de apertura.",
    };
  }

  const weekdays = resolveWeekdays(parsed.data.availabilityWeekday);
  if (!weekdays) {
    return { status: "error", message: "Días de apertura inválidos." };
  }

  const supabase = await createClient();
  const { data: createdCourt, error: courtError } = await supabase
    .from("courts")
    .insert({
      venue_id: parsed.data.venueId,
      name: parsed.data.name,
      format: parsed.data.format,
      surface: parsed.data.surface,
      is_covered: parsed.data.isCovered,
      sort_order: parsed.data.sortOrder,
    })
    .select("id")
    .single();

  if (courtError || !createdCourt) {
    return fail(courtError);
  }

  const { error: rateError } = await supabase.from("court_rates").insert({
    court_id: createdCourt.id,
    weekday: parsed.data.rateWeekday === "" ? null : parsed.data.rateWeekday,
    starts_at: parsed.data.rateStartsAt,
    ends_at: parsed.data.rateEndsAt,
    price_per_hour: parsed.data.pricePerHour,
  });

  if (rateError) {
    await supabase.from("courts").delete().eq("id", createdCourt.id);
    return fail(rateError);
  }

  const availabilityRows = weekdays.map((day) => ({
    court_id: createdCourt.id,
    weekday: day,
    opens_at: parsed.data.opensAt,
    closes_at: parsed.data.closesAt,
    slot_minutes: parsed.data.slotMinutes,
  }));

  const { error: availabilityError } = await supabase
    .from("court_availability")
    .insert(availabilityRows);

  if (availabilityError) {
    await supabase.from("courts").delete().eq("id", createdCourt.id);
    return fail(availabilityError);
  }

  const published = await maybeAutoPublishVenue(supabase, parsed.data.venueId);

  revalidateVenue();
  return {
    status: "success",
    message: published
      ? "Cancha creada y complejo publicado."
      : "Cancha creada con tarifa y horarios.",
  };
}

const updateCourtSchema = z.object({
  courtId: z.string().uuid(),
  name: z.string().trim().min(2, "Ingresá el nombre de la cancha").max(40),
  format: formatEnum,
  surface: surfaceEnum,
  isCovered: z.coerce.boolean(),
  sortOrder: z.coerce.number().int().min(0).max(99),
});

export async function updateCourt(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = updateCourtSchema.safeParse({
    courtId: formData.get("courtId"),
    name: formData.get("name"),
    format: formData.get("format"),
    surface: formData.get("surface"),
    isCovered: formData.get("isCovered") === "on",
    sortOrder: formData.get("sortOrder") ?? 0,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Datos inválidos",
    };
  }

  const supabase = await createClient();

  const rawPhotoUrl = String(formData.get("photoUrl") ?? "").trim();
  let photoUrl: string | undefined =
    rawPhotoUrl.startsWith("https://") || rawPhotoUrl.startsWith("http://")
      ? rawPhotoUrl
      : undefined;

  const photoEntry = formData.get("photo");
  if (!photoUrl && photoEntry instanceof File && photoEntry.size > 0) {
    const { data: courtRow } = await supabase
      .from("courts")
      .select("venue_id")
      .eq("id", parsed.data.courtId)
      .maybeSingle();

    if (!courtRow) {
      return { status: "error", message: "No encontramos esa cancha." };
    }

    const uploaded = await uploadVenueImage(
      supabase,
      courtRow.venue_id,
      `${courtRow.venue_id}/courts/${parsed.data.courtId}`,
      photoEntry,
    );
    if (uploaded.error) {
      return { status: "error", message: uploaded.error };
    }
    photoUrl = uploaded.url;
  }

  const { error } = await supabase
    .from("courts")
    .update({
      name: parsed.data.name,
      format: parsed.data.format,
      surface: parsed.data.surface,
      is_covered: parsed.data.isCovered,
      sort_order: parsed.data.sortOrder,
      ...(photoUrl ? { photo_url: photoUrl } : {}),
    })
    .eq("id", parsed.data.courtId);

  if (error) return fail(error);

  revalidateVenue();
  return { status: "success", message: "Cancha actualizada." };
}

const rateSchema = z.object({
  courtId: z.string().uuid(),
  weekday: z.union([z.literal(""), z.coerce.number().int().min(0).max(6)]),
  startsAt: z.string().regex(/^\d{2}:\d{2}$/, "Hora inválida"),
  endsAt: z.string().regex(/^\d{2}:\d{2}$/, "Hora inválida"),
  pricePerHour: z.coerce.number().min(0, "Precio inválido").max(10_000_000),
});

export async function addRate(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = rateSchema.safeParse({
    courtId: formData.get("courtId"),
    weekday: formData.get("weekday") ?? "",
    startsAt: formData.get("startsAt"),
    endsAt: formData.get("endsAt"),
    pricePerHour: formData.get("pricePerHour"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Datos inválidos",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("court_rates").insert({
    court_id: parsed.data.courtId,
    weekday: parsed.data.weekday === "" ? null : parsed.data.weekday,
    starts_at: parsed.data.startsAt,
    ends_at: parsed.data.endsAt,
    price_per_hour: parsed.data.pricePerHour,
  });

  if (error) return fail(error);

  const { data: court } = await supabase
    .from("courts")
    .select("venue_id")
    .eq("id", parsed.data.courtId)
    .maybeSingle();
  if (court?.venue_id) {
    await maybeAutoPublishVenue(supabase, court.venue_id);
  }

  revalidateVenue();
  return { status: "success", message: "Tarifa guardada." };
}

const updateRateSchema = z.object({
  rateId: z.string().uuid(),
  weekday: z.union([z.literal(""), z.coerce.number().int().min(0).max(6)]),
  startsAt: z.string().regex(/^\d{2}:\d{2}$/, "Hora inválida"),
  endsAt: z.string().regex(/^\d{2}:\d{2}$/, "Hora inválida"),
  pricePerHour: z.coerce.number().min(0, "Precio inválido").max(10_000_000),
});

export async function updateRate(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = updateRateSchema.safeParse({
    rateId: formData.get("rateId"),
    weekday: formData.get("weekday") ?? "",
    startsAt: formData.get("startsAt"),
    endsAt: formData.get("endsAt"),
    pricePerHour: formData.get("pricePerHour"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Datos inválidos",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("court_rates")
    .update({
      weekday: parsed.data.weekday === "" ? null : parsed.data.weekday,
      starts_at: parsed.data.startsAt,
      ends_at: parsed.data.endsAt,
      price_per_hour: parsed.data.pricePerHour,
    })
    .eq("id", parsed.data.rateId);

  if (error) return fail(error);

  revalidateVenue();
  return { status: "success", message: "Tarifa actualizada." };
}

const availabilitySchema = z.object({
  courtId: z.string().uuid(),
  weekday: z.string().min(1),
  opensAt: z.string().regex(/^\d{2}:\d{2}$/, "Hora inválida"),
  closesAt: z.string().regex(/^\d{2}:\d{2}$/, "Hora inválida"),
  slotMinutes: z.coerce.number().int().min(30).max(180),
});

function resolveWeekdays(value: string): number[] | null {
  if (value === "all") return [0, 1, 2, 3, 4, 5, 6];
  if (value === "weekdays") return [1, 2, 3, 4, 5];
  if (value === "weekend") return [0, 6];
  const day = Number(value);
  if (Number.isInteger(day) && day >= 0 && day <= 6) return [day];
  return null;
}

export async function addAvailability(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = availabilitySchema.safeParse({
    courtId: formData.get("courtId"),
    weekday: formData.get("weekday"),
    opensAt: formData.get("opensAt"),
    closesAt: formData.get("closesAt"),
    slotMinutes: formData.get("slotMinutes") ?? 60,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Datos inválidos",
    };
  }

  const weekdays = resolveWeekdays(parsed.data.weekday);
  if (!weekdays) {
    return { status: "error", message: "Día inválido." };
  }

  const supabase = await createClient();
  const rows = weekdays.map((day) => ({
    court_id: parsed.data.courtId,
    weekday: day,
    opens_at: parsed.data.opensAt,
    closes_at: parsed.data.closesAt,
    slot_minutes: parsed.data.slotMinutes,
  }));

  const { error } = await supabase.from("court_availability").insert(rows);

  if (error) return fail(error);

  const { data: court } = await supabase
    .from("courts")
    .select("venue_id")
    .eq("id", parsed.data.courtId)
    .maybeSingle();
  if (court?.venue_id) {
    await maybeAutoPublishVenue(supabase, court.venue_id);
  }

  revalidateVenue();
  return {
    status: "success",
    message:
      weekdays.length > 1
        ? `Se agregaron ${weekdays.length} días a la grilla.`
        : "Franja de apertura agregada.",
  };
}

const updateAvailabilitySchema = z.object({
  availabilityId: z.string().uuid(),
  weekday: z.coerce.number().int().min(0).max(6),
  opensAt: z.string().regex(/^\d{2}:\d{2}$/, "Hora inválida"),
  closesAt: z.string().regex(/^\d{2}:\d{2}$/, "Hora inválida"),
  slotMinutes: z.coerce.number().int().min(30).max(180),
});

export async function updateAvailability(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = updateAvailabilitySchema.safeParse({
    availabilityId: formData.get("availabilityId"),
    weekday: formData.get("weekday"),
    opensAt: formData.get("opensAt"),
    closesAt: formData.get("closesAt"),
    slotMinutes: formData.get("slotMinutes") ?? 60,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Datos inválidos",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("court_availability")
    .update({
      weekday: parsed.data.weekday,
      opens_at: parsed.data.opensAt,
      closes_at: parsed.data.closesAt,
      slot_minutes: parsed.data.slotMinutes,
    })
    .eq("id", parsed.data.availabilityId);

  if (error) return fail(error);

  revalidateVenue();
  return { status: "success", message: "Franja actualizada." };
}

export async function toggleCourtActive(courtId: string): Promise<Result<null>> {
  if (!courtId) return err("Cancha inválida.");

  const supabase = await createClient();
  const { data: court, error: readError } = await supabase
    .from("courts")
    .select("is_active")
    .eq("id", courtId)
    .maybeSingle();

  if (readError) return err(businessMessage(readError));
  if (!court) return err("No encontramos esa cancha.");

  const { error } = await supabase
    .from("courts")
    .update({ is_active: !court.is_active })
    .eq("id", courtId);
  if (error) return err(businessMessage(error));

  revalidateVenue();
  return ok(null);
}

export async function deleteRate(rateId: string): Promise<Result<null>> {
  if (!rateId) return err("Tarifa inválida.");
  const supabase = await createClient();
  const { error } = await supabase.from("court_rates").delete().eq("id", rateId);
  if (error) return err(businessMessage(error));
  revalidateVenue();
  return ok(null);
}

export async function deleteAvailability(
  availabilityId: string,
): Promise<Result<null>> {
  if (!availabilityId) return err("Franja inválida.");
  const supabase = await createClient();
  const { error } = await supabase
    .from("court_availability")
    .delete()
    .eq("id", availabilityId);
  if (error) return err(businessMessage(error));
  revalidateVenue();
  return ok(null);
}

/* ------------------------------- Staff -------------------------------- */

const addStaffSchema = z.object({
  venueId: z.string().uuid(),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/, "Ingresá un email válido"),
  role: z.enum(["owner", "manager"]),
});

export async function addVenueStaff(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = addStaffSchema.safeParse({
    venueId: formData.get("venueId"),
    email: formData.get("email"),
    role: formData.get("role") === "owner" ? "owner" : "manager",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Datos inválidos",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("add_venue_staff", {
    p_venue_id: parsed.data.venueId,
    p_email: parsed.data.email,
    p_role: parsed.data.role,
  });

  if (error) return fail(error);

  revalidatePath("/panel/equipo");
  revalidateVenue();
  return { status: "success", message: "Persona sumada al equipo del complejo." };
}

export async function removeVenueStaff(
  venueId: string,
  profileId: string,
): Promise<Result<null>> {
  if (!venueId || !profileId) return err("Datos inválidos.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_venue_staff", {
    p_venue_id: venueId,
    p_profile_id: profileId,
  });

  if (error) return err(businessMessage(error));

  revalidatePath("/panel/equipo");
  revalidateVenue();
  return ok(null);
}

const blackoutSchema = z.object({
  courtId: z.string().uuid(),
  startsAt: z.string().min(10),
  endsAt: z.string().min(10),
  reason: z.string().trim().max(160).optional(),
});

export async function addBlackout(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = blackoutSchema.safeParse({
    courtId: formData.get("courtId"),
    startsAt: formData.get("startsAt"),
    endsAt: formData.get("endsAt"),
    reason: formData.get("reason") ?? undefined,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Datos inválidos",
    };
  }

  const startsAt = argentinaLocalToIso(parsed.data.startsAt);
  const endsAt = argentinaLocalToIso(parsed.data.endsAt);
  if (!startsAt || !endsAt) {
    return { status: "error", message: "Fecha u hora inválida." };
  }
  if (new Date(endsAt) <= new Date(startsAt)) {
    return { status: "error", message: "El bloqueo debe terminar después de empezar." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("court_blackouts").insert({
    court_id: parsed.data.courtId,
    starts_at: startsAt,
    ends_at: endsAt,
    ...(parsed.data.reason ? { reason: parsed.data.reason } : {}),
  });

  if (error) return fail(error);

  revalidateVenue();
  return { status: "success", message: "Bloqueo agregado." };
}

export async function deleteBlackout(blackoutId: string): Promise<Result<null>> {
  if (!blackoutId) return err("Bloqueo inválido.");
  const supabase = await createClient();
  const { error } = await supabase
    .from("court_blackouts")
    .delete()
    .eq("id", blackoutId);
  if (error) return err(businessMessage(error));
  revalidateVenue();
  return ok(null);
}

/* ---------------------------- Mercado Pago ---------------------------- */

const mpTokenSchema = z.object({
  venueId: z.string().uuid(),
  accessToken: z
    .string()
    .trim()
    .min(15, "Pegá un Access Token válido de Mercado Pago")
    .max(300),
});

export async function connectVenueMercadoPagoToken(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = mpTokenSchema.safeParse({
    venueId: formData.get("venueId"),
    accessToken: formData.get("accessToken"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Datos inválidos",
    };
  }

  if (!getServiceRoleKey()) {
    return {
      status: "error",
      message: "Falta SUPABASE_SECRET_KEY en el servidor.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { status: "error", message: "Iniciá sesión para continuar." };
  }

  const { data: staff } = await supabase
    .from("venue_staff")
    .select("staff_role")
    .eq("venue_id", parsed.data.venueId)
    .eq("profile_id", user.id)
    .maybeSingle();
  if (!staff) {
    return { status: "error", message: "No tenés permisos sobre este complejo." };
  }

  const mpUser = await verifyMercadoPagoAccessToken(parsed.data.accessToken);
  if (!mpUser) {
    return {
      status: "error",
      message: "Ese Access Token no es válido o venció. Verificalo en tu panel de Mercado Pago.",
    };
  }

  const admin = createAdminClient();
  const { error: upsertError } = await admin
    .from("venue_mercadopago_accounts")
    .upsert(
      {
        venue_id: parsed.data.venueId,
        connection_type: "token",
        access_token: parsed.data.accessToken,
        refresh_token: null,
        public_key: null,
        mp_user_id: String(mpUser.id),
        mp_nickname: mpUser.nickname ?? null,
        mp_email: mpUser.email ?? null,
        expires_at: null,
      },
      { onConflict: "venue_id" },
    );

  if (upsertError) return fail(upsertError);

  const { error: venueError } = await admin
    .from("venues")
    .update({ mp_connected: true })
    .eq("id", parsed.data.venueId);
  if (venueError) return fail(venueError);

  revalidateVenue();
  return {
    status: "success",
    message: "Mercado Pago conectado. Los pagos de reservas van directo a tu cuenta.",
  };
}

export async function disconnectVenueMercadoPago(
  venueId: string,
): Promise<Result<null>> {
  if (!venueId) return err("Complejo inválido.");
  if (!getServiceRoleKey()) {
    return err("Falta SUPABASE_SECRET_KEY en el servidor.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return err("Iniciá sesión para continuar.");

  const { data: staff } = await supabase
    .from("venue_staff")
    .select("staff_role")
    .eq("venue_id", venueId)
    .eq("profile_id", user.id)
    .maybeSingle();
  if (!staff) return err("No tenés permisos sobre este complejo.");

  const admin = createAdminClient();
  const { error: deleteError } = await admin
    .from("venue_mercadopago_accounts")
    .delete()
    .eq("venue_id", venueId);
  if (deleteError) return err(businessMessage(deleteError));

  const { error: venueError } = await admin
    .from("venues")
    .update({ mp_connected: false })
    .eq("id", venueId);
  if (venueError) return err(businessMessage(venueError));

  revalidateVenue();
  return ok(null);
}
