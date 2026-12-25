import { Newspaper } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { PostSummary } from "@/lib/public-data";

const DATE = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "Asia/Karachi" });
export const postDate = (iso: string) => DATE.format(new Date(iso));

export function PostCard({
  post,
  heading: Heading = "h2",
}: {
  post: PostSummary;
  heading?: "h2" | "h3";
}) {
  return (
    <article className="card-lift group relative flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card">
      <div className="relative aspect-[16/9] bg-gradient-to-br from-muted to-accent/40">
        {post.cover ? (
          <Image
            src={post.cover.src}
            alt={post.cover.alt}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 400px"
            className="object-cover"
          />
        ) : (
          <Newspaper
            className="absolute top-1/2 left-1/2 size-10 -translate-x-1/2 -translate-y-1/2 text-muted-foreground/50"
            aria-hidden="true"
          />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="text-xs text-muted-foreground">
          <time dateTime={post.publishedAt}>{postDate(post.publishedAt)}</time>
          {post.category && ` / ${post.category.name}`}
        </p>
        <Heading className="font-display text-lg leading-snug font-bold text-balance">
          <Link
            href={`/blog/${post.slug}`}
            className="after:absolute after:inset-0 group-hover:text-primary"
          >
            {post.title}
          </Link>
        </Heading>
        {post.excerpt && (
          <p className="line-clamp-3 text-sm text-muted-foreground">{post.excerpt}</p>
        )}
      </div>
    </article>
  );
}
