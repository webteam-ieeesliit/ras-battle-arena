import {
  registrationIsOpen,
  REGISTRATION_OPENS,
  REGISTRATION_CLOSES,
} from "@/lib/validation/registration";
import CountdownTimer from "@/components/sections/CountdownTimer";
import StarButton from "@/components/ui/StarButton";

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
  const heading = open ? "Registration is open" : upcoming ? "Registration opens soon" : "Registration is closed";
  const openingDate = sriLankaDate.format(REGISTRATION_OPENS);
  const closingDate = sriLankaDate.format(REGISTRATION_CLOSES);

  return (
    <main className="grid min-h-screen place-items-center px-6 py-24">
      <div className="card-bento w-full max-w-2xl p-5 text-center sm:px-8 sm:py-10">
        <h1 className="font-display text-3xl uppercase text-chrome sm:text-4xl">{heading}</h1>

        <p className="mt-5 text-light-grey">
          {open && "Choose your category to enter."}
          {upcoming && ("Entries open " + openingDate + " and close on " + closingDate + ".")}
          {!open && !upcoming && ("Entries closed on " + closingDate + ".")}
        </p>

        {open && (
          <div className="btn-group mt-8 flex flex-wrap justify-center gap-3">
            <StarButton href="/register/school">School team</StarButton>
            <StarButton href="/register/university">University team</StarButton>
          </div>
        )}

        {(open || upcoming) && (
          <div className="mt-8">
            <span className="label mb-4 block">
              {open ? "Registration closes in" : "Registration opens in"}
            </span>
            <CountdownTimer targetISO={(open ? REGISTRATION_CLOSES : REGISTRATION_OPENS).toISOString()} />
          </div>
        )}
      </div>
    </main>
  );
}
