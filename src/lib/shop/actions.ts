"use server";

/**
 * Cart and wishlist of the signed-in customer. Row level security limits every statement to the
 * caller's own rows and refuses a blocked account, whatever ids are sent.
 */
import { revalidatePath } from "next/cache";
import { isUuid } from "@/lib/admin/text";
import { getUser, isBlocked } from "@/lib/auth/session";
import { createSessionClient } from "@/lib/supabase/server";

export type ShopResult = { status: "success" | "error" | "signin"; message: string };

const SIGN_IN: ShopResult = { status: "signin", message: "Please sign in first." };
const FAILED: ShopResult = { status: "error", message: "That did not work. Please try again." };
const GONE: ShopResult = { status: "error", message: "This item is no longer available." };
const done = (message: string): ShopResult => ({ status: "success", message });

type Session = NonNullable<Awaited<ReturnType<typeof createSessionClient>>>;

async function customer(): Promise<{ db: Session; userId: string } | ShopResult> {
  const db = await createSessionClient();
  const user = await getUser();
  if (!db || !user) return SIGN_IN;
  if (await isBlocked()) return { status: "error", message: "This account is suspended." };
  return { db, userId: user.id };
}

function refresh() {
  revalidatePath("/dashboard/cart");
  revalidatePath("/dashboard/wishlist");
}

async function publishedProduct(db: Session, productId: string) {
  const { data } = await db
    .from("products")
    .select("id, stock")
    .eq("id", productId)
    .eq("status", "published")
    .maybeSingle();
  return data as { id: string; stock: number | null } | null;
}

/** Adds to what is already in the cart. */
async function putInCart(
  db: Session,
  userId: string,
  column: "product_id" | "server_id" | "service_id",
  itemId: string,
  quantity: number,
) {
  await db
    .from("carts")
    .upsert({ user_id: userId }, { onConflict: "user_id", ignoreDuplicates: true });
  const { data: cart } = await db.from("carts").select("id").eq("user_id", userId).maybeSingle();
  if (!cart) return false;

  const { data: line, error } = await db
    .from("cart_items")
    .select("id, quantity")
    .eq("cart_id", cart.id)
    .eq(column, itemId)
    .maybeSingle();
  if (error) return false;

  const result = line
    ? await db
        .from("cart_items")
        .update({ quantity: Math.min(line.quantity + quantity, 1000) })
        .eq("id", line.id)
    : await db.from("cart_items").insert({ cart_id: cart.id, [column]: itemId, quantity });
  return !result.error;
}

const validQuantity = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 1000;

export async function addToCart(productId: string, quantity: number): Promise<ShopResult> {
  if (!isUuid(productId) || !validQuantity(quantity)) return FAILED;
  const session = await customer();
  if ("status" in session) return session;

  const product = await publishedProduct(session.db, productId);
  if (!product) return GONE;
  if (product.stock === 0) return { status: "error", message: "This item is out of stock." };

  if (!(await putInCart(session.db, session.userId, "product_id", productId, quantity))) {
    return FAILED;
  }
  refresh();
  return done("Added to your cart.");
}

/** A server or service from the dashboard. Only published ones can be added. */
export async function addItemToCart(kind: "server" | "service", id: string): Promise<ShopResult> {
  if (!isUuid(id) || (kind !== "server" && kind !== "service")) return FAILED;
  const session = await customer();
  if ("status" in session) return session;

  const { data } = await session.db
    .from(`${kind}s`)
    .select("*")
    .eq("id", id)
    .eq("status", "published")
    .maybeSingle();
  if (!data) return GONE;
  if ((data as { stock?: number | null }).stock === 0) {
    return { status: "error", message: "This item is out of stock." };
  }

  if (!(await putInCart(session.db, session.userId, `${kind}_id`, id, 1))) return FAILED;
  refresh();
  return done("Added to your cart.");
}

export async function saveToWishlist(productId: string): Promise<ShopResult> {
  if (!isUuid(productId)) return FAILED;
  const session = await customer();
  if ("status" in session) return session;
  if (!(await publishedProduct(session.db, productId))) return GONE;

  const { error } = await session.db.from("wishlist_items").insert({ product_id: productId });
  // 23505: it is already saved.
  if (error && error.code !== "23505") return FAILED;
  refresh();
  return done(error ? "Already in your wishlist." : "Saved to your wishlist.");
}

/** A server or service saved for later. Only published ones can be saved. */
export async function saveItemToWishlist(
  kind: "server" | "service",
  id: string,
): Promise<ShopResult> {
  if (!isUuid(id) || (kind !== "server" && kind !== "service")) return FAILED;
  const session = await customer();
  if ("status" in session) return session;
  const { data } = await session.db
    .from(`${kind}s`)
    .select("id")
    .eq("id", id)
    .eq("status", "published")
    .maybeSingle();
  if (!data) return GONE;

  const list = session.db.from("wishlist_items");
  const { error } = await (kind === "server"
    ? list.insert({ server_id: id })
    : list.insert({ service_id: id }));
  if (error && error.code !== "23505") return FAILED;
  refresh();
  return done(error ? "Already in your wishlist." : "Saved to your wishlist.");
}

export async function setCartQuantity(lineId: string, quantity: number): Promise<ShopResult> {
  if (!isUuid(lineId) || !validQuantity(quantity)) return FAILED;
  const session = await customer();
  if ("status" in session) return session;
  const { data, error } = await session.db
    .from("cart_items")
    .update({ quantity })
    .eq("id", lineId)
    .select("id");
  if (error || !data?.length) return FAILED;
  refresh();
  return done("Quantity updated.");
}

export async function removeCartLine(lineId: string): Promise<ShopResult> {
  if (!isUuid(lineId)) return FAILED;
  const session = await customer();
  if ("status" in session) return session;
  const { error } = await session.db.from("cart_items").delete().eq("id", lineId);
  if (error) return FAILED;
  refresh();
  return done("Removed from your cart.");
}

export async function removeWish(wishId: string): Promise<ShopResult> {
  if (!isUuid(wishId)) return FAILED;
  const session = await customer();
  if ("status" in session) return session;
  const { error } = await session.db.from("wishlist_items").delete().eq("id", wishId);
  if (error) return FAILED;
  refresh();
  return done("Removed from your wishlist.");
}

export async function moveToCart(wishId: string): Promise<ShopResult> {
  if (!isUuid(wishId)) return FAILED;
  const session = await customer();
  if ("status" in session) return session;
  const { data: wish } = await session.db
    .from("wishlist_items")
    .select("product_id, server_id, service_id, products(stock), servers(stock)")
    .eq("id", wishId)
    .eq("user_id", session.userId)
    .maybeSingle();
  if (!wish) return GONE;
  const { products, servers } = wish as unknown as {
    products: { stock: number | null } | null;
    servers: { stock: number | null } | null;
  };
  if ((products ?? servers)?.stock === 0) {
    return { status: "error", message: "This item is out of stock." };
  }

  const column = wish.product_id ? "product_id" : wish.server_id ? "server_id" : "service_id";
  if (!(await putInCart(session.db, session.userId, column, wish[column] as string, 1))) {
    return FAILED;
  }
  await session.db.from("wishlist_items").delete().eq("id", wishId);
  refresh();
  return done("Moved to your cart.");
}
