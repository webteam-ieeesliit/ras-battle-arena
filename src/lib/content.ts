/**
 * Landing-page content. Admins will eventually edit this through the admin
 * panel (FR-10); until the CMS exists this file is the single place to change
 * copy, dates and placeholder slots.
 */

export const EVENT = {
  name: "Battle Arena",
  tagline: "Build. Test. Battle.",
  organiser: "IEEE RAS SLIIT Student Branch Chapter",
  pitch:
    "The premier robot-combat arena. School and University teams go circle to circle in Battle Arena's first Mini Battle — a sumo duel fought inside a ring where only one bot drives out.",
  /** Mini Battle kick-off — 8 Feb 2027, 00:00 Asia/Colombo (UTC+05:30). */
  miniBattleISO: "2027-02-08T00:00:00+05:30",
  venue: "SLIIT New Building, 14th Floor",
  registrationWindow: "4 – 27 Jan 2027",
  emails: ["sliit.ieee@gmail.com", "ieeerassliit@gmail.com"],
} as const;

export const STATS = [
  { value: 2, suffix: "", label: "Categories", note: "School and University" },
  { value: 1.5, suffix: "kg", label: "Mini Class", note: "Maximum robot weight" },
  { value: 1, suffix: "", label: "Ring", note: "Sumo format — drive them out" },
] as const;

export type Milestone = {
  date: string;
  title: string;
  body: string;
  status: "done" | "next" | "upcoming";
};

export const TIMELINE: Milestone[] = [
  {
    date: "16 Dec 2026",
    title: "Announcement",
    body: "Battle Arena goes public. Rules, categories and the arena spec drop together.",
    status: "done",
  },
  {
    date: "4 Jan 2027",
    title: "Registration Opens",
    body: "Lock in your team for the School or University category. Places are limited.",
    status: "next",
  },
  {
    date: "27 Jan 2027",
    title: "Registration Closes",
    body: "Final call. Brackets are drawn from the approved teams the moment entries close.",
    status: "upcoming",
  },
  {
    date: "8 Feb 2027",
    title: "Mini Battle",
    body: "Sumo combat in a circular ring at SLIIT New Building, 14th Floor.",
    status: "upcoming",
  },
  {
    date: "30 May 2027",
    title: "The Final Battle",
    body: "The headline event. Format and categories to be announced.",
    status: "upcoming",
  },
];

export type Category = {
  id: "school" | "university";
  label: string;
  headline: string;
  body: string;
  points: string[];
};

export const CATEGORIES: Category[] = [
  {
    id: "school",
    label: "School",
    headline: "School Category",
    body: "Your first step into robot combat. Build a sumo bot with your team, bring it to the ring, and learn what survives contact.",
    points: [
      "Open to students aged 13 – 19",
      "Teacher or guardian consent required for members under 18",
      "School name and supervising contact collected at registration",
      "Mini class: 1.5 kg or less",
    ],
  },
  {
    id: "university",
    label: "University",
    headline: "University Category",
    body: "Bring your sharpest build and your sharpest strategy. The university bracket runs its own ladder to its own champion.",
    points: [
      "Open to enrolled undergraduates",
      "University, faculty and student IDs collected at registration",
      "Valid student ID required at check-in",
      "Mini class: 1.5 kg or less",
    ],
  },
];

export type SponsorTier = {
  id: string;
  label: string;
  blurb: string;
  slots: number;
  /** Drives the metal treatment on the tier card. */
  metal: "exclusive" | "platinum" | "gold" | "silver" | "bronze";
};

export const SPONSOR_TIERS: SponsorTier[] = [
  {
    id: "exclusive",
    label: "Exclusive",
    blurb: "Sole headline partner. Top billing on the arena floor, the broadcast and this page.",
    slots: 1,
    metal: "exclusive",
  },
  {
    id: "platinum",
    label: "Platinum",
    blurb: "Premium placement across the event and every announcement.",
    slots: 2,
    metal: "platinum",
  },
  {
    id: "gold",
    label: "Gold",
    blurb: "Prominent branding in the arena and on match-day material.",
    slots: 3,
    metal: "gold",
  },
  {
    id: "silver",
    label: "Silver",
    blurb: "Branding across the venue and the sponsor wall.",
    slots: 4,
    metal: "silver",
  },
  {
    id: "bronze",
    label: "Bronze",
    blurb: "Supporting partner, credited across the event.",
    slots: 5,
    metal: "bronze",
  },
];

export type CommitteeMember = {
  /** TODO: replace with the real member name before launch. */
  name: string;
  role: string;
  /** TODO: drop a square photo into public/assets/committee/ and set the path. */
  photo: string | null;
};

export const COMMITTEE: CommitteeMember[] = [
  { name: "[Name]", role: "Event Chair", photo: null },
  { name: "[Name]", role: "Vice-Chair", photo: null },
  { name: "[Name]", role: "Secretary Lead", photo: null },
  { name: "[Name]", role: "Finance Lead", photo: null },
];

export const NAV_LINKS = [
  { href: "#event", label: "Event" },
  { href: "#categories", label: "Categories" },
  { href: "#timeline", label: "Timeline" },
  { href: "#sponsors", label: "Sponsors" },
  { href: "#committee", label: "Committee" },
] as const;
