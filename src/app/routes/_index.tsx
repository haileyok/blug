import {json, MetaFunction} from '@remix-run/node'
import {getPosts} from '../../atproto'
import {useLoaderData} from '@remix-run/react'
import {Document, isOffprintDocument} from 'src/types'

/** All the readable text in a post, for estimating reading time. */
function plainText(post: Document): string {
  if (isOffprintDocument(post)) {
    return (
      post.textContent ??
      post.content.items
        .map(b => ('plaintext' in b ? b.plaintext : ''))
        .join(' ')
    )
  }
  return post.content.pages
    .flatMap(page => page.blocks)
    .map(b => ('plaintext' in b.block ? b.block.plaintext : ''))
    .join(' ')
}

export const loader = async () => {
  const posts = await getPosts(undefined)
  const postsShortened = posts.map(p => {
    // Leaflet posts carry a `description`; Offprint posts carry `textContent`.
    // Normalize both into a short blurb for the listing.
    const blurb = ('description' in p ? p.description : p.textContent) ?? ''
    const words = plainText(p).split(/\s+/).filter(Boolean).length
    return {
      rkey: p.rkey,
      title: p.title,
      publishedAt: p.publishedAt,
      description: blurb.slice(0, 180),
      minutes: Math.max(1, Math.round(words / 230)),
    }
  })
  return json({posts: postsShortened})
}

export interface PostSummary {
  rkey: string
  title: any
  publishedAt: string
  description: string
  minutes: number
}

export const meta: MetaFunction = ({matches}) => {
  // Spread the parent (root) meta so the site.standard.publication link
  // tag survives on this leaf route.
  const parentMeta = matches
    .flatMap(m => m.meta ?? [])
    .filter(m => 'tagName' in m && m.tagName === 'link')

  return [
    ...parentMeta,
    {title: "Hailey's Cool Site"},
    {
      name: 'description',
      content: 'thoughts and vibes from hailey',
    },
  ]
}

export default function Index() {
  const {posts} = useLoaderData<{
    posts: PostSummary[]
  }>()

  const sorted = [...posts].sort(
    (a, b) =>
      new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
  )

  // Newest post gets the highest number, like issues of a zine.
  const numbered = sorted.map((post, i) => ({post, n: sorted.length - i}))

  const years: {year: number; entries: typeof numbered}[] = []
  for (const entry of numbered) {
    const year = new Date(entry.post.publishedAt).getUTCFullYear()
    const last = years[years.length - 1]
    if (last?.year === year) last.entries.push(entry)
    else years.push({year, entries: [entry]})
  }

  return (
    <div className="pb-24">
      <section className="container mx-auto pt-10 md:pt-16">
        <h1 className="wordmark">
          hailey<span className="text-600">.</span>
        </h1>
      </section>

      <section className="container mx-auto mt-12 md:mt-16">
        <div className="flex items-baseline justify-between mb-2">
          <h2 className="label">Writing</h2>
          <span className="label">
            {String(posts.length).padStart(2, '0')} entries
          </span>
        </div>

        {years.map(({year, entries}) => (
          <div
            key={year}
            className="md:grid md:grid-cols-[7rem_1fr] md:gap-8 border-t border-200">
            <div className="pt-6 md:pt-7">
              <span className="year md:sticky md:top-8 block">{year}</span>
            </div>
            <ol>
              {entries.map(({post, n}) => (
                // @ts-ignore - remix Jsonify makes optional fields non-required
                <PostItem post={post} n={n} key={post.rkey} />
              ))}
            </ol>
          </div>
        ))}
      </section>
    </div>
  )
}

function PostItem({post, n}: {post: PostSummary; n: number}) {
  const date = new Date(post.publishedAt)
  return (
    <li className="post-row border-b border-100 last:border-b-0">
      <a
        href={`/posts/${post.rkey}`}
        className="group grid grid-cols-[2.5rem_1fr] md:grid-cols-[3rem_1fr_auto] gap-x-3 md:gap-x-6 py-6">
        <span className="font-mono text-xs text-400 pt-2 tabular-nums">
          {String(n).padStart(2, '0')}
        </span>
        <div className="flex flex-col gap-2 min-w-0">
          <h3 className="post-title font-display text-2xl md:text-3xl text-950 leading-[1.1]">
            {post.title}
          </h3>
          {post.description ? (
            <p className="text-500 text-base leading-relaxed line-clamp-2">
              {post.description}
            </p>
          ) : null}
          <div className="md:hidden flex gap-3 font-mono text-xs text-500 uppercase tracking-wider">
            <time dateTime={date.toISOString()}>{shortDate(date)}</time>
            <span>{post.minutes} min</span>
          </div>
        </div>
        <div className="hidden md:flex flex-col items-end gap-1 pt-2 font-mono text-xs text-500 uppercase tracking-wider whitespace-nowrap">
          <time dateTime={date.toISOString()}>{shortDate(date)}</time>
          <span className="text-400">{post.minutes} min read</span>
          <span className="post-arrow text-600 text-base mt-1">→</span>
        </div>
      </a>
    </li>
  )
}

function shortDate(date: Date) {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}
