import type { Metadata } from "next";
import StarButton from "@/components/ui/StarButton";
import { EVENT } from "@/lib/content";

export const metadata: Metadata = {
  title: "Privacy Policy | Battle Arena",
  description: "What personal information Battle Arena collects when a team registers, why, and how it is protected.",
};

const UPDATED = "18 December 2026";

const SECTIONS: { heading: string; body: React.ReactNode }[] = [
  {
    heading: "Who we are",
    body: (
      <p>
        Battle Arena is run by the {EVENT.organiser} (&ldquo;we&rdquo;). This policy covers this website and the team
        registration for the Mini Battle.
      </p>
    ),
  },
  {
    heading: "What we collect",
    body: (
      <ul className="list-disc space-y-1 pl-5">
        <li>The team name, category, and the school or university and faculty the team represents.</li>
        <li>The team leader&rsquo;s and each member&rsquo;s name, email address and phone number.</li>
        <li>For school teams, the supervising teacher&rsquo;s name, phone number and email address.</li>
        <li>Your confirmation that you have consent to register the team.</li>
        <li>For university teams, a photo of the bank payment slip for the registration fee.</li>
        <li>Basic technical data that the site needs in order to run safely.</li>
      </ul>
    ),
  },
  {
    heading: "Why we collect it",
    body: (
      <p>
        Only to run the competition: to register and approve teams, to confirm payments, to contact team leaders about
        their registration and the event, and to protect the site from abuse. We do not sell your information, and we do
        not use it for advertising.
      </p>
    ),
  },
  {
    heading: "Emails we send",
    body: (
      <p>
        Team leaders receive an email when a registration is received and when it is approved or rejected. These emails
        only tell you the status and link to this website. We never ask for passwords or money by email. Payment
        details appear only on the registration page of this website.
      </p>
    ),
  },
  {
    heading: "Who can see it",
    body: (
      <p>
        Only the organizers who need it to run the competition. Payment slips are seen only by the organizers who
        verify payments. We use trusted online services to host the website and to send the emails above. They
        handle the data on our behalf and do not use it for their own purposes.
      </p>
    ),
  },
  {
    heading: "How long we keep it",
    body: (
      <p>
        We keep registration details only for as long as the competition needs them. After the competition, personal
        information is anonymised and payment slips are deleted.
      </p>
    ),
  },
  {
    heading: "How we protect it",
    body: (
      <p>
        We use reasonable technical and organisational measures to keep your information safe and limit access to it.
        No online service can be guaranteed completely secure.
      </p>
    ),
  },
  {
    heading: "Your choices",
    body: (
      <p>
        You can ask to see, correct or delete the information we hold about your team, or withdraw it from the
        competition, by emailing us at the addresses below.
      </p>
    ),
  },
  {
    heading: "Contact",
    body: (
      <p>
        {EVENT.emails.map((email, i) => (
          <span key={email}>
            {i > 0 && " or "}
            <a href={`mailto:${email}`} className="text-orange hover:underline">
              {email}
            </a>
          </span>
        ))}
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-28">
      <p className="eyebrow">Battle Arena</p>
      <h1 className="mt-4 font-display text-4xl text-chrome sm:text-5xl">PRIVACY POLICY</h1>
      <p className="mt-4 text-sm text-muted-grey">Last updated {UPDATED}</p>

      <div className="mt-10 space-y-8">
        {SECTIONS.map((s) => (
          <section key={s.heading}>
            <h2 className="font-display text-xl text-off-white">{s.heading}</h2>
            <div className="mt-3 space-y-3 leading-relaxed text-light-grey">{s.body}</div>
          </section>
        ))}
      </div>

      <StarButton href="/" className="mt-12">
        Back to Battle Arena
      </StarButton>
    </main>
  );
}
