import React from 'react'
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLocation,
  useRouteLoaderData,
  useRouteError,
} from '@remix-run/react'
import {json, LinksFunction, MetaFunction} from '@remix-run/node'
import styles from './tailwind.css?url'
import {getProfile, getPublication} from 'src/atproto'
import {AppBskyActorDefs} from '@atproto/api'

export const links: LinksFunction = () => [
  {rel: 'stylesheet', href: styles},
  {rel: 'preconnect', href: 'https://fonts.googleapis.com'},
  {
    rel: 'preconnect',
    href: 'https://fonts.gstatic.com',
    crossOrigin: 'anonymous',
  },
  {
    href: 'https://fonts.googleapis.com/css2?family=Recursive:slnt,wght,CASL,MONO@-15..0,300..900,0..1,0..1&display=swap',
    rel: 'stylesheet',
  },
]

export const loader = async () => {
  const [profile, publication] = await Promise.all([
    getProfile(),
    // Resolve the actual publication record so the discovery link tag
    // advertises the discovered rkey, not a hard-coded guess. A PDS outage
    // must not take the site down — fall back to the configured/default
    // rkey for the tag.
    getPublication().catch(() => null),
  ])
  // `meta` also runs in the browser, where `process` does not exist, so the
  // env-derived values it needs are resolved here and shipped as loader data.
  return json({
    profile,
    publication,
    did: process.env.ATP_DID ?? null,
    publicationRkey:
      publication?.rkey || process.env.ATP_PUBLICATION_RKEY || 'self',
  })
}

export const meta: MetaFunction<typeof loader> = ({data}) => {
  const did = data?.did
  const rkey = data?.publicationRkey || 'self'
  return did
    ? [
        {
          tagName: 'link',
          rel: 'site.standard.publication',
          href: `at://${did}/site.standard.publication/${rkey}`,
        },
      ]
    : []
}

export function Layout({children}: {children: React.ReactNode}) {
  // useRouteLoaderData, not useLoaderData: Layout also wraps the root
  // ErrorBoundary, where the loader may not have produced data.
  const data = useRouteLoaderData<{
    profile: AppBskyActorDefs.ProfileViewDetailed
  }>('root')
  const profile = data?.profile
  const location = useLocation()

  const isOn = (path: string) =>
    path === '/'
      ? location.pathname === '/'
      : location.pathname.startsWith(path)

  return (
    <html lang="en" id="top">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
        <script async src="https://embed.bsky.app/static/embed.js" />
      </head>
      <body className="flex flex-col min-h-screen justify-between bg-0 text-900 antialiased font-sans">
        <div aria-hidden="true" className="aurora">
          <span className="aurora-blob aurora-a" />
          <span className="aurora-blob aurora-b" />
          <span className="aurora-blob aurora-c" />
        </div>
        <div>
          <header className="mx-auto max-w-7xl pt-6 px-6">
            <div className="flex items-center justify-between gap-4 pb-5">
              <a href="/" className="flex items-center gap-3 group">
                {profile ? (
                  <img
                    className="rounded-full w-11 h-11 ring-1 ring-200 group-hover:ring-600 transition-all"
                    src={profile.avatar}
                    alt="Hailey's avatar"
                  />
                ) : (
                  <div className="w-11 h-11 bg-100 rounded-full" />
                )}
                {location.pathname !== '/' ? (
                  <span className="font-display text-xl text-950 hidden sm:inline">
                    hailey<span className="text-600">.</span>
                  </span>
                ) : null}
              </a>
              <nav className="flex items-center gap-1 sm:gap-2">
                <NavLink href="/" selected={isOn('/') && location.pathname === '/'}>
                  Writing
                </NavLink>
                <NavLink href="/about" selected={isOn('/about')}>
                  About
                </NavLink>
                <NavLink
                  href="https://bsky.app/profile/haileyok.com"
                  selected={false}>
                  Bluesky
                </NavLink>
                <NavLink href="https://github.com/haileyok" selected={false}>
                  GitHub
                </NavLink>
              </nav>
            </div>
          </header>
          <main>{children}</main>
        </div>
        <footer className="mx-auto max-w-7xl w-full px-6 pb-8 pt-16">
          <div className="border-t border-100 pt-5 flex items-center justify-between gap-4 font-mono text-xs">
            <a
              href="#top"
              className="text-500 hover:text-600 transition-colors">
              ↑ top
            </a>
            <a
              href="https://github.com/haileyok/blug"
              className="text-500 hover:text-600 transition-colors">
              source ↗
            </a>
          </div>
        </footer>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}

export default function App() {
  return <Outlet />
}

function NavLink({
  href,
  selected,
  children,
}: {
  href: string
  selected: boolean
  children: string
}) {
  const textClass = selected
    ? 'text-950'
    : 'text-500 hover:text-900'
  const underlineClass = selected
    ? 'bg-600'
    : 'bg-transparent group-hover:bg-300'

  return (
    <a href={href} className="group inline-flex flex-col px-2 py-1">
      <span className={`font-sans text-sm transition-colors ${textClass}`}>
        {children}
      </span>
      <span
        className={`mt-1 h-px w-full transition-colors ${underlineClass}`}
      />
    </a>
  )
}

export function ErrorBoundary() {
  const error = useRouteError()
  console.error(error)

  // Layout already supplies <html>/<head>/<body>; only render the content.
  return (
    <div className="container mx-auto pt-10 md:pt-20 pb-20 text-center">
      <p className="label mb-6">Error</p>
      <h1 className="font-display text-5xl md:text-7xl text-950">
        Something broke.
      </h1>
      <div className="p-10 flex justify-center">
        <img
          src="/monkey.jpg"
          alt="Monkey muppet meme image"
          className="rounded-lg shadow-2xl shadow-black/40 max-w-sm"
        />
      </div>
      <a
        href="/"
        className="inline-block font-mono text-xs text-600 hover:text-700 transition-colors">
        ← back to writing
      </a>
    </div>
  )
}
