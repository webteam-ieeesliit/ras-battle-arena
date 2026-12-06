import { registrationIsOpen, REGISTRATION_OPENS } from "@/lib/validation/registration";
import StarButton from "@/components/ui/StarButton";

/**
 * Registration entry point. The form itself is the next build phase
 * (SRS FR-2 … FR-5); until entries open on 16 Dec 2026 this states where
 * things stand rather than showing a form that cannot be submitted.
 */
export default function RegisterPage() {
  const open = registrationIsOpen();

  return (
    <main className="grid min-h-screen place-items-center px-6 py-24">
      <div className="card-bento w-full max-w-xl p-10 text-center">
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

        <div className="btn-group mt-8 flex flex-wrap justify-center gap-3">
          <a
            href="mailto:ieeerasbattlearenafinance@gmail.com?subject=Battle%20Arena%20Mini%20Battle%20registration"
            className="btn btn-primary"
          >
            Email the Committee
          </a>
          <StarButton href="/#categories">
            Check Eligibility
          </StarButton>
        </div>
      </div>
    </main>
  );
}
