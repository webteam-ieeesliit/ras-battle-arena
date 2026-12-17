import Link from "next/link";
import CountdownTimer from "@/components/sections/CountdownTimer";
import ArrowIcon from "@/components/ui/ArrowIcon";
import { CATEGORIES, REGISTRATION_STEPS } from "@/lib/content";
import {
  REGISTRATION_CLOSES,
  REGISTRATION_OPENS,
  registrationIsOpen,
} from "@/lib/validation/registration";

export const dynamic = "force-dynamic";

const sriLankaDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo",
  day: "numeric",
  month: "long",
  year: "numeric",
});

export default function RegisterPage() {
  const now = new Date();
  const open = registrationIsOpen(now);
  const upcoming = now < REGISTRATION_OPENS;
  const heading = open
    ? "Registration is open"
    : upcoming
      ? "Registration opens soon"
      : "Registration is closed";
  const openingDate = sriLankaDate.format(REGISTRATION_OPENS);
  const closingDate = sriLankaDate.format(REGISTRATION_CLOSES);

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-20">
      <Link
        href="/"
        className="inline-flex items-center text-sm font-semibold text-light-grey hover:text-orange focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange"
      >
        ← Back to Battle Arena
      </Link>

      {/* Header & registration window status */}
      <header className="card-bento mt-5 p-5 text-center sm:px-8 sm:py-10">
        <span className="sec-eyebrow">Mini Battle · Registration</span>
        <h1 className="mt-2 font-display text-3xl uppercase text-chrome sm:text-4xl">
          {heading}
        </h1>

        <p className="mx-auto mt-4 max-w-xl text-light-grey">
          {open &&
            `Follow the four steps below and choose your category before entries close on ${closingDate}.`}
          {upcoming &&
            `Entries open ${openingDate} and close on ${closingDate}. Review the steps and eligibility below so your team is ready.`}
          {!open && !upcoming && `Entries closed on ${closingDate}.`}
        </p>

        {(open || upcoming) && (
          <div className="mt-8">
            <span className="label mb-4 block">
              {open ? "Registration closes in" : "Registration opens in"}
            </span>
            <CountdownTimer
              targetISO={(open ? REGISTRATION_CLOSES : REGISTRATION_OPENS).toISOString()}
            />
          </div>
        )}
      </header>

      {/* Four registration steps */}
      <section aria-labelledby="steps-heading" className="mt-10">
        <h2
          id="steps-heading"
          className="font-display text-2xl uppercase text-off-white sm:text-3xl"
        >
          How to register
        </h2>
        <p className="mt-2 text-sm text-light-grey">
          Complete these four steps in order to confirm your team&apos;s place in the arena.
        </p>

        <ol className="mt-6 space-y-4">
          {REGISTRATION_STEPS.map((item) => (
            <li key={item.step} className="card-bento flex items-start gap-4 p-5 sm:p-6">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-orange/50 bg-orange/15 font-display text-lg text-orange"
              >
                {item.step}
              </span>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-off-white sm:text-lg">
                  <span className="sr-only">Step {item.step}: </span>
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-light-grey">{item.body}</p>
                {item.details && (
                  <dl className="mt-4 grid gap-x-6 gap-y-3 rounded-lg border border-white/10 bg-white/5 p-4 text-sm sm:grid-cols-2">
                    {item.details.map((row) => (
                      <div key={row.label}>
                        <dt className="text-xs font-semibold uppercase tracking-wider text-light-grey">
                          {row.label}
                        </dt>
                        <dd className="mt-0.5 break-words font-semibold text-off-white">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* School & University category choices */}
      <section aria-labelledby="categories-heading" className="mt-12">
        <h2
          id="categories-heading"
          className="font-display text-2xl uppercase text-off-white sm:text-3xl"
        >
          Choose your category
        </h2>
        <p className="mt-2 text-sm text-light-grey">
          {open
            ? "Check who each category is for, then open your team's registration form."
            : upcoming
              ? `Check who each category is for. Forms unlock on ${openingDate}.`
              : `Registration closed on ${closingDate}.`}
        </p>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {CATEGORIES.map((category) => (
            <article key={category.id} className="card-bento flex flex-col justify-between p-5 sm:p-6">
              <div>
                <h3 className="font-display text-xl uppercase text-off-white sm:text-2xl">
                  {category.headline}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-light-grey">{category.body}</p>

                <ul className="ticks mt-5 text-sm">
                  {category.points.map((point) => (
                    <li key={point} className="text-off-white">
                      {point}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-2">
                {open ? (
                  <a
                    href={`/register/${category.id}`}
                    className="btn-blade btn-blade--solid w-full justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
                  >
                    Register {category.label} Team
                    <ArrowIcon />
                  </a>
                ) : (
                  <p className="rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-center text-xs font-semibold uppercase tracking-wider text-light-grey">
                    {upcoming ? `Opens ${openingDate}` : "Registration closed"}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
