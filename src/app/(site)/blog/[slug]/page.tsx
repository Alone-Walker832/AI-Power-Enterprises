import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PostBody } from "@/components/blog/post-body";
import { PostCard, postDate } from "@/components/blog/post-card";
import { PageHero } from "@/components/content/page-hero";
import { JsonLd } from "@/components/shared/json-ld";
import { Button } from "@/components/ui/button";
import { breadcrumbSchema, company, siteConfig } from "@/data/companyData";
import { getPost, getPosts } from "@/lib/public-data";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 300;

export async function generateStaticParams() {
  return (await getPosts()).map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (!post) return { title: "Article not found | AI Power Enterprises" };

  const metadata = pageMetadata({
    path: `/blog/${post.slug}`,
    title: post.seoTitle || `${post.title} | AI Power Enterprises`,
    description: (post.seoDescription || post.excerpt || post.title).slice(0, 170),
    imageAlt: post.cover?.alt ?? post.title,
  });
  metadata.openGraph = {
    ...metadata.openGraph,
    type: "article",
    publishedTime: post.publishedAt,
    ...(post.cover && { images: [{ url: post.cover.src, alt: post.cover.alt }] }),
  };
  return metadata;
}

export default async function Page({ params }: Props) {
  const post = await getPost((await params).slug);
  if (!post) notFound();

  const path = `/blog/${post.slug}`;
  const trail = [
    { name: "Home", url: "/" },
    { name: "Blog", url: "/blog" },
    { name: post.title, url: path },
  ];
  const more = (await getPosts()).filter((other) => other.slug !== post.slug).slice(0, 3);
  const publisher = { "@id": `${siteConfig.url}/#organization` };

  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema(trail),
          {
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: post.title,
            datePublished: post.publishedAt,
            dateModified: post.updatedAt,
            mainEntityOfPage: `${siteConfig.url}${path}`,
            author: post.author
              ? { "@type": "Person", name: post.author }
              : { "@type": "Organization", name: company.name },
            publisher,
            ...(post.excerpt && { description: post.excerpt }),
            ...(post.cover && { image: post.cover.src }),
          },
        ]}
      />
      <article>
        <PageHero trail={trail} title={post.title} text={post.excerpt}>
          <p className="mt-4 text-sm text-hero-muted">
            <time dateTime={post.publishedAt}>{postDate(post.publishedAt)}</time>
            {post.author && ` by ${post.author}`}
          </p>
        </PageHero>
        <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
          {post.cover && (
            <div className="relative mb-8 aspect-[16/9] overflow-hidden rounded-2xl border border-border/70">
              <Image
                src={post.cover.src}
                alt={post.cover.alt}
                fill
                sizes="(max-width: 800px) 100vw, 768px"
                className="object-cover"
                preload
              />
            </div>
          )}
          <PostBody body={post.body} />
          <div className="mt-10 flex flex-wrap gap-3 border-t border-border pt-6">
            <Button asChild className="h-11 rounded-xl px-5">
              <Link href="/contact#request">Ask us about this</Link>
            </Button>
            <Button asChild variant="outline" className="h-11 rounded-xl px-5">
              <Link href="/blog">All articles</Link>
            </Button>
          </div>
        </div>
      </article>
      {more.length > 0 && (
        <section
          aria-labelledby="more-heading"
          className="border-t border-border bg-card/30 py-10 lg:py-14"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 id="more-heading" className="font-display text-xl font-bold">
              More articles
            </h2>
            <div className="mt-5 grid gap-5 md:grid-cols-3">
              {more.map((other) => (
                <PostCard key={other.slug} post={other} heading="h3" />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
