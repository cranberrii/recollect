'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { TryItOutButton } from './try-it-out-button';
import { LinkWall, QueryField, useLinkDemo } from './link-wall';

export function LandingHero() {
  const { demo, query, searching, found, reduced } = useLinkDemo();

  return (
    <main className="relative min-h-[100svh] flex flex-col lg:block bg-surface-50 dark:bg-surface-950">
      <header className="relative z-10 flex items-center justify-between px-6 sm:px-10 h-16 lg:h-20">
        <Link href="/" className="flex items-center gap-2.5 rounded-lg focus-visible:focus-ring">
          <span className="relative w-8 h-8 rounded-lg bg-gradient-to-br from-accent-400 to-accent-600 flex items-center justify-center">
            <span className="font-display font-bold text-base text-white">R</span>
            <span className="absolute inset-0 rounded-lg bg-gradient-to-br from-white/20 to-transparent" />
          </span>
          <span className="font-display font-bold text-lg text-surface-900 dark:text-surface-100">Recollect</span>
        </Link>
        <Link
          href="/login"
          className="text-sm font-medium text-surface-600 dark:text-surface-300 hover:text-surface-900 dark:hover:text-white underline-offset-4 hover:underline rounded-md focus-visible:focus-ring"
        >
          Sign in
        </Link>
      </header>

      <div className="lg:absolute lg:top-20 lg:bottom-0 lg:left-0 lg:right-0 h-[28rem] lg:h-auto order-last">
        <LinkWall demo={demo} searching={searching} found={found} />
      </div>

      <section className="relative z-10 px-6 sm:px-10 pt-2 pb-4 lg:pt-[12vh] lg:pb-0 lg:w-[40%] lg:min-w-[30rem] lg:pr-8">
        <h1 className="font-display font-bold tracking-tight text-surface-900 dark:text-surface-50 text-[2.4rem] sm:text-6xl lg:text-[clamp(3rem,4.2vw,3.75rem)] leading-[1.02] text-balance">
          You saved it.
          <br />
          Recollect finds it.
        </h1>
        <p className="mt-5 lg:mt-6 max-w-[34rem] text-lg leading-relaxed text-surface-600 dark:text-surface-400">
          Save any link. Recollect reads, summarises and tags it, so you can search by what
          it was about.
        </p>

        <div className="mt-6 lg:mt-8 max-w-[30rem]">
          <QueryField query={query} reduced={reduced} />
        </div>

        <div className="mt-6 lg:mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <TryItOutButton />
          <Link
            href="/login?mode=signup"
            className="group inline-flex items-center gap-1.5 text-sm font-semibold text-surface-800 dark:text-surface-200 hover:text-accent-700 dark:hover:text-accent-400 rounded-md focus-visible:focus-ring transition-colors"
          >
            Create an account
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>
        <p className="mt-4 text-sm text-surface-500 dark:text-surface-400">
          No sign-up needed. Guests can save up to 10 bookmarks.
        </p>
      </section>
    </main>
  );
}
