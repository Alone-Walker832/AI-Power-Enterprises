/** Returns from an email link or Google: exchanges the one-time code for a session. */
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_OPTIONS } from "@/lib/auth/config";
import { RECOVERY_COOKIE } from "@/lib/auth/recovery-cookie";
import { safeNextPath } from "@/lib/auth/redirects";
import { createSessionClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));
  const to = (path: string) => NextResponse.redirect(new URL(path, request.url));

  if (searchParams.get("error_code") === "user_banned") return to("/login?error=blocked");

  const supabase = await createSessionClient();
  if (!supabase || !code) return to("/login?error=link");
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return to("/login?error=link");

  const response = to(next);
  if (next === "/reset-password") {
    response.cookies.set(RECOVERY_COOKIE, "1", { ...SESSION_COOKIE_OPTIONS, maxAge: 900 });
  }
  return response;
}
