import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "../styles/Blog.css";

const extractPlainText = (html) => {
  if (!html) return "";
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  return doc.body.textContent || "";
};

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
    if (url.hostname.includes("share.google")) return false;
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

const extractFirstImage = (html) => {
  if (!html) return "";
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  const images = Array.from(doc.querySelectorAll("img"));
  const imageSrc = images.find((image) => isUsableImageUrl(image.getAttribute("src")))?.getAttribute("src") || "";
  return resolveImageUrl(imageSrc);
};

const getExcerpt = (article) => {
  if (article.excerpt) return article.excerpt;
  const text = extractPlainText(getArticleField(article, "content", "Content", "body"));
  return text.length > 140 ? `${text.slice(0, 140).trim()}...` : text;
};

const getImageUrl = (article) => {
  const configuredImage = getArticleField(
    article,
    "hero_Image_Url",
    "Hero_Image_Url",
    "image",
    "Image",
    "imageUrl",
    "ImageUrl",
    "heroImageUrl"
  );
  if (isUsableImageUrl(configuredImage)) return resolveImageUrl(configuredImage);
  return extractFirstImage(getArticleField(article, "content", "Content", "body"));
};

const BLOG_API = "/api/Blogs";
const INITIAL_VISIBLE_ARTICLES = 6;

const Blog = () => {
  const [articles, setArticles] = useState([]);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_ARTICLES);

  useEffect(() => {
    fetch(BLOG_API)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load blogs");
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data)) {
          setArticles(data);
        }
      })
      .catch(() => {
        setArticles([]);
      });
  }, []);

  const visibleArticles = articles.slice(0, visibleCount);
  const hasMoreArticles = visibleCount < articles.length;

  return (
    <div className="blog-page">
      <main>
        <section className="blog-hero">
          <div className="blog-hero-copy">
            <span className="blog-eyebrow">MyMane Journal</span>
            <h1>Real estate guides for clearer home decisions</h1>
            <p>
              Practical buying, renting, selling, and property-documentation notes for people planning their next move.
            </p>
          </div>
          <div className="blog-hero-media" aria-hidden="true">
            <img
              src="https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1400&q=80"
              alt=""
            />
          </div>
        </section>

        <section className="blog-section blog-recent-section" id="recent">
          <div className="blog-section-heading">
            <span>Recent Articles</span>
            <h2>Fresh notes from MyMane</h2>
          </div>
          <div className="blog-grid">
            {visibleArticles.map((article) => (
              <Link key={article.id} to={`/blog/${article.id}`} className="blog-card-link">
                <article className="blog-card">
                  <div className="blog-card-image-wrap">
                    <img src={getImageUrl(article)} alt="" className="blog-card-image" />
                  </div>
                  <h2>{stripMarkdownMarkers(getArticleField(article, "title", "Title"))}</h2>
                  <p>{getExcerpt(article)}</p>
                  <button type="button" className="blog-read-link">
                    Read guide <i className="fa fa-arrow-right"></i>
                  </button>
                </article>
              </Link>
            ))}
          </div>
          {hasMoreArticles && (
            <button
              type="button"
              className="blog-view-all"
              onClick={() => setVisibleCount((count) => count + INITIAL_VISIBLE_ARTICLES)}
            >
              View more articles <i className="fa fa-chevron-down"></i>
            </button>
          )}
        </section>
      </main>
    </div>
  );
};

export default Blog;
