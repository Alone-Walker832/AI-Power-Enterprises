"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import {
  addressSchema,
  fieldErrors,
  formText,
  profileSchema,
  type FormState,
} from "@/lib/auth/schemas";

const SAVE_FAILED = "We could not save your changes. Please try again.";

const textFields = <K extends string>(data: FormData, names: readonly K[]) =>
  Object.fromEntries(names.map((name) => [name, formText(data, name)])) as Record<K, string>;

const nullable = (value: string) => value || null;

export async function updateProfile(_: FormState, data: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser("/dashboard/profile");
  const values = textFields(data, ["full_name", "company", "phone"]);
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error), values };

  const { full_name, company, phone } = parsed.data;
  // Row level security limits this to the caller's own row whatever id is sent.
  const { error } = await supabase
    .from("profiles")
    .update({ full_name, company: nullable(company), phone: nullable(phone) })
    .eq("id", user.id);
  if (error) return { status: "error", message: SAVE_FAILED, values };

  revalidatePath("/dashboard", "layout");
  return { status: "success", message: "Profile saved.", values };
}

export async function saveAddress(_: FormState, data: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser("/dashboard/profile");
  const values = textFields(data, [
    "full_name",
    "phone",
    "line1",
    "line2",
    "city",
    "region",
    "postal_code",
  ]);
  const parsed = addressSchema.safeParse(values);
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error), values };

  const address = {
    ...parsed.data,
    line2: nullable(parsed.data.line2),
    region: nullable(parsed.data.region),
    postal_code: nullable(parsed.data.postal_code),
    is_default: true,
    user_id: user.id,
  };
  const { data: current, error: readError } = await supabase
    .from("addresses")
    .select("id")
    .eq("user_id", user.id)
    .eq("is_default", true)
    .limit(1)
    .maybeSingle();
  if (readError) return { status: "error", message: SAVE_FAILED, values };

  const { error } = current
    ? await supabase.from("addresses").update(address).eq("id", current.id)
    : await supabase.from("addresses").insert(address);
  if (error) return { status: "error", message: SAVE_FAILED, values };

  revalidatePath("/dashboard/profile");
  return { status: "success", message: "Address saved.", values };
}
