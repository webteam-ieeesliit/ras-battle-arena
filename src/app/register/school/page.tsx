import CategoryRegistration from "../CategoryRegistration";
import { registerSchool } from "./actions";

export const dynamic = "force-dynamic";

export default function SchoolRegistrationPage() {
  return <CategoryRegistration category="school" action={registerSchool} />;
}