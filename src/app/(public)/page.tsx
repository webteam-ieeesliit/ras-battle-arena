import Nav from "@/components/layout/Nav";
import Footer from "@/components/layout/Footer";
import Hero from "@/components/sections/Hero";
import CountdownBand from "@/components/sections/CountdownBand";
import EventPitch from "@/components/sections/EventPitch";
import Categories from "@/components/sections/Categories";
import Timeline from "@/components/sections/Timeline";
import Sponsors from "@/components/sections/Sponsors";
import Committee from "@/components/sections/Committee";
import RegisterCta from "@/components/sections/RegisterCta";

/**
 * The teaser landing page. Every pre-launch section lives here on one scroll —
 * the separate routes under (public) stay as placeholders for the full build.
 */
export default function HomePage() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <CountdownBand />
        <EventPitch />
        <Categories />
        <Timeline />
        <Sponsors />
        <Committee />
        <RegisterCta />
      </main>
      <Footer />
    </>
  );
}
