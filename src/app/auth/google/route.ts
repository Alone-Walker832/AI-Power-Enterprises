import { NextResponse, type NextRequest } from "next/server";
import { requestOrigin } from "@/lib/auth/origin";
import { isGoogleEnabled } from "@/lib/auth/providers";
import { safeNextPath } from "@/lib/auth/redirects";
import { createSessionClient } from "@/lib/supabase/server";

/** Starts Google sign-in. Supabase creates the account on first use, as a customer. */
export async function GET(request: NextRequest) {
  const supabase = (await isGoogleEnabled()) ? await createSessionClient() : null;
  const result = await supabase?.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${await requestOrigin()}/auth/callback?next=${encodeURIComponent(
        safeNextPath(request.nextUrl.searchParams.get("next")),
      )}`,
      skipBrowserRedirect: true,
    },
  });
  return NextResponse.redirect(new URL(result?.data.url ?? "/login?error=google", request.url));
}
