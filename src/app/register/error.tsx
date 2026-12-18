"use client";

import Link from "next/link";

/**
 * Shown when a registration page throws, for example when a request is refused
 * before the form's own checks run (a file past the server's size limit). The
 * usual mistakes are caught earlier with plain messages; this is the net under them.
 */
export default function RegisterError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto grid min-h-[60vh] max-w-xl place-items-center px-6 py-24 text-center">
      <div className="card-bento w-full space-y-4 p-6 sm:p-8">
        <h1 className="font-display text-2xl uppercase text-chrome">We couldn&apos;t send your registration</h1>
        <p className="text-light-grey">
          Nothing was saved. If you attached a payment slip, make sure the photo is under 4 MB (a smaller
          photo or a screenshot works), then try again.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <button type="button" onClick={reset} className="btn-blade btn-blade--solid">
            Try again
          </button>
          <Link href="/register" className="text-light-grey underline hover:text-orange">
            Back to registration
          </Link>
        </div>
      </div>
    </main>
  );
}
