import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import Reveal from "@/components/Reveal";

const title = "3S Land Developers: a bilingual website for a land-development business";
const description =
  "How AN Digital Studio built an English and Bengali website for 3S Land Developers, with a project gallery, plot information, a payment estimator and WhatsApp enquiries.";

export const metadata: Metadata = {
  title: "3S Land Developers case study",
  description,
  alternates: { canonical: "/work/3s-land-developers" },
  openGraph: {
    type: "article",
    siteName: "AN Digital Studio",
    images: [{ url: "/3s-mockup-v2.png", alt: "3S Land Developers bilingual website" }],
    title,
    description,
    url: "https://www.andigitalstudio.com/work/3s-land-developers",
  },
};

const sections = [
  {
    heading: "The client",
    body: "3S Land Developers is a land-development business in Bangladesh that needed a site in both English and Bengali, built around its featured project.",
  },
  {
    heading: "What we built",
    body: "A Next.js website in English and Bengali, with a language switch. It has a project gallery, plot sizes and planning information, and a payment estimator where a visitor picks a plot size and sees an illustrative estimate. The enquiry form asks for a name, a phone number and the topic, such as a plot size, and opens a WhatsApp message with those details already filled in.",
  },
  {
    heading: "After launch",
    body: "The site is on a monthly care plan. In December we added a “prefer to call?” option beside WhatsApp, search markup so Google can read the business’s name, address and contact details, and a tidy-up of the code so changes are easier to make safely.",
  },
  {
    heading: "What we have not measured",
    body: "We do not yet have enquiry counts for this site, so we make no claim about how many more enquiries it brings. The client has described the result in their own words in their Clutch review.",
  },
  {
    heading: "Why it matters for UK trades",
    body: "The same ideas carry over: say clearly what you do, show real work, and make the first enquiry easy from a phone.",
  },
];

export default function ThreeSCaseStudyPage() {
  return (
    <main className="flex min-h-screen flex-col bg-[#f5f7fc]">
      <SiteHeader />

      <article className="container-shell py-16 sm:py-24">
        <Reveal variant="left">
          <p className="section-kicker">Client project · Real estate · Bangladesh</p>
          <h1 className="mt-5 max-w-4xl text-4xl font-semibold leading-[1.08] tracking-[-.05em] text-slate-950 sm:text-5xl">
            {title}
          </h1>
        </Reveal>

        <div className="relative mt-10 aspect-[16/9] max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
          <Image
            src="/3s-mockup-v2.png"
            alt="3S Land Developers bilingual real-estate website"
            fill
            preload
            sizes="(max-width: 896px) 92vw, 896px"
            className="object-cover object-top"
          />
        </div>

        <div className="mt-12 max-w-3xl space-y-10">
          {sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-2xl font-bold tracking-tight text-slate-950">{section.heading}</h2>
              <p className="mt-3 text-base leading-7 text-slate-600">{section.body}</p>
            </section>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-3 sm:flex-row">
          <Link href="/audit" className="button-primary button-large">
            Request a review <span aria-hidden="true">↗</span>
          </Link>
          <a
            href="https://www.3slanddevelopers.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="button-secondary button-large"
          >
            Visit the live site <span aria-hidden="true">↗</span>
          </a>
        </div>
      </article>

      <SiteFooter />
    </main>
  );
}
