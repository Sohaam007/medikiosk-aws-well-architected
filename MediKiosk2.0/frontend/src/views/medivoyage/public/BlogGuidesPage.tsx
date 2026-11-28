import { useParams, Link } from 'react-router-dom';
import {
  Clock,
  User,
  Calendar,
  Tag,
  ArrowRight,
} from 'lucide-react';
import { SEED_ARTICLES, type BlogArticleItem } from '../../../data/medivoyage/seedData';

export function BlogGuidesPage() {
  const { slug } = useParams<{ slug?: string }>();

  // If slug is provided, render Article Detail View
  if (slug) {
    const article: BlogArticleItem =
      SEED_ARTICLES.find((a) => a.slug === slug) ?? SEED_ARTICLES[0];
    const relatedArticles = SEED_ARTICLES.filter((a) => a.articleId !== article.articleId);

    return (
      <div className="min-h-screen bg-zinc-50 flex flex-col font-sans pb-16 text-zinc-950">
        {/* Article Header */}
        <div className="bg-white text-zinc-950 py-12 px-4 sm:px-6 lg:px-8 border-b border-zinc-200">
          <div className="mx-auto max-w-4xl">
            <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium mb-4">
              <Link to="/medivoyage" className="hover:text-zinc-950 transition">Home</Link>
              <span className="text-zinc-400">/</span>
              <Link to="/blog" className="hover:text-zinc-950 transition">Guides & Articles</Link>
              <span className="text-zinc-400">/</span>
              <span className="text-zinc-950 font-semibold truncate">{article.title}</span>
            </div>

            <span className="rounded-full bg-zinc-950 text-white text-xs font-bold uppercase tracking-wider px-3 py-1 mb-3 inline-block">
              {article.category}
            </span>

            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight text-zinc-950 leading-tight">
              {article.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-600 pt-4">
              <span className="flex items-center gap-1.5 font-semibold text-zinc-950">
                <User className="h-3.5 w-3.5 text-zinc-900" />
                <span>{article.author}</span>
              </span>
              <span>•</span>
              <span className="text-zinc-500">{article.authorRole}</span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                <span>{article.publishedDate}</span>
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-zinc-400" />
                <span>{article.readTimeMinutes} min read</span>
              </span>
            </div>
          </div>
        </div>

        {/* Article Body */}
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 -mt-6">
          <div className="rounded-3xl bg-white p-6 sm:p-10 shadow-lg border border-zinc-200 space-y-6">
            <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-4 text-xs sm:text-sm text-zinc-900 font-medium leading-relaxed italic">
              <strong>Executive Summary:</strong> {article.summary}
            </div>

            <div className="prose prose-zinc max-w-none text-xs sm:text-sm text-zinc-700 leading-relaxed space-y-4 whitespace-pre-line">
              {article.contentMarkdown}
            </div>

            {/* Tags */}
            <div className="pt-6 border-t border-zinc-100 flex flex-wrap items-center gap-1.5">
              <Tag className="h-3.5 w-3.5 text-zinc-400 mr-1" />
              {article.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-lg bg-zinc-100 px-2.5 py-1 text-xs font-semibold text-zinc-700"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>

          {/* Related Articles */}
          <div className="mt-12 space-y-4">
            <h3 className="text-xl font-bold text-zinc-950">Related Clinical Travel Guides</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {relatedArticles.map((rel) => (
                <div
                  key={rel.articleId}
                  className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xs hover:shadow-md hover:border-zinc-950 transition flex flex-col justify-between"
                >
                  <div>
                    <span className="text-xs font-semibold text-zinc-600">{rel.category}</span>
                    <h4 className="text-base font-bold text-zinc-950 mt-1 leading-snug">
                      <Link to={`/blog/${rel.slug}`}>{rel.title}</Link>
                    </h4>
                    <p className="mt-2 text-xs text-zinc-600 line-clamp-2">
                      {rel.summary}
                    </p>
                  </div>
                  <Link
                    to={`/blog/${rel.slug}`}
                    className="mt-4 text-xs font-bold text-zinc-950 inline-flex items-center gap-1 hover:underline"
                  >
                    <span>Read Article</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Blog Listing View
  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col font-sans pb-16 text-zinc-950">
      {/* Header */}
      <div className="bg-white text-zinc-950 py-12 px-4 sm:px-6 lg:px-8 border-b border-zinc-200">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium mb-3">
            <Link to="/medivoyage" className="hover:text-zinc-950 transition">Home</Link>
            <span className="text-zinc-400">/</span>
            <span className="text-zinc-950 font-semibold">Medical Travel Guides</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-zinc-950">
            Medical Travel Intelligence & Flight Safety Guides
          </h1>
          <p className="mt-2 text-sm sm:text-base text-zinc-600 max-w-3xl leading-relaxed">
            Physician-authored guidelines on safe air travel post-surgery, deep vein thrombosis prevention, e-Medical visa protocols, and hospital quality accreditations.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SEED_ARTICLES.map((art) => (
            <div
              key={art.articleId}
              className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xs hover:shadow-md hover:border-zinc-950 transition-all duration-300 flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-zinc-500 mb-3">
                  <span className="rounded-full bg-zinc-100 text-zinc-900 text-[11px] font-bold px-2.5 py-0.5 border border-zinc-200">
                    {art.category}
                  </span>
                  <span>{art.readTimeMinutes} min read</span>
                </div>

                <h2 className="text-lg font-bold text-zinc-950 group-hover:text-zinc-700 transition leading-snug">
                  <Link to={`/blog/${art.slug}`}>{art.title}</Link>
                </h2>

                <p className="mt-2 text-xs text-zinc-600 line-clamp-3 leading-relaxed">
                  {art.summary}
                </p>

                <div className="mt-4 flex flex-wrap gap-1">
                  {art.tags.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-700"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-zinc-100 flex items-center justify-between text-xs">
                <span className="text-zinc-500 font-medium">{art.author}</span>
                <Link
                  to={`/blog/${art.slug}`}
                  className="font-bold text-zinc-950 inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform"
                >
                  <span>Read Guide</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
