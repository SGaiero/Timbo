/**
 * Autoriza los jobs. Vercel Cron manda `Authorization: Bearer $CRON_SECRET`
 * cuando la variable existe. En desarrollo se permite sin secreto para poder
 * probar con curl; en producción, sin secreto no corre.
 */
export function isCronAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();

  if (!secret) {
    return process.env.NODE_ENV !== "production";
  }

  const authorization = request.headers.get("authorization") ?? "";
  const custom = request.headers.get("x-cron-secret") ?? "";

  return authorization === `Bearer ${secret}` || custom === secret;
}
