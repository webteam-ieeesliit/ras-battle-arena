/** The registration page both categories share: header, hero, form panel and event details. */
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import Footer from "@/components/layout/Footer";
import ArrowIcon from "@/components/ui/ArrowIcon";
import { EVENT } from "@/lib/content";
import { getRegistrationWindow } from "@/lib/db/registration-school";
import styles from "./registration.module.css";

const eventDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Colombo",
});

export default async function CategoryRegistration({
  category,
  children,
}: {
  category: "school" | "university";
  /** The category's form, shown only while entries are open. */
  children: ReactNode;
}) {
  const window = await getRegistrationWindow(category).catch(() => null);
  const open = window?.status === "open";
  const upcoming = window?.status === "upcoming";
  const label = category === "school" ? "School" : "University";

  let status = "Entries closed";
  let closedTitle = "Registration is currently unavailable";
  let closedMessage = "Please check back for registration dates.";

  if (window) {
    const opens = eventDate.format(window.opensAt);
    const closes = eventDate.format(window.closesAt);
    status = open ? "Entries open" : upcoming ? "Opens " + opens : "Entries closed";
    closedTitle = upcoming ? "Registration opens soon" : "Registration has closed";
    closedMessage = upcoming
      ? label + " entries open on " + opens + " and close on " + closes + "."
      : label + " entries closed on " + closes + ".";
  }

  return (
    <>
      <header className={styles.header}>
        <div className={"shell " + styles.headerInner}>
          <Link href="/" aria-label="Battle Arena home">
            <Image
              src="/assets/logos/logo-white-trimmed.png"
              width={453}
              height={74}
              alt="Battle Arena"
              className={styles.logo}
            />
          </Link>
          <Link href="/register" className={styles.backLink}>
            <span aria-hidden="true">←</span> All registration categories
          </Link>
        </div>
      </header>

      <main className={styles.main}>
        <div className="shell">
          <section className={styles.hero} aria-labelledby="registration-title">
            <div className={styles.heroArtwork} aria-hidden="true">
              <Image
                src="/hero-frames/desktop/frame-041.webp"
                alt=""
                fill
                priority
                sizes="(max-width: 767px) 100vw, (max-width: 1279px) 66vw, 800px"
              />
            </div>
            <div className={styles.heroContent}>
              <p className={styles.eyebrow}>Mini Battle · {label} Division</p>
              <h1 id="registration-title">
                {label} team <span>registration</span>
              </h1>
              <p className={styles.intro}>
                Enter your {label.toLowerCase()} team in the Mini Battle robot sumo competition.
              </p>
              <p className={styles.status} data-open={open}>
                {status}
              </p>
            </div>
          </section>

          <div className={styles.layout}>
            <section className={styles.entry} aria-labelledby="team-entry-title">
              <div className={styles.panelHeading}>
                <h2 id="team-entry-title">{open ? "Team entry" : "Registration dates"}</h2>
              </div>
              {open ? (
                <div className={styles.form}>{children}</div>
              ) : (
                <div className={styles.closed}>
                  <h3>{closedTitle}</h3>
                  <p>{closedMessage}</p>
                  <Link href="/register" className="btn-blade btn-blade--outline">
                    View registration dates <ArrowIcon />
                  </Link>
                </div>
              )}
            </section>

            <aside className={styles.event} aria-labelledby="event-details-title">
              <h2 id="event-details-title">Mini Battle details</h2>
              <dl>
                <div>
                  <dt>Competition date</dt>
                  <dd>{eventDate.format(new Date(EVENT.miniBattleISO))}</dd>
                </div>
                <div>
                  <dt>Venue</dt>
                  <dd>{EVENT.venue}</dd>
                </div>
                {open && window && (
                  <div>
                    <dt>Registration closes</dt>
                    <dd>{eventDate.format(window.closesAt)}</dd>
                  </div>
                )}
              </dl>
            </aside>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
