/** What a dashboard action returns. Safe to import from browser code. */
export interface ActionResult {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: Partial<Record<string, string>>;
}

export const IDLE_RESULT: ActionResult = { status: "idle" };

export const done = (message: string): ActionResult => ({ status: "success", message });
export const failed = (message: string, errors?: ActionResult["errors"]): ActionResult => ({
  status: "error",
  message,
  ...(errors && { errors }),
});

/** Messages a redirect may ask a page to show. A code, never free text from the address bar. */
export const NOTICES = {
  created: "Created.",
  deleted: "Deleted.",
} as const;

export type NoticeCode = keyof typeof NOTICES;
