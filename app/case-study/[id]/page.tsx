import { notFound } from 'next/navigation';
import Link from 'next/link';
import { projectData, projectOrder, stationForProject } from '@/lib/projectData';
import { ChapterView, FigureView, Inline, Stats, numeral } from '@/components/case-study/Blocks';

interface PageProps {
  params: Promise<{ id: string }>;
}

export function generateStaticParams() {
  return projectOrder.map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const project = projectData[id];
  if (!project) return { title: 'Case study not found' };
  return { title: `${project.title} | Erin Scott`, description: project.summary };
}

/** The full case study, laid out like a catalogue entry. */
export default async function CaseStudyPage({ params }: PageProps) {
  const { id } = await params;
  const project = projectData[id];
  if (!project) notFound();

  const index = projectOrder.indexOf(id);
  const nextId = projectOrder[(index + 1) % projectOrder.length];
  const next = projectData[nextId];
  const station = stationForProject(id);
  const back = station ? `/#${station}` : '/';

  const meta = [
    { label: 'Role', value: project.role },
    project.team ? { label: 'Team', value: project.team } : null,
    { label: 'Year', value: project.year },
    { label: 'Tools', value: project.tools.join(', ') },
  ].filter((m): m is { label: string; value: string } => m !== null);

  return (
    <article className="cs-figures min-h-screen bg-ink pb-24 text-ivory">
      {/* Title */}
      <header className="mx-auto max-w-6xl px-4 pt-28 md:px-8 md:pt-36">
        <Link href={back} className="text-xs uppercase tracking-[0.2em] text-ivory/50 hover:text-gilt-200">
          ← Return to the gallery
        </Link>
        <p className="roman mt-10 text-sm text-gilt-300">
          Opus {numeral(index)} · {project.client} · {project.year}
          {project.wip ? ' · in progress' : ''}
        </p>
        <h1 className="mt-3 max-w-4xl font-display text-5xl leading-[0.95] md:text-7xl">{project.title}</h1>
        <p className="mt-6 max-w-3xl font-display text-2xl italic leading-snug text-ivory/75 md:text-3xl">{project.subtitle}</p>
        <dl className="mt-10 grid gap-x-8 gap-y-5 border-t border-ivory/10 pt-6 sm:grid-cols-2 lg:grid-cols-4">
          {meta.map((m) => (
            <div key={m.label}>
              <dt className="roman text-xs text-ivory/45">{m.label}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-ivory/80">{m.value}</dd>
            </div>
          ))}
        </dl>
      </header>

      {/* Cover and results */}
      <div className="mx-auto mt-12 max-w-6xl space-y-6 px-4 md:px-8">
        <FigureView figure={project.cover} compact={false} sizes="(max-width: 1200px) 100vw, 1150px" />
        <Stats items={project.impacts} />
      </div>

      {/* Chapters, with a sticky index on wide screens */}
      <div className="mx-auto mt-20 grid max-w-6xl gap-12 px-4 md:grid-cols-[13rem_1fr] md:px-8 lg:gap-20">
        <nav aria-label="Chapters" className="hidden md:block">
          <div className="sticky top-28">
            <p className="roman text-xs text-ivory/45">Contents</p>
            <ol className="mt-4 space-y-3">
              {project.chapters.map((c, i) => (
                <li key={c.id}>
                  <a href={`#chapter-${c.id}`} className="flex gap-3 text-sm text-ivory/60 hover:text-ivory">
                    <span className="w-8 shrink-0 font-display italic text-gilt-300">{numeral(i)}</span>
                    <span className="leading-snug">{c.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </nav>

        <div className="max-w-3xl space-y-24">
          <p className="font-display text-2xl leading-snug text-ivory md:text-[1.75rem]">
            <Inline text={project.summary} />
          </p>
          {project.chapters.map((c, i) => (
            <ChapterView key={c.id} chapter={c} index={i} />
          ))}
        </div>
      </div>

      {/* Onward */}
      <footer className="mx-auto mt-28 max-w-6xl px-4 md:px-8">
        <div className="grid gap-px border border-ivory/10 bg-ivory/10 md:grid-cols-2">
          <Link href={back} className="group bg-ink p-8 transition-colors hover:bg-gilt-400/[0.04]">
            <p className="roman text-xs text-ivory/45">Back</p>
            <p className="mt-2 font-display text-3xl text-ivory group-hover:text-gilt-100">Return to the gallery</p>
          </Link>
          <Link href={`/case-study/${nextId}`} className="group bg-ink p-8 text-right transition-colors hover:bg-gilt-400/[0.04]">
            <p className="roman text-xs text-ivory/45">Next work</p>
            <p className="mt-2 font-display text-3xl text-ivory group-hover:text-gilt-100">{next.title} →</p>
          </Link>
        </div>
      </footer>
    </article>
  );
}
