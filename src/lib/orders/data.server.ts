import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { OrderStatus, PaymentMethod } from "@/lib/admin/order-status";
import { ORDER_NUMBER } from "./shared";

/**
 * A signed-in customer's own cart and orders. Row level security already limits every read; the
 * user id is filtered too, so an administrator sees only their own here.
 */

export type CartLine = {
  id: string;
  quantity: number;
  kind: "product" | "server" | "service";
  name: string;
  /** Null when the item is no longer on sale. */
  href: string | null;
  /** Null when stock is not counted. */
  stock: number | null;
};

type Named = { slug: string; stock?: number | null };
type CartRow = {
  id: string;
  quantity: number;
  product_id: string | null;
  server_id: string | null;
  products: (Named & { name: string }) | null;
  servers: (Named & { model: string }) | null;
  services: (Named & { title: string }) | null;
};

export async function getCartLines(db: SupabaseClient, userId: string): Promise<CartLine[]> {
  const { data, error } = await db
    .from("cart_items")
    .select(
      "id, quantity, product_id, server_id, carts!inner(user_id), products(name, slug, stock), servers(model, slug, stock), services(title, slug)",
    )
    .eq("carts.user_id", userId)
    .order("created_at");
  if (error) throw new Error("The cart could not be read.");

  return ((data ?? []) as unknown as CartRow[]).map((row) => {
    const kind = row.product_id ? "product" : row.server_id ? "server" : "service";
    const item = row.products ?? row.servers ?? row.services;
    const name = row.products?.name ?? row.servers?.model ?? row.services?.title;
    return {
      id: row.id,
      quantity: row.quantity,
      kind,
      name: name ?? "No longer available",
      href: item ? `/${kind}s/${item.slug}` : null,
      stock: item?.stock ?? null,
    };
  });
}

/** A line that cannot be ordered as it stands, and why. */
export function lineProblem(line: CartLine): string | null {
  if (!line.href) return "No longer available. Remove it to continue.";
  if (line.stock !== null && line.quantity > line.stock) {
    return line.stock === 0
      ? "Out of stock. Remove it to continue."
      : `Only ${line.stock} in stock. Lower the quantity to continue.`;
  }
  return null;
}

export type OrderItem = {
  id: string;
  name: string;
  item_type: "product" | "server" | "service";
  quantity: number;
};

export type Order = {
  id: string;
  order_number: string;
  status: OrderStatus;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  company: string | null;
  shipping_address: { address?: string; city?: string } | null;
  customer_note: string | null;
  agreed_amount: number | string | null;
  currency: string;
  payment_method: PaymentMethod | null;
  created_at: string;
};

const ORDER_COLUMNS =
  "id, order_number, status, contact_name, contact_email, contact_phone, company, shipping_address, customer_note, agreed_amount, currency, payment_method, created_at";

/** Null for a number that is not this customer's, so one order cannot be told from none. */
export async function getOrder(db: SupabaseClient, userId: string, orderNumber: string) {
  if (!ORDER_NUMBER.test(orderNumber)) return null;
  const { data: order, error } = await db
    .from("orders")
    .select(ORDER_COLUMNS)
    .eq("order_number", orderNumber)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error("The order could not be read.");
  if (!order) return null;

  const [items, history] = await Promise.all([
    db
      .from("order_items")
      .select("id, name, item_type, quantity")
      .eq("order_id", order.id)
      .order("created_at")
      .order("name"),
    db
      .from("order_status_history")
      .select("id, to_status, created_at")
      .eq("order_id", order.id)
      .order("created_at"),
  ]);
  if (items.error || history.error) throw new Error("The order could not be read.");

  return {
    order: order as unknown as Order,
    items: (items.data ?? []) as unknown as OrderItem[],
    history: (history.data ?? []) as unknown as {
      id: string;
      to_status: OrderStatus;
      created_at: string;
    }[],
  };
}

export type OrderSummary = {
  id: string;
  order_number: string;
  status: OrderStatus;
  created_at: string;
  count: number;
  agreed_amount: number | string | null;
  currency: string;
};

export async function listOrders(
  db: SupabaseClient,
  userId: string,
  limit = 100,
  status?: OrderStatus,
) {
  let query = db
    .from("orders")
    .select("id, order_number, status, created_at, agreed_amount, currency, order_items(quantity)")
    .eq("user_id", userId);
  if (status) query = query.eq("status", status);
  const { data, error } = await query.order("created_at", { ascending: false }).limit(limit);
  if (error) throw new Error("Your orders could not be read.");
  return (data ?? []).map((row): OrderSummary => ({
    id: row.id,
    order_number: row.order_number,
    status: row.status,
    created_at: row.created_at,
    agreed_amount: row.agreed_amount,
    currency: row.currency,
    count: ((row.order_items ?? []) as { quantity: number }[]).reduce(
      (total, item) => total + item.quantity,
      0,
    ),
  }));
}
