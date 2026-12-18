/**
 * Landing-page content. Admins will eventually edit this through the admin
 * panel (FR-10); until the CMS exists this file is the single place to change
 * copy, dates and placeholder slots.
 */

export const EVENT = {
  name: "Battle Arena",
  tagline: "Build. Test. Battle.",
  organiser: "IEEE RAS Student Branch Chapter of SLIIT",
  pitch:
    "The premier robot-combat arena. School and University teams go circle to circle in Battle Arena's first Mini Battle — a sumo duel fought inside a ring where only one bot drives out.",
  /** Registration opens — 18 Dec 2026, 06:00 Asia/Colombo (UTC+05:30). Drives the countdown. */
  registrationOpensISO: "2026-12-19T06:00:00+05:30",
  /** Mini Battle kick-off — 8 Feb 2027, 00:00 Asia/Colombo (UTC+05:30). */
  miniBattleISO: "2027-02-08T00:00:00+05:30",
  venue: "SLIIT New Building, 14th Floor",
  registrationWindow: "19 Dec 2026 – 31 Jan 2027",
  emails: ["ieeerasbattlearenafinance@gmail.com", "ieeerassliit@gmail.com"],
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
    date: "19 Dec 2026",
    title: "Registration Open",
    body: "Lock in your team for the School or University category. Places are limited.",
    status: "next",
  },
  {
    date: "31 Jan 2027",
    title: "Registration Close",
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
    title: "Final Battle",
    body: "The headline event. Format and categories to be announced.",
    status: "upcoming",
  },
];

export type RegistrationStep = {
  step: number;
  title: string;
  body: string;
  /** Optional label and value rows shown under the text, such as bank details. */
  details?: { label: string; value: string }[];
};

/** Registration fee. Only University teams pay; School teams enter free. */
export const UNIVERSITY_REGISTRATION_FEE = "Rs. 2,500";

/** Where University teams pay the registration fee (shown on /register, step 3). */
export const PAYMENT_ACCOUNT = {
  bank: "Commercial Bank",
  branch: "Mount Lavinia",
  accountName: "M.N.Nafees",
  accountNumber: "8032482054",
} as const;

/** Shown on /register before a team picks its category (BA-17, FR-2, FR-5). */
export const REGISTRATION_STEPS: RegistrationStep[] = [
  {
    step: 1,
    title: "Check eligibility",
    body: "Review the School and University category requirements below to make sure your team and robot qualify.",
  },
  {
    step: 2,
    title: "Fill in the form",
    body: "Choose your category and complete the registration form with your team details, members, and required contacts.",
  },
  {
    step: 3,
    title: "Make the payment (University teams)",
    body: `University teams pay a registration fee of ${UNIVERSITY_REGISTRATION_FEE} to the bank account below. Take a photo of the payment slip and upload it in the slip upload section of the University registration form. There is no registration fee for School teams.`,
    details: [
      { label: "Registration fee", value: UNIVERSITY_REGISTRATION_FEE },
      { label: "Bank", value: PAYMENT_ACCOUNT.bank },
      { label: "Branch", value: PAYMENT_ACCOUNT.branch },
      { label: "Account name", value: PAYMENT_ACCOUNT.accountName },
      { label: "Account number", value: PAYMENT_ACCOUNT.accountNumber },
    ],
  },
  {
    step: 4,
    title: "Get the approval email",
    body: "Once organizers review your entry (and, for University teams, your payment slip), you will receive an approval email confirming your registration.",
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
      "University and student IDs collected at registration",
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
  /** Kept in the data but not shown on the page for now. */
  hidden?: boolean;
  /** Drives the metal treatment on the tier card. */
  metal: "title" | "platinum" | "gold" | "silver" | "bronze";
};

export const SPONSOR_TIERS: SponsorTier[] = [
  {
    id: "title",
    label: "Title",
    blurb: "Headline partner, open to any brand. Top billing on the arena floor and the broadcast.",
    slots: 1,
    hidden: true,
    metal: "title",
  },
  {
    id: "platinum",
    label: "Platinum",
    blurb: "Premium placement across the event and every announcement.",
    slots: 2,
    hidden: true,
    metal: "platinum",
  },
  {
    id: "gold",
    label: "Gold",
    blurb: "Prominent branding in the arena and on match-day material.",
    slots: 3,
    hidden: true,
    metal: "gold",
  },
  {
    id: "silver",
    label: "Silver",
    blurb: "Branding across the venue and the sponsor wall.",
    slots: 1,
    hidden: true,
    metal: "silver",
  },
  {
    id: "bronze",
    label: "Bronze",
    blurb: "Supporting partner, credited across the event.",
    slots: 3,
    hidden: true,
    metal: "bronze",
  },
];

export type Partner = {
  name: string;
  /** What they are partnering as, shown under the logo. */
  role: string;
  logo: string;
  width: number;
  height: number;
};

/** Confirmed partners with artwork in hand. Add the rest once their logos arrive. */
export const PARTNERS: Partner[] = [
  {
    name: "Healthy Corn",
    role: "Official Snack Partner",
    logo: "/assets/partners/healthy-corn.webp",
    width: 640,
    height: 640,
  },
  {
    name: "Morpho",
    role: "Official Clothing Partner",
    logo: "/assets/partners/morpho.webp",
    width: 800,
    height: 296,
  },
  {
    name: "FEMC",
    role: "Official Photography and Videography Partner",
    logo: "/assets/partners/femc.webp",
    width: 540,
    height: 367,
  },
  {
    name: "Lithu Villa",
    role: "Official Resort Partner",
    logo: "/assets/partners/lithu-villa.webp",
    width: 640,
    height: 640,
  },
  {
    name: "Pearl Bay",
    role: "Official Leisure Partner",
    logo: "/assets/partners/pearl-bay.webp",
    width: 700,
    height: 905,
  },
];

export type CommitteeMember = {
  name: string;
  role: string;
  /** Square photo under public/assets/committee/, or null for the placeholder silhouette. */
  photo: string | null;
  email: string;
};

export const COMMITTEE: CommitteeMember[] = [
  {
    name: "Sithum Ekanayaka",
    role: "Event Coordinator",
    photo: "/assets/committee/sithum.webp",
    email: "sithumekanayaka@ieee.org",
  },
  {
    name: "Tharaka Thilakarathne",
    role: "Event Chair",
    photo: "/assets/committee/tharaka.webp",
    email: "thilakarathneskth@gmail.com",
  },
  {
    name: "Lakitha Keshan",
    role: "Vice-Chair",
    photo: "/assets/committee/lakitha.webp",
    email: "lakithakeshan852004@gmail.com",
  },
  {
    name: "Nafees Nafar",
    role: "Finance Lead",
    photo: "/assets/committee/nafees.webp",
    email: "mnnafees2003colombo@gmail.com",
  },
];

export const NAV_LINKS = [
  { href: "#top", label: "Home" },
  { href: "#categories", label: "Competitions" },
  { href: "#timeline", label: "Timeline" },
  { href: "#sponsors", label: "Partners" },
  { href: "#committee", label: "Committee" },
  { href: "#contact", label: "Contact" },
] as const;

/**
 * Hero copy, the two event banners and the scroll-scrubbed battle video.
 */
export const HERO = {
  eyebrow: "IEEE RAS SLIIT Presents",
  /** Shown as two lines, as in the design. */
  description: [
    "A robotics combat event series by",
    "IEEE RAS Student Branch Chapter of SLIIT.",
  ],
  primaryCta: { label: "Register for Mini Battle", href: "/register" },
  secondaryCta: { label: "Explore Competitions", href: "#categories" },
  /**
   * The robot fight, played frame by frame on a canvas as the visitor
   * scrolls. The source PNGs live in public/hero-video-frames; `npm run
   * frames` turns them into the WebP sets and manifest.json under `base`.
   */
  frames: {
    base: "/hero-frames",
    /**
     * Frame numbers (1-based, as in the source file names) for the fight's
     * key moments, so the lighting reacts on the real collision. Update them
     * if the sequence is replaced.
     */
    impactFrame: 32,
  },
} as const;

export type TeamLead = {
  name: string;
  role: "Lead" | "Co-Lead";
  team: string;
  photo: string;
};

export const TEAM_LEADS: readonly TeamLead[] = [
  { name: "Nafees Nafar", role: "Lead", team: "Finance", photo: "/assets/teams/nafees-nafar.webp" },
  { name: "Dumindu Kariyawasam", role: "Co-Lead", team: "Finance", photo: "/assets/teams/dumindu-kariyawasam.webp" },
  { name: "Pabasara Kavishan", role: "Co-Lead", team: "Finance", photo: "/assets/teams/pabasara-kavishan.webp" },
  { name: "Neluki Saseka", role: "Lead", team: "Secretary", photo: "/assets/teams/neluki-saseka.webp" },
  { name: "Akasha Withanage", role: "Co-Lead", team: "Secretary", photo: "/assets/teams/akasha-withanage.webp" },
  { name: "Lasindu Mihisara", role: "Lead", team: "Program and Event Handling", photo: "/assets/teams/lasindu-mihisara.webp" },
  { name: "Thisasni Iddamalgoda", role: "Co-Lead", team: "Program and Event Handling", photo: "/assets/teams/thisasni-iddamalgoda.webp" },
  { name: "Kaveesha Anujith", role: "Lead", team: "Logistics", photo: "/assets/teams/kaveesha-anujith.webp" },
  { name: "Thimira Perera", role: "Co-Lead", team: "Logistics", photo: "/assets/teams/thimira-perera.webp" },
  { name: "A. Sharvessh Alakaraj", role: "Lead", team: "Publicity", photo: "/assets/teams/sharvessh-alakaraj.webp" },
  { name: "Jesuyaan Sivarasa", role: "Co-Lead", team: "Publicity", photo: "/assets/teams/jesuyaan-sivarasa.webp" },
  { name: "Ashan Induranga", role: "Lead", team: "Design", photo: "/assets/teams/ashan-induranga.webp" },
  { name: "Sahan Nethumina", role: "Co-Lead", team: "Design", photo: "/assets/teams/sahan-nethumina.webp" },
];
