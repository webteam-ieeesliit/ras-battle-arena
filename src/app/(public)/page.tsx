import Nav from "@/components/layout/Nav";
import SmoothScroll from "@/components/layout/SmoothScroll";
import Footer from "@/components/layout/Footer";
import Hero from "@/components/sections/Hero";
import CountdownBand from "@/components/sections/CountdownBand";
import EventPitch from "@/components/sections/EventPitch";
import BotDivider from "@/components/sections/BotDivider";
import Categories from "@/components/sections/Categories";
import Timeline from "@/components/sections/Timeline";
import Sponsors from "@/components/sections/Sponsors";
import Committee from "@/components/sections/Committee";
import TeamLeads from "@/components/sections/TeamLeads";
import RegisterCta from "@/components/sections/RegisterCta";

/**
 * The teaser landing page. Every pre-launch section lives here on one scroll —
 * the separate routes under (public) stay as placeholders for the full build.
 */
export default function HomePage() {
  return (
    <>
      <SmoothScroll />
      <Nav />
      <main>
        <Hero />
        <CountdownBand />
        <EventPitch />
        <BotDivider />
        <Categories />
        <Timeline />
        <Sponsors />
        <BotDivider
          bots={[
            { src: "/assets/images/bots/bot-hook-forks.webp", width: 800, height: 533, side: "left" },
            { src: "/assets/images/bots/bot-dreadnought.webp", width: 900, height: 600, side: "right" },
          ]}
        />
        <Committee />
        <TeamLeads />
        <RegisterCta />
      </main>
      <Footer />
    </>
  );
}
