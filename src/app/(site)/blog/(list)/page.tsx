import type { Metadata } from "next";
import { Newspaper } from "lucide-react";
import { PostCard } from "@/components/blog/post-card";
import { EmptyState } from "@/components/content/empty-state";
import { PageHero } from "@/components/content/page-hero";
import { JsonLd } from "@/components/shared/json-ld";
import { breadcrumbSchema } from "@/data/companyData";
import { getPosts } from "@/lib/public-data";
import { pageMetadata } from "@/lib/seo";

const TRAIL = [
  { name: "Home", url: "/" },
  { name: "Blog", url: "/blog" },
];

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  path: "/blog",
  title: "Blog | AI Power Enterprises",
  description:
    "Articles from AI Power Enterprises on servers, storage, networking, surveillance and IT support.",
  imageAlt: "Blog — AI Power Enterprises",
});

export default async function Page() {
  const posts = await getPosts();
  return (
    <>
      <JsonLd data={[breadcrumbSchema(TRAIL)]} />
      <PageHero trail={TRAIL} title="Blog" text="Notes from our engineers and team." />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        {posts.length === 0 ? (
          <EmptyState icon={Newspaper} title="No articles yet">
            Please check back soon.
          </EmptyState>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {posts.map((post) => (
              <PostCard key={post.slug} post={post} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
