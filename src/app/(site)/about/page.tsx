import type { Metadata } from "next";
import { AboutHero } from "@/components/AboutHero";
import { ExperienceRow } from "@/components/ExperienceRow";
import { FlipTile } from "@/components/FlipTile";
import { MediaTile } from "@/components/Media";
import { Reveal } from "@/components/Reveal";
import { SiteNav } from "@/components/SiteNav";
import { Manifesto } from "@/components/Manifesto";
import { Sun } from "@/components/Sun";
import { getHome, reader } from "@/lib/content";

export const metadata: Metadata = { title: "About" };

const heading = "mb-6 text-[17px] leading-none text-muted";

export default async function AboutPage() {
  const [about, home] = await Promise.all([reader.singletons.about.read(), getHome()]);
  if (!about) return null;

  return (
    <>
      <SiteNav />
      <main>
        <AboutHero image={about.heroImage} video={about.heroVideo} labels={about.heroLabels} />

        {/* Intro — two red Monorama columns */}
        <section className="px-[var(--gutter)] py-[clamp(96px,17.77vw,307px)]">
          <div className="mx-auto grid max-w-[1568px] gap-y-10 md:grid-cols-2">
            {about.intro.map((text, i) => (
              <Reveal key={i} delay={i * 0.12} className="flex justify-center md:px-8">
                <p className="mono-copy max-w-[644px]">{text}</p>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Gallery */}
        <section className="grid gap-[clamp(10px,1.16vw,20px)] px-[var(--gutter)] md:grid-cols-2">
          {about.gallery.map((tile, i) =>
            !tile.image ? null : tile.flip && about.races.sections.length ? (
              <FlipTile
                key={i}
                src={tile.image}
                alt={tile.alt}
                background={tile.background}
                position={tile.focus}
                label={about.races.label || "Flip me"}
                sections={about.races.sections}
              />
            ) : (
              <MediaTile key={i} src={tile.image} alt={tile.alt} background={tile.background} position={tile.focus} aspect="1 / 1" sizes="(max-width: 768px) 100vw, 46vw" />
            )
          )}
        </section>

        {/* Services · Experience · Contact */}
        <section id="contact" className="scroll-mt-8 px-[var(--gutter)] pb-[clamp(64px,9.26vw,160px)] pt-[clamp(80px,11.57vw,200px)]">
          <div className="grid gap-x-8 gap-y-14 font-headline md:grid-cols-2 lg:grid-cols-[396fr_528fr_442fr_202fr] lg:gap-x-0">
            <Reveal className="lg:pr-4">
              <h2 className={heading}>Services</h2>
              <ul className="flex flex-col gap-6 text-[15px] leading-[1.2]">
                {about.services.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={0.08}>
              <h2 className={heading}>Experience</h2>
              <ul className="flex flex-col gap-6 lg:pr-[28%]">
                {about.experience.map((e) => (
                  <ExperienceRow key={e.company} company={e.company} years={e.years} />
                ))}
              </ul>
            </Reveal>
            <Reveal delay={0.16} className="lg:pr-4">
              <h2 className={heading}>Contact</h2>
              {/* Holds three rows so the links line up with rows 4–5 of Services / Experience */}
              <p className="text-[15px] leading-[1.2] lg:min-h-[calc(3*1.2em+48px)]">{about.contactText}</p>
              <ul className="mt-8 grid lg:mt-6 grid-cols-2 gap-x-5 gap-y-6 text-[15px] leading-[1.2]">
                {about.socials.slice(0, 1).map((s) => (
                  <SocialLink key={s.label} {...s} />
                ))}
                {about.email ? (
                  <li>
                    <a href={`mailto:${about.email}`} className="link-underline">
                      {about.email}
                    </a>
                  </li>
                ) : null}
                {about.socials.slice(1).map((s) => (
                  <SocialLink key={s.label} {...s} />
                ))}
              </ul>
            </Reveal>
            <div className="flex lg:justify-end">
              <Sun className="size-[202px] cursor-pointer" />
            </div>
          </div>
        </section>

        <div className="mx-[var(--gutter)] mb-[clamp(80px,9.26vw,160px)] h-px bg-black/15" />

        <Manifesto text={home.manifesto} />
      </main>
    </>
  );
}

function SocialLink({ label, url }: { label: string; url: string | null }) {
  return (
    <li>
      <a href={url ?? "#"} target="_blank" rel="noreferrer" className="group">
        {label}{" "}
        <span className="link-arrow font-light">
          ↗
        </span>
      </a>
    </li>
  );
}
