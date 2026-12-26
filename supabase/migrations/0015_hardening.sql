-- Indexes on the foreign keys that had none. Supabase's performance advisor reports each of them:
-- without an index, removing or changing a referenced row reads the whole referring table, and so
-- does looking rows up by it. No table, policy, function or row is changed.
create index if not exists blog_posts_author_id_idx on public.blog_posts (author_id);
create index if not exists blog_posts_category_id_idx on public.blog_posts (category_id);
create index if not exists categories_parent_id_idx on public.categories (parent_id);

create index if not exists cart_items_product_id_idx on public.cart_items (product_id);
create index if not exists cart_items_server_id_idx on public.cart_items (server_id);
create index if not exists cart_items_service_id_idx on public.cart_items (service_id);
create index if not exists wishlist_items_product_id_idx on public.wishlist_items (product_id);
create index if not exists wishlist_items_server_id_idx on public.wishlist_items (server_id);
create index if not exists wishlist_items_service_id_idx on public.wishlist_items (service_id);

create index if not exists orders_coupon_id_idx on public.orders (coupon_id);
create index if not exists order_items_product_id_idx on public.order_items (product_id);
create index if not exists order_items_server_id_idx on public.order_items (server_id);
create index if not exists order_items_service_id_idx on public.order_items (service_id);
create index if not exists order_status_history_changed_by_idx
  on public.order_status_history (changed_by);
create index if not exists order_amount_history_changed_by_idx
  on public.order_amount_history (changed_by);
create index if not exists order_internal_notes_author_id_idx
  on public.order_internal_notes (author_id);
create index if not exists order_payment_records_recorded_by_idx
  on public.order_payment_records (recorded_by);
create index if not exists invoice_status_history_changed_by_idx
  on public.invoice_status_history (changed_by);
create index if not exists stock_movements_created_by_idx on public.stock_movements (created_by);

create index if not exists notifications_license_id_idx on public.notifications (license_id);
create index if not exists notifications_ticket_id_idx on public.notifications (ticket_id);
create index if not exists ticket_replies_author_id_idx on public.ticket_replies (author_id);
