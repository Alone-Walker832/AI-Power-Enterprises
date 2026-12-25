"use server";

/**
 * Orders as the customer acts on them. Only contact details and a payment method are ever taken
 * from the request: items come from the saved cart, and the database sets number, status and amount.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fieldErrors, formText, type FormState } from "@/lib/auth/schemas";
import { requireUser } from "@/lib/auth/session";
import { checkoutSchema, CHECKOUT_FIELDS } from "./schema";
import { CUSTOMER_CANCELLABLE, ORDER_NUMBER, placeOrderError } from "./shared";

export type OrderActionResult = { status: "success" | "error"; message: string };

export async function placeOrder(_: FormState, data: FormData): Promise<FormState> {
  const { supabase } = await requireUser("/dashboard/checkout");
  const values = Object.fromEntries(CHECKOUT_FIELDS.map((name) => [name, formText(data, name)]));
  const parsed = checkoutSchema.safeParse(values);
  if (!parsed.success) return { status: "error", errors: fieldErrors(parsed.error), values };

  const order = parsed.data;
  const { data: number, error } = await supabase.rpc("place_order", {
    p_name: order.name,
    p_email: order.email,
    p_phone: order.phone,
    p_company: order.company,
    p_address: order.address,
    p_city: order.city,
    p_note: order.note,
    p_payment_method: order.payment_method,
  });
  if (error || typeof number !== "string") {
    return { status: "error", message: placeOrderError(error?.message ?? ""), values };
  }

  revalidatePath("/dashboard", "layout");
  redirect(`/dashboard/orders/${number}?placed=1`);
}

export async function cancelOrder(orderNumber: string): Promise<OrderActionResult> {
  const { supabase, user } = await requireUser("/dashboard/orders");
  if (!ORDER_NUMBER.test(orderNumber)) {
    return { status: "error", message: "That order was not found." };
  }
  const { data, error } = await supabase
    .from("orders")
    .update({ status: "cancelled" })
    .eq("order_number", orderNumber)
    .eq("user_id", user.id)
    .in("status", [...CUSTOMER_CANCELLABLE])
    .select("id");
  revalidatePath("/dashboard", "layout");
  if (error || !data?.length) {
    return {
      status: "error",
      message: "This order can no longer be cancelled here. Please contact our team.",
    };
  }
  return { status: "success", message: "Order cancelled." };
}

export async function clearCart(): Promise<OrderActionResult> {
  const { supabase, user } = await requireUser("/dashboard/cart");
  const { data: cart } = await supabase
    .from("carts")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!cart) return { status: "success", message: "Your cart is empty." };
  const { error } = await supabase.from("cart_items").delete().eq("cart_id", cart.id);
  if (error) return { status: "error", message: "That did not work. Please try again." };
  revalidatePath("/dashboard", "layout");
  return { status: "success", message: "Cart cleared." };
}

export async function markUpdatesRead(): Promise<void> {
  const { supabase, user } = await requireUser();
  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);
  revalidatePath("/dashboard");
}
