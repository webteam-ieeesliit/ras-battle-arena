import CategoryRegistration from "../CategoryRegistration";
import UniversityRegistrationForm from "./UniversityRegistrationForm";

export const dynamic = "force-dynamic";

export default function UniversityRegistrationPage() {
  return (
    <CategoryRegistration category="university">
      <UniversityRegistrationForm />
    </CategoryRegistration>
  );
}
