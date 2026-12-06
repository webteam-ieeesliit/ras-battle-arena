import {
  registrationIsOpen,
  REGISTRATION_OPENS,
  REGISTRATION_CLOSES,
} from "@/lib/validation/registration";
import CountdownTimer from "@/components/sections/CountdownTimer";

/**
 * Registration entry point. The form itself is the next build phase
 * (SRS FR-2 … FR-5); until entries open on 16 Dec 2026 this states where
 * things stand rather than showing a form that cannot be submitted.
 */
export default function RegisterPage() {
  const open = registrationIsOpen();

  return (
    <main className="grid min-h-screen place-items-center px-6 py-24">
      <div className="card-bento w-full max-w-xl p-5 text-center sm:p-10">
        <h1 className="font-display text-3xl text-chrome sm:text-4xl">
          {open ? "REGISTRATION IS OPEN" : "REGISTRATION OPENS SOON"}
        </h1>

        <p className="mt-5 text-light-grey">
          {open
            ? "The entry form is being finalised. Email the committee and we will send it to you directly."
            : `Entries open ${REGISTRATION_OPENS.toLocaleDateString("en-GB", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })} and close on 31 January 2027.`}
        </p>

        {/* Counts down to the opening, then to the close once entries are open */}
        <div className="mt-8">
          <span className="label mb-4 block">
            {open ? "Registration closes in" : "Registration opens in"}
          </span>
          <CountdownTimer
            targetISO={(open ? REGISTRATION_CLOSES : REGISTRATION_OPENS).toISOString()}
          />
        </div>
      </div>
    </main>
  );
}
