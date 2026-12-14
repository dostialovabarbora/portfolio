import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Blocks } from "@/components/Blocks";
import { CaseHero } from "@/components/CaseHero";
import { CaseNav } from "@/components/CaseNav";
import { CloseButton } from "@/components/CloseButton";
import { OtherProjects } from "@/components/ProjectIndex";
import { getIndexItems, getProjects, reader } from "@/lib/content";

export async function generateStaticParams() {
  const projects = await getProjects();
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const project = await reader.collections.projects.read(slug);
  return { title: project?.title, description: project?.headline || project?.tagline };
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = await reader.collections.projects.read(slug);
  if (!project || !project.published) notFound();

  // The three projects that follow this one (wrapping round), never the one that's open.
  const all = await getIndexItems(project.category);
  const index = all.findIndex((p) => p.slug === slug);
  const others = [...all.slice(index + 1), ...all.slice(0, Math.max(0, index))].filter((p) => p.slug !== slug).slice(0, 3);
  const back = project.category === "digital-mark" ? "/" : `/${project.category}`;

  return (
    <div className="relative min-h-screen">
      <CloseButton href={back} />
      <CaseHero
        title={project.title}
        headline={project.headline || undefined}
        headlineLead={project.headlineLead || undefined}
        year={project.year}
        background={project.header.background}
        backgroundTo={project.header.backgroundTo || undefined}
        textColor={project.header.textColor}
      />
      <main className="relative z-[1]">
        <Blocks blocks={project.blocks} />
      </main>
      <div id="case-end" className="relative z-[1] bg-sand">
        <OtherProjects items={others} />
      </div>
      <CaseNav
        title={project.indexTitle || project.title}
        backHref={back}
        next={others[0] ? { slug: others[0].slug, title: others[0].title } : null}
      />
    </div>
  );
}
