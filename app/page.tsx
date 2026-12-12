import SiteHeader from "@/components/shared/SiteHeader";
import SiteFooter from "@/components/shared/SiteFooter";
import Hero from "@/components/home/Hero";
import HowItWorks from "@/components/home/HowItWorks";
import WhatsInside from "@/components/home/WhatsInside";
import AiModels from "@/components/home/AiModels";
import Faq from "@/components/home/Faq";
import ClosingCta from "@/components/home/ClosingCta";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <HowItWorks />
        <WhatsInside />
        <AiModels />
        <Faq />
        <ClosingCta />
      </main>
      <SiteFooter />
    </>
  );
}
