import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { resolveAssetUrl } from '../utils/helpers';

const PAGE_SIZE = 6;

export const BlogPage: React.FC = () => {
  const { blogPosts, settings, canAccessResource } = useApp();
  const maxWidth = settings.layout?.maxWidth || '1240px';

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [tag, setTag] = useState('all');
  const [page, setPage] = useState(1);

  const accessiblePosts = blogPosts.filter(
    (p) => p.status === 'published' && canAccessResource(p.visibility)
  );

  const categories = useMemo(
    () => Array.from(new Set(accessiblePosts.map((p) => p.category).filter(Boolean))),
    [accessiblePosts]
  );

  const tags = useMemo(
    () => Array.from(new Set(accessiblePosts.flatMap((p) => p.tags || []))),
    [accessiblePosts]
  );

  const filtered = accessiblePosts.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      p.title.toLowerCase().includes(q) ||
      (p.excerpt || '').toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q);
    const matchCat = category === 'all' || p.category === category;
    const matchTag = tag === 'all' || (p.tags || []).includes(tag);
    return matchQ && matchCat && matchTag;
  });

  const featuredPost =
    page === 1 && !search && category === 'all' && tag === 'all'
      ? filtered.find((p) => p.featured) || filtered[0]
      : null;

  const listPosts = featuredPost ? filtered.filter((p) => p.id !== featuredPost.id) : filtered;
  const totalPages = Math.max(1, Math.ceil(listPosts.length / PAGE_SIZE));
  const paginated = listPosts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10" style={{ maxWidth }}>
      <div className="space-y-2 pb-6 border-b border-slate-200 dark:border-slate-800 max-w-3xl">
        <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-accent)]">
          Educational Writing &amp; Engineering Notes
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--text-primary)]">
          Academic Blog
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          Long-form tutorials, lecture companion essays, mathematical derivations, and student project guidance across Control Systems, Mobile Communication, IoT, and Wireless Engineering.
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search articles, topics, equations..."
              aria-label="Search blog articles"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
            />
          </div>
          <select
            value={tag}
            onChange={(e) => {
              setTag(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by tag"
            className="px-3 py-2 text-sm rounded-[var(--radius-button)] border border-slate-200 dark:border-slate-700 bg-[var(--bg-surface)]"
          >
            <option value="all">All Tags</option>
            {tags.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        {/* Category Segmented Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 w-fit">
          <button
            type="button"
            onClick={() => {
              setCategory('all');
              setPage(1);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              category === 'all'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-[var(--text-primary)]'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-[var(--text-primary)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Featured Lead Story */}
      {featuredPost && (
        <Link
          to={`/blog/${featuredPost.slug}`}
          className="group grid grid-cols-1 lg:grid-cols-12 bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] overflow-hidden"
        >
          {featuredPost.featuredImage && (
            <div className="lg:col-span-6 aspect-[16/10] lg:aspect-auto bg-slate-100 dark:bg-slate-900 overflow-hidden">
              <img
                src={resolveAssetUrl(featuredPost.featuredImage)}
                alt={featuredPost.featuredImageAlt || featuredPost.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-200"
              />
            </div>
          )}
          <div className={`${featuredPost.featuredImage ? 'lg:col-span-6' : 'lg:col-span-12'} p-6 sm:p-8 flex flex-col justify-center space-y-4`}>
            <div className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
              Featured · {featuredPost.category} · {featuredPost.publishedDate} · {featuredPost.readingTimeMinutes || 5} min read
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] group-hover:text-[var(--color-accent)] transition-colors">
              {featuredPost.title}
            </h2>
            {featuredPost.subtitle && (
              <p className="text-sm font-medium text-[var(--color-accent)]">{featuredPost.subtitle}</p>
            )}
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {featuredPost.excerpt}
            </p>
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-accent)]">
              Read Full Essay <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
        </Link>
      )}

      {/* Article Grid */}
      {paginated.length === 0 && !featuredPost ? (
        <div className="p-12 text-center bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] space-y-2">
          <p className="text-base font-medium">No articles match your criteria</p>
          <p className="text-sm text-slate-500">Try clearing the category or search filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {paginated.map((post) => (
            <Link
              key={post.id}
              to={`/blog/${post.slug}`}
              className="group bg-[var(--bg-surface)] border border-slate-200 dark:border-slate-800 rounded-[var(--radius-card)] overflow-hidden flex flex-col justify-between"
            >
              <div>
                {post.featuredImage && (
                  <div className="aspect-[16/10] bg-slate-100 dark:bg-slate-900 overflow-hidden">
                    <img
                      src={resolveAssetUrl(post.featuredImage)}
                      alt={post.featuredImageAlt || post.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-200"
                    />
                  </div>
                )}
                <div className="p-5 space-y-2.5">
                  <div className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                    {post.category} · {post.publishedDate} · {post.readingTimeMinutes || 5} min read
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[var(--text-primary)] group-hover:text-[var(--color-accent)] transition-colors">
                    {post.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                    {post.excerpt}
                  </p>
                </div>
              </div>
              <div className="px-5 pb-5 pt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>{post.authorName || settings.siteName}</span>
                <span className="inline-flex items-center gap-1 font-medium text-[var(--color-accent)]">
                  Read <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pNum) => (
            <button
              key={pNum}
              type="button"
              onClick={() => setPage(pNum)}
              className={`px-3 py-1.5 text-xs font-mono-tabular rounded-md border ${
                pNum === page
                  ? 'bg-[var(--color-primary)] text-white dark:text-slate-950 border-transparent'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {pNum}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
