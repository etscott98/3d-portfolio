import Image from 'next/image';
import Link from 'next/link';
import GalleryBackdrop from '@/components/gallery/GalleryBackdrop';
import StationTracker from '@/components/gallery/StationTracker';
import Station from '@/components/home/Station';
import Curator from '@/components/home/Curator';
import AskCuratorButton from '@/components/home/AskCuratorButton';
import CuratorDock from '@/components/home/CuratorDock';
import ExploreButton from '@/components/home/ExploreButton';
import CuratorThumb from '@/components/home/CuratorThumb';
import { visualFor } from '@/lib/curatorVisual';
import AskAboutButton from '@/components/home/AskAboutButton';
import CaseStudyReader from '@/components/gallery/CaseStudyReader';
import { projectData, workGroups } from '@/lib/projectData';
import { site, about, skills, testimonials } from '@/lib/content';

const firstSide = workGroups.find((g) => g.kind === 'side')?.id;

// Server-rendered: all copy is in the HTML for search engines and first paint.
// Only the 3D backdrop, the scroll tracker and the chat run on the client.
export default function Home() {
  return (
    <>
      <GalleryBackdrop />
      <StationTracker />
      <CuratorDock />
      <CaseStudyReader />

      {/* A flex column so the curator can reorder rooms with CSS `order`. */}
      <div data-gallery className="relative z-10 flex flex-col">
        <Station id="entrance" height="h-[240vh]" width="xl" eyebrow={false}>
          {/* Name and role show in the header; the plaque is the curator's alone. */}
          <h1 className="sr-only">
            {site.name}, {site.role}
          </h1>
          <Curator />
          <p className="hero-extra roman mt-4 animate-pulse text-xs text-ivory/40">Or scroll to walk the gallery</p>
        </Station>

        {workGroups.map((group) => (
          <Station
            key={group.id}
            id={`work-${group.id}`}
            anchor={group.id === workGroups[0].id ? 'work' : group.id === firstSide ? 'side-projects' : undefined}
          >
            {group.projects.length === 1 ? (
              <ProjectPlaque id={group.projects[0]} kind={group.kind} />
            ) : (
              <GroupPlaque title={group.title} blurb={group.blurb} ids={group.projects} />
            )}
          </Station>
        ))}

        <Station id="tools" anchor="skills" width="wide" dock="bottom">
          <h2 className="font-display text-4xl text-ivory md:text-5xl">Tools of the trade</h2>
          <div className="mt-6 grid gap-8 md:grid-cols-3">
            {skills.map((col) => (
              <div key={col.title}>
                <p className="font-display text-sm italic text-gilt-300/80">{col.instrument}</p>
                <h3 className="roman mt-0.5 text-sm text-gilt-200">{col.title}</h3>
                <ul className="mt-3 space-y-2">
                  {col.items.map((item) => (
                    <li key={item} className="flex gap-3 text-sm text-ivory/75">
                      <span className="mt-2 h-1 w-1 shrink-0 rotate-45 bg-gilt-400" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Station>

        <Station id="testimonials" width="lg">
          <h2 className="font-display text-4xl text-ivory md:text-5xl">In their words</h2>
          {/* Stacked, not in columns: the plaque has half the screen, and quotes need room to breathe. */}
          <div className="mt-6 divide-y divide-ivory/10">
            {testimonials.map((t) => (
              <figure key={t.org} className="py-5 first:pt-0 last:pb-0">
                <blockquote className="relative pl-7 font-display text-lg italic leading-snug text-ivory/85 md:text-xl">
                  <span aria-hidden className="absolute -top-1 left-0 font-display text-4xl not-italic leading-none text-gilt-400/70">
                    “
                  </span>
                  {t.quote}
                </blockquote>
                <figcaption className="mt-2.5 pl-7 text-xs text-ivory/50">
                  <span className="text-gilt-300/90">{t.org}</span> · {t.author}
                </figcaption>
              </figure>
            ))}
          </div>
        </Station>

        <Station id="about" anchor="about">
          <div className="flex items-center gap-6">
            {/* A cameo, like a portrait miniature: oval, with a fine gilt rim. */}
            <div className="relative h-36 w-28 shrink-0 overflow-hidden rounded-[50%] ring-1 ring-gilt-400/60 ring-offset-4 ring-offset-ink md:h-44 md:w-[8.5rem]">
              <Image src="/assets/images/profile/portrait-face.webp" alt="Erin Scott among white roses" fill sizes="(min-width: 768px) 136px, 112px" className="object-cover object-center" />
            </div>
            {/* Her motto is the heading. */}
            <h2 className="font-display text-2xl italic leading-snug text-ivory md:text-[1.7rem]">{site.tagline.join(' ')}</h2>
          </div>
          <p className="mt-5 text-sm leading-relaxed text-ivory/75 md:text-base">{about.body}</p>
          <ul aria-label="Things I love" className="mt-4 flex flex-wrap gap-2">
            {about.likes.map((l) => (
              <li key={l} className="rounded-full border border-gilt-400/25 px-3 py-1 text-xs text-ivory/70">
                {l}
              </li>
            ))}
          </ul>
          <dl className="mt-5 space-y-3 border-t border-ivory/10 pt-5 md:mt-6 md:pt-6">
            {about.timeline.map((t, i) => (
              <div key={t.year} className={`grid-cols-[3.5rem_1fr] gap-3 ${i < 2 ? 'grid' : 'hidden md:grid'}`}>
                <dt className="font-display text-lg text-gilt-300">{t.year}</dt>
                <dd className="text-sm text-ivory/70">
                  <span className="text-ivory">{t.title}.</span> {t.text}
                </dd>
              </div>
            ))}
          </dl>
        </Station>

        <Station id="contact" anchor="contact" height="h-[220vh]" width="lg">
          <div>
            <div>
              <h2 className="font-display text-4xl text-ivory md:text-5xl">Let&rsquo;s talk</h2>
              <p className="mt-4 text-ivory/70">
                Questions about my work, process or availability? Write to me directly, or ask the curator.
              </p>
              <ul className="mt-6 space-y-2 text-sm">
                <li>
                  <a className="text-gilt-300 hover:text-gilt-200" href={`mailto:${site.email}`}>
                    {site.email}
                  </a>
                </li>
                <li>
                  <a className="text-ivory/70 hover:text-ivory" href={site.links.linkedin} target="_blank" rel="noreferrer">
                    LinkedIn
                  </a>
                </li>
                <li>
                  <a className="text-ivory/70 hover:text-ivory" href={site.links.github} target="_blank" rel="noreferrer">
                    GitHub
                  </a>
                </li>
              </ul>
              <div className="mt-8">
                <AskCuratorButton />
              </div>
            </div>
          </div>
        </Station>
      </div>
    </>
  );
}

/** A single case study: title, summary, headline numbers, and ways in. */
function ProjectPlaque({ id, kind }: { id: string; kind: 'client' | 'side' }) {
  const p = projectData[id];
  return (
    <>
      <p className="font-display text-sm italic text-ivory/50">
        {kind === 'side' ? 'Side project' : 'Client work'} · {p.year}
        {p.wip ? ' · in progress' : ''}
      </p>
      <h2 className="mt-1 font-display text-3xl leading-tight text-ivory md:text-4xl">{p.title}</h2>
      <p className="mt-3 text-sm text-ivory/70 md:text-base">{p.subtitle}</p>
      <ul className="mt-5 hidden flex-wrap gap-2 md:flex">
        {p.tags.slice(0, 3).map((tag, i) => (
          <li key={`${tag}-${i}`} className="border border-ivory/15 px-2.5 py-1 text-xs text-ivory/70">
            {tag}
          </li>
        ))}
      </ul>
      <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-ivory/10 pt-4 md:mt-6 md:pt-5">
        {p.impacts.slice(0, 3).map((s, i) => (
          <div key={`${s.label}-${i}`}>
            <dt className="font-display text-2xl text-gilt-300">{s.value}</dt>
            <dd className="mt-1 text-xs leading-snug text-ivory/60">{s.label}</dd>
          </div>
        ))}
      </dl>
      <WaysIn id={id} />
    </>
  );
}

/**
 * Several case studies from one client. Each is its own card (picture,
 * numeral, headline number, ways in), hung from a gilt rail that runs down
 * from the company's name, so they read as separate pieces of one tenure.
 */
function GroupPlaque({ title, blurb, ids }: { title: string; blurb?: string; ids: string[] }) {
  const years = ids.map((id) => projectData[id].year).sort();
  const span = years[0] === years[years.length - 1] ? years[0] : `${years[0]}–${years[years.length - 1]}`;
  // "FloLogic Dashboard MVP" under FloLogic reads as "Dashboard MVP".
  const short = (t: string) => (t.startsWith(`${title} `) ? t.slice(title.length + 1) : t);
  return (
    <>
      <p className="font-display text-sm italic text-ivory/50">Client work · {span}</p>
      <h2 className="mt-1 font-display text-3xl leading-tight text-ivory md:text-4xl">{title}</h2>
      {blurb && <p className="mt-3 hidden text-sm text-ivory/70 md:block md:text-base">{blurb}</p>}

      <p className="roman mt-4 md:mt-6 text-xs text-gilt-300/80">
        {ids.length} case studies from my time at {title}
      </p>
      <ol className="relative mt-3 space-y-2.5 border-l border-gilt-400/35 pl-5">
        {ids.map((id, i) => {
          const p = projectData[id];
          const lead = p.impacts[0];
          return (
            <li key={id} className="relative">
              {/* A node on the rail for each study. */}
              <span aria-hidden className="absolute left-[calc(-1.25rem_-_0.5px)] top-7 h-2 w-2 -translate-x-1/2 rotate-45 border border-gilt-400/70 bg-ink" />
              <div className="border border-ivory/10 bg-black/30 p-3 transition-colors hover:border-gilt-400/40">
                <div className="flex items-start gap-4">
                  <ExploreButton project={id} className="group shrink-0" aria-label={`Explore ${p.title}`}>
                    <CuratorThumb visual={visualFor({ type: 'open', project: id }, p.title)} compact />
                  </ExploreButton>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-gilt-300/80">
                      Case study {ROMAN[i]} · {p.year}
                    </p>
                    <ExploreButton project={id} className="mt-0.5 block text-left font-display text-lg leading-tight text-ivory transition-colors hover:text-gilt-100 md:text-xl">
                      {short(p.title)}
                    </ExploreButton>
                    <p className="mt-0.5 hidden text-xs leading-snug text-ivory/55 md:line-clamp-1">{p.subtitle}</p>
                    <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      {lead && (
                        <p className="min-w-0 truncate text-xs text-ivory/55">
                          <span className="font-display text-base text-gilt-300">{lead.value}</span> {lead.label}
                        </p>
                      )}
                      <span className="flex shrink-0 items-center gap-4 text-[11px] uppercase tracking-[0.18em]">
                        <ExploreButton project={id} className="uppercase text-gilt-200 hover:text-gilt-100">
                          Explore →
                        </ExploreButton>
                        <Link href={`/case-study/${id}`} aria-label={`${p.title}: full case study`} className="text-ivory/45 hover:text-ivory">
                          Page ↗
                        </Link>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

/** Read the case study here in the gallery, or open the full page. */
function WaysIn({ id }: { id: string }) {
  return (
    <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 md:mt-7">
      <ExploreButton
        project={id}
        className="group inline-flex items-center gap-3 border border-gilt-400/50 px-4 py-2.5 text-sm uppercase tracking-[0.2em] text-gilt-200 transition-colors hover:bg-gilt-400/10"
      >
        Explore here
        <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
      </ExploreButton>
      <Link href={`/case-study/${id}`} className="text-xs uppercase tracking-[0.2em] text-ivory/55 hover:text-ivory">
        Full case study ↗
      </Link>
      <AskAboutButton title={projectData[id].title} />
    </div>
  );
}
