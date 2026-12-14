import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Blocks } from "@/components/Blocks";
import { CaseHero } from "@/components/CaseHero";
import { CaseNav } from "@/components/CaseNav";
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

  // The project that follows this one (wrapping round), never the one that's open.
  const all = await getIndexItems(project.category);
  const index = all.findIndex((p) => p.slug === slug);
  const others = [...all.slice(index + 1), ...all.slice(0, Math.max(0, index))].filter((p) => p.slug !== slug).slice(0, 3);
  const back = project.category === "digital-mark" ? "/" : `/${project.category}`;

  return (
    <div className="relative min-h-screen">
      <CaseHero
        title={project.title}
        headline={project.headline || undefined}
        headlineLead={project.headlineLead || undefined}
        year={project.year}
        background={project.header.background}
        backgroundTo={project.header.backgroundTo || undefined}
        textColor={project.header.textColor}
      />
      <main className="relative z-[1] pb-[clamp(120px,9.26vw,160px)]">
        <Blocks blocks={project.blocks} />
        {/* reaching this turns the pill into "Next project" */}
        <div id="case-end" aria-hidden className="h-px" />
      </main>
      <CaseNav
        title={project.indexTitle || project.title}
        backHref={back}
        next={others[0] ? { slug: others[0].slug, title: others[0].title } : null}
      />
    </div>
  );
}
