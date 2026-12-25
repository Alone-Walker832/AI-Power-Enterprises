import type { ReactNode } from "react";
import { AuthShell } from "@/components/auth/auth-shell";

/** The sign-in steps: a quiet screen without the dashboard around it. */
export default function Layout({ children }: { children: ReactNode }) {
  return <AuthShell variant="console">{children}</AuthShell>;
}
