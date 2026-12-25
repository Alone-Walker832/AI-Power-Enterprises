/** Ends the session of a blocked account. Anyone else who follows this link stays signed in. */
import { NextResponse, type NextRequest } from "next/server";
import { isBlocked } from "@/lib/auth/session";
import { createSessionClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const to = (path: string) => NextResponse.redirect(new URL(path, request.url));
  if (!(await isBlocked())) return to("/dashboard");
  const supabase = await createSessionClient();
  await supabase?.auth.signOut({ scope: "local" });
  return to("/login?error=blocked");
}
