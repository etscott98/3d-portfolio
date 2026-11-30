import 'server-only';
import { projectData, projectOrder, type Block } from './projectData';
import { site, about, skills, testimonials } from './content';

/**
 * Builds the chat assistant's knowledge base from the site's own content, so
 * the assistant always matches what is on the site. The whole thing is about
 * 15K tokens: small enough to send in full (and cache) with every question,
 * so no vector search or database is needed.
 */

/** Plain text for one content block. */
function blockText(b: Block): string {
  switch (b.kind) {
    case 'lead':
    case 'p':
    case 'callout':
      return ('title' in b && b.title ? `${b.title}: ` : '') + b.text;
    case 'list':
      return b.items.map((i) => `- ${i.term ? i.term + ' ' : ''}${i.text}`).join('\n');
    case 'cards':
      return b.items.map((i) => `- ${i.title}: ${i.text}${i.result ? ` Result: ${i.result}` : ''}`).join('\n');
    case 'compare':
      return `Before (${b.before.label}): ${b.before.title}. ${b.before.text}\nAfter (${b.after.label}): ${b.after.title}. ${b.after.text}`;
    case 'quote':
      return `"${b.text}"${b.by ? ` (${b.by})` : ''}`;
    case 'stats':
      return b.items.map((s) => `${s.value} ${s.label}`).join('; ');
    case 'figure':
      return b.figure.caption ? `[Image: ${b.figure.caption}]` : '';
    case 'gallery':
    case 'video':
      return '';
  }
}

/**
 * One project, with its id and chapter ids marked so the curator can open
 * exactly the right chapter (open_case_study / start_tour).
 */
function projectText(id: string) {
  const p = projectData[id];
  const head = `## ${p.title} [project: ${id}]\n${p.subtitle}\nClient: ${p.client}. Year: ${p.year}. Role: ${p.role}.${p.team ? ` Team: ${p.team}.` : ''} Tools: ${p.tools.join(', ')}.`;
  // In-progress case studies hold placeholder copy; don't let the curator repeat it.
  if (p.wip) return `${head}\nA newer project; the full case study is still being written. Suggest emailing Erin to hear about it. Avoid opening or touring it.`;
  const chapters = p.chapters.map(
    (c) => `### ${c.title} [chapter: ${c.id}]\n${c.summary}\n${c.blocks.map(blockText).filter(Boolean).join('\n')}`,
  );
  return [head, `Summary: ${p.summary}`, `Results: ${p.impacts.map((s) => `${s.value} ${s.label}`).join('; ')}`, ...chapters].join('\n');
}

export const knowledgeBase = [
  `# ${site.name}: ${site.role}`,
  `Email: ${site.email}. LinkedIn: ${site.links.linkedin}. GitHub: ${site.links.github}.`,
  `${about.heading}. ${about.body}`,
  about.pillars.map((p) => `${p.title}: ${p.text}`).join('\n'),
  'Timeline:\n' + about.timeline.map((t) => `${t.year}: ${t.title}. ${t.text}`).join('\n'),
  'Product design skills:\n' + skills.productDesign.join('\n'),
  'Technical skills:\n' + skills.technical.join('\n'),
  'Testimonials:\n' + testimonials.map((t) => `"${t.quote}" (${t.author}, ${t.org})`).join('\n'),
  '# Case studies',
  ...projectOrder.map(projectText),
].join('\n\n');
