import "../articles.css";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "@phosphor-icons/react/ssr";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ArticleBody from "@/components/ArticleBody";
import ArticleCard from "@/components/ArticleCard";
import SectionLink from "@/components/SectionLink";
import {
  formatPostDate,
  getPostBySlug,
  getPostTags,
  listPublishedPosts,
  readingMinutes,
} from "@/lib/posts";
import { parseMediaUrl } from "@/lib/media-url";
import { excerptFrom } from "@/lib/markdown";
import { openGraphBase, shareImage, siteConfig } from "@/lib/site";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post || !post.published) return { title: "Not Found" };

  const url = `/articles/${post.slug}`;
  const description = describe(post);
  const image = shareImageFor(post);

  return {
    title: post.title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      ...openGraphBase,
      title: post.title,
      description,
      url,
      type: "article",
      publishedTime: isoDate(post.created_at),
      modifiedTime: isoDate(post.updated_at),
      authors: [siteConfig.url],
      tags: getPostTags(post.tags),
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
      creator: `@${siteConfig.twitter}`,
      images: [image],
    },
  };
}

type PostLike = NonNullable<Awaited<ReturnType<typeof getPostBySlug>>>;

const isoDate = (timestamp: string) => new Date(timestamp + "Z").toISOString();

// Search results and link previews need a description even when none was written.
const describe = (post: PostLike) => post.excerpt || excerptFrom(post.content);

// The cover, sized when it is an upload; otherwise the site's share card.
function shareImageFor(post: PostLike) {
  if (!post.cover_image) return shareImage;
  const media = parseMediaUrl(post.cover_image);
  return {
    url: post.cover_image,
    alt: post.title,
    ...(media && { width: media.width, height: media.height }),
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post || !post.published) notFound();

  const tags = getPostTags(post.tags);
  const cover = parseMediaUrl(post.cover_image);
  const pageUrl = `${siteConfig.url}/articles/${post.slug}`;
  // Tells Google this page is an article, by whom and when.
  const articleData = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: describe(post),
    image: [new URL(shareImageFor(post).url, siteConfig.url).href],
    datePublished: isoDate(post.created_at),
    dateModified: isoDate(post.updated_at),
    author: { "@type": "Person", name: siteConfig.name, url: siteConfig.url },
    publisher: { "@type": "Person", name: siteConfig.name, url: siteConfig.url },
    mainEntityOfPage: pageUrl,
    keywords: tags.join(", ") || undefined,
  };
  const more = (await listPublishedPosts())
    .filter((other) => other.id !== post.id)
    .slice(0, 2);

  return (
    <div className="public-site">
      <Navbar />
      <main id="main-content" className="flex-1">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(articleData).replace(/</g, "\\u003c"),
          }}
        />
        <article className="post">
          <header className="post-header animate-fade-up">
            <Link href="/articles" className="post-back">
              <ArrowLeft size={16} aria-hidden="true" />
              All articles
            </Link>
            <h1 className="post-title">{post.title}</h1>
            {post.excerpt && <p className="post-lede">{post.excerpt}</p>}
            <div className="post-byline">
              <Image
                src="/images/moudy-portrait.webp"
                alt=""
                width={44}
                height={44}
              />
              <div>
                <p>{siteConfig.name}</p>
                <p className="post-meta">
                  <time dateTime={post.created_at.replace(" ", "T") + "Z"}>
                    {formatPostDate(post.created_at)}
                  </time>
                  <span aria-hidden="true">·</span>
                  <span>{readingMinutes(post.content)} min read</span>
                </p>
              </div>
            </div>
          </header>

          {post.cover_image && (
            <figure className="post-hero animate-fade-up">
              {cover ? (
                <Image
                  src={post.cover_image}
                  alt=""
                  width={cover.width}
                  height={cover.height}
                  sizes="(max-width: 767px) calc(100vw - 40px), 680px"
                  preload
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- external URLs are not optimized
                <img src={post.cover_image} alt="" />
              )}
            </figure>
          )}

          <ArticleBody content={post.content} />

          <footer className="post-footer">
            {tags.length > 0 && (
              <ul className="post-tags" aria-label="Topics">
                {tags.map((tag) => (
                  <li key={tag}>
                    <Link href={`/articles?tag=${encodeURIComponent(tag)}`}>
                      {tag}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <div className="post-author">
              <Image
                src="/images/moudy-portrait.webp"
                alt=""
                width={56}
                height={56}
              />
              <div>
                <p>Written by {siteConfig.name}</p>
                <p>
                  Customer support specialist. Notes from the front line of
                  Web3 support and community work.
                </p>
              </div>
              <SectionLink section="contact" className="post-author-link">
                Get in touch
                <ArrowUpRight size={16} aria-hidden="true" />
              </SectionLink>
            </div>
          </footer>
        </article>

        {more.length > 0 && (
          <section className="post-more" aria-labelledby="more-articles">
            <div className="post-more-heading">
              <h2 id="more-articles">Keep reading</h2>
              <Link href="/articles" className="text-link">
                All articles →
              </Link>
            </div>
            <div className="post-grid">
              {more.map((other) => (
                <ArticleCard key={other.id} post={other} />
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
