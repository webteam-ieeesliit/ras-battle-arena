import CategoryRegistration from "../CategoryRegistration";
import RegistrationForm from "../RegistrationForm";
import { registerSchool } from "./actions";

export const dynamic = "force-dynamic";

export default function SchoolRegistrationPage() {
  return (
    <CategoryRegistration category="school">
      <RegistrationForm category="school" action={registerSchool} />
    </CategoryRegistration>
  );
}
