import React, { useEffect, useState } from "react";
import { Link, useParams, Navigate } from "react-router-dom";
import "../styles/Blog.css";

const BLOG_API = "/api/Blogs";
const MYMANE_FACEBOOK_URL = "https://www.facebook.com/share/1BtxAVsh8s/";
const MYMANE_LINKEDIN_URL = "https://www.linkedin.com/company/mymane-realestate-solutions-my%E0%B2%AE%E0%B2%A8%E0%B3%86/";

const getArticleField = (article, ...keys) => {
  for (const key of keys) {
    if (article?.[key] !== undefined && article[key] !== null) return article[key];
  }
  return "";
};

const stripMarkdownMarkers = (value) => {
  if (!value) return "";
  return String(value)
    .replace(/^\s*#{1,6}\s+/gm, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/_(.*?)_/g, "$1")
    .trim();
};

const isUsableImageUrl = (value) => {
  if (!value) return false;
  try {
    const url = new URL(value, window.location.origin);
    const blockedHosts = ["share.google"];
    if (blockedHosts.some((host) => url.hostname.includes(host))) return false;
    return true;
  } catch {
    return false;
  }
};

const resolveImageUrl = (value) => {
  if (!value) return "";
  try {
    return new URL(value, window.location.origin).toString();
  } catch {
    return value;
  }
};

const extractPlainText = (html) => {
  if (!html) return "";
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  return doc.body.textContent || "";
};

const extractFirstImageUrl = (html) => {
  if (!html) return "";
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  const images = Array.from(doc.querySelectorAll("img"));
  const imageSrc = images.find((img) => isUsableImageUrl(img.getAttribute("src")))?.getAttribute("src") || "";
  return resolveImageUrl(imageSrc);
};

const sanitizeHtmlAllowlist = (html) => {
  if (!html) return "";
  const doc = new DOMParser().parseFromString(html, "text/html");
  const allowedTags = new Set([
    "p",
    "br",
    "strong",
    "em",
    "u",
    "s",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "ul",
    "ol",
    "li",
    "blockquote",
    "code",
    "pre",
    "a",
    "img",
    "figure",
    "figcaption",
    "span",
    "div",
  ]);
  const allowedAttributes = {
    a: new Set(["href", "target", "rel"]),
    img: new Set(["src", "alt", "title", "width", "height"]),
  };
  const allowedProtocols = new Set(["http:", "https:"]);

  doc.body.querySelectorAll("*").forEach((node) => {
    const tag = node.tagName.toLowerCase();
    if (!allowedTags.has(tag)) {
      node.replaceWith(...node.childNodes);
      return;
    }

    Array.from(node.attributes).forEach((attribute) => {
      const name = attribute.name.toLowerCase();
      if (name.startsWith("on")) {
        node.removeAttribute(attribute.name);
        return;
      }
      if (name !== "class" && !(allowedAttributes[tag]?.has(name) ?? false)) {
        node.removeAttribute(attribute.name);
        return;
      }
      if (name === "href" || name === "src") {
        try {
          const parsed = new URL(attribute.value, window.location.origin);
          if (!allowedProtocols.has(parsed.protocol)) {
            node.removeAttribute(attribute.name);
          }
        } catch {
          node.removeAttribute(attribute.name);
        }
      }
    });
  });

  return doc.body.innerHTML;
};

const getAuthorName = (article) => {
  const author = getArticleField(article, "author", "Author", "author_Name", "Author_Name", "authorName");
  if (typeof author === "string") return author;
  if (author && typeof author === "object") {
    return [author.firstname || author.Firstname, author.lastname || author.Lastname].filter(Boolean).join(" ");
  }
  const content = getArticleField(article, "content", "Content", "body");
  if (!content) return "";
  const doc = new DOMParser().parseFromString(content, "text/html");
  return doc.querySelector("[data-blog-author]")?.getAttribute("data-blog-author") || "";
};

const getConfiguredHeroImageUrl = (article) => {
  const configuredImage = getArticleField(
    article,
    "hero_Image_Url",
    "Hero_Image_Url",
    "heroImageUrl",
    "image",
    "Image",
    "imageUrl",
    "ImageUrl"
  );
  return isUsableImageUrl(configuredImage) ? resolveImageUrl(configuredImage) : "";
};

const getHeroImageUrl = (article) => {
  const configuredImage = getConfiguredHeroImageUrl(article);
  if (configuredImage) return configuredImage;
  return extractFirstImageUrl(getArticleField(article, "content", "Content", "body"));
};

const stripExcerpt = (article) => {
  if (article.excerpt) return article.excerpt;
  if (Array.isArray(article.content) && article.content.length > 0) {
    const firstParagraph = article.content.find((block) => block.type === "paragraph");
    if (firstParagraph) return firstParagraph.text;
  }
  return extractPlainText(getArticleField(article, "content", "Content", "body"));
};

const getArticleId = (article) => getArticleField(article, "id", "Id");

const getArticleTitle = (article) => stripMarkdownMarkers(getArticleField(article, "title", "Title"));

const getArticleDate = (article) =>
  getArticleField(article, "publishedAt", "post_Date", "Post_Date", "publish_Date", "Publish_Date");

const cleanArticleHtml = (html, title, heroImageUrl) => {
  if (!html) return "";
  const doc = new DOMParser().parseFromString(html, "text/html");
  const cleanTitle = stripMarkdownMarkers(title).toLowerCase();

  const firstHeading = doc.body.querySelector("h1, h2");
  if (firstHeading && stripMarkdownMarkers(firstHeading.textContent).toLowerCase() === cleanTitle) {
    firstHeading.remove();
  }

  doc.querySelectorAll("[data-blog-author]").forEach((node) => node.remove());
  doc.querySelectorAll("img").forEach((img) => {
    const src = img.getAttribute("src");
    const resolvedSrc = resolveImageUrl(src);
    if (!isUsableImageUrl(src) || (heroImageUrl && resolvedSrc === heroImageUrl)) {
      img.closest("figure")?.remove();
      img.remove();
      return;
    }
    img.setAttribute("src", resolvedSrc);
    img.style.position = "static";
    img.style.left = "";
    img.style.top = "";
    img.style.marginTop = "";
    img.style.maxWidth = "100%";
    const figure = img.closest("figure");
    if (figure) {
      figure.style.position = "static";
      figure.style.left = "";
      figure.style.top = "";
      figure.style.marginTop = "";
      figure.style.maxWidth = "100%";
      figure.style.clear = "both";
    }
  });
  return sanitizeHtmlAllowlist(doc.body.innerHTML);
};

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return date.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
};

const renderArticleBlock = (block, index) => {
  switch (block.type) {
    case "paragraph":
      return (
        <p className="blog-article-paragraph" key={index}>
          {block.text}
        </p>
      );
    case "subtitle":
      return (
        <h2 className="blog-article-subtitle" key={index}>
          {block.text}
        </h2>
      );
    case "list":
      return (
        <ul className="blog-article-list" key={index}>
          {Array.isArray(block.items) &&
            block.items.map((item, itemIndex) => (
              <li key={itemIndex}>{item}</li>
            ))}
        </ul>
      );
    case "quote":
      return (
        <blockquote className="blog-article-quote" key={index}>
          {block.text}
        </blockquote>
      );
    case "image":
      return (
        <figure className="blog-article-image" key={index}>
          <img src={block.src} alt={block.alt || "Blog image"} />
          {block.caption && <figcaption>{block.caption}</figcaption>}
        </figure>
      );
    default:
      if (typeof block.html === "string") {
        return (
          <div
            className="blog-article-html"
            key={index}
            dangerouslySetInnerHTML={{ __html: sanitizeHtmlAllowlist(block.html) }}
          />
        );
      }
      return null;
  }
};

const BlogDetail = () => {
  const { id } = useParams();
  const [article, setArticle] = useState(null);
  const [allArticles, setAllArticles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.allSettled([
      fetch(`${BLOG_API}/${id}`).then((res) => {
        if (res.status === 404) throw new Error("Not found");
        if (!res.ok) throw new Error("Failed to load blog");
        return res.json();
      }),
      fetch(BLOG_API).then((res) => {
        if (!res.ok) throw new Error("Failed to load blogs");
        return res.json();
      }),
    ])
      .then(([articleResult, listResult]) => {
        if (articleResult.status === "fulfilled") {
          setArticle(articleResult.value);
        } else {
          setArticle(null);
        }

        if (listResult.status === "fulfilled" && Array.isArray(listResult.value)) {
          setAllArticles(listResult.value);
        } else {
          setAllArticles([]);
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [id]);

  if (loading) {
    return (
      <div className="blog-page blog-detail-page">
        <main className="blog-detail-shell">
          <p className="blog-detail-loading">Loading article...</p>
        </main>
      </div>
    );
  }

  if (!article) {
    return <Navigate to="/blog" replace />;
  }

  const articleTitle = getArticleTitle(article);
  const heroImageUrl = getConfiguredHeroImageUrl(article);
  const authorName = getAuthorName(article);
  const articleDate = formatDate(getArticleDate(article));
  const articleHtml = cleanArticleHtml(getArticleField(article, "content", "Content", "body"), articleTitle, heroImageUrl);
  const relatedArticles = (allArticles.length > 0 ? allArticles : [])
    .filter((item) => String(getArticleId(item)) !== String(id))
    .slice(0, 3);
  const trendingArticles = relatedArticles.length > 0 ? relatedArticles : [];

  return (
    <div className="blog-page blog-detail-page">
      <main className="blog-detail-shell">
        <div className="blog-detail-layout">
          <article className="blog-detail-card">
            <nav className="blog-breadcrumb" aria-label="Breadcrumb">
              <Link to="/blog">Blog</Link>
              <span>/</span>
              <span>{articleTitle}</span>
            </nav>

            <header className="blog-detail-title-block">
              <h1>{articleTitle}</h1>
              <div className="blog-detail-meta-row">
                <div className="blog-detail-byline">
                  {authorName && <strong>{authorName}</strong>}
                  {articleDate && <span>{articleDate}</span>}
                </div>
                <div className="blog-share-actions" aria-label="Share article">
                  <a
                    href={MYMANE_FACEBOOK_URL}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Open MyMane on Facebook"
                  >
                    <i className="fab fa-facebook-f" aria-hidden="true"></i>
                  </a>
                  <a
                    href={MYMANE_LINKEDIN_URL}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Open MyMane on LinkedIn"
                  >
                    <i className="fab fa-linkedin-in" aria-hidden="true"></i>
                  </a>
                </div>
              </div>
            </header>

            {heroImageUrl && (
              <figure className="blog-detail-main-image">
                <img src={heroImageUrl} alt={articleTitle || "Blog hero image"} />
              </figure>
            )}

            <div className="blog-article-content blog-detail-readable">
              {Array.isArray(article.content) ? (
                article.content.map(renderArticleBlock)
              ) : (
                <div dangerouslySetInnerHTML={{ __html: articleHtml }} />
              )}
            </div>
          </article>

          <aside className="blog-detail-sidebar" aria-label="Blog sidebar">
            <section className="blog-sidebar-card">
              <h2>Trending Articles</h2>
              <div className="blog-sidebar-list">
                {trendingArticles.map((item) => (
                  <Link key={getArticleId(item)} to={`/blog/${getArticleId(item)}`} className="blog-sidebar-article">
                    <img src={getHeroImageUrl(item)} alt="" />
                    <span>{getArticleTitle(item)}</span>
                  </Link>
                ))}
              </div>
            </section>

            <section className="blog-sidebar-card">
              <h2>Latest Property Notes</h2>
              <div className="blog-property-links">
                <Link to="/home">Flats for sale in Belagavi</Link>
                <Link to="/home">Villas and independent homes</Link>
                <Link to="/home">Rental homes near key areas</Link>
                <Link to="/home">Verified listings on MyMane</Link>
              </div>
            </section>

            <section className="blog-sidebar-cta">
              <h2>List your property faster</h2>
              <p>Reach buyers and tenants with clear details, photos, and verified property information.</p>
              <Link to="/post-property">Post property</Link>
            </section>
          </aside>
        </div>

        {relatedArticles.length > 0 && (
          <section className="blog-related-section" aria-labelledby="related-articles-title">
            <h2 id="related-articles-title">Related Articles</h2>
            <div className="blog-related-grid">
              {relatedArticles.map((item) => (
                <Link key={getArticleId(item)} to={`/blog/${getArticleId(item)}`} className="blog-related-card">
                  <img src={getHeroImageUrl(item)} alt="" />
                  <div>
                    <h3>{getArticleTitle(item)}</h3>
                    <p>{formatDate(getArticleDate(item))}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};

export default BlogDetail;
