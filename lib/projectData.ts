/**
 * CASE STUDIES
 *
 * Each project is a set of chapters made of simple content blocks, so the
 * same content renders in three places: the in-gallery reader, the full case
 * study page, and the curator's knowledge (which can open any chapter).
 *
 * Chapter ids are shared across projects where they mean the same thing
 * (overview, role, problem, research, solution, outcome, lessons), so the
 * curator can reliably say "show me the outcome" for any of them.
 *
 * Inline text supports **bold** and *italic*; nothing else is parsed.
 */

export interface Stat {
  value: string;
  label: string;
  desc?: string;
}

export interface Figure {
  src: string;
  alt: string;
  caption?: string;
  /**
   * How it's mounted (components/case-study/FigureView.tsx):
   * stage: a cut-out (transparent PNG) floating in a pool of warm light;
   * window: a desktop screenshot in a slim window frame;
   * photo: a photographed mockup, rounded with a soft vignette;
   * paper: a sketch or diagram on paper, printed on a parchment mat.
   */
  frame?: Frame;
  /** Very tall sheets: show the top, faded, with the whole sheet a click away. */
  crop?: boolean;
}

export type Frame = 'stage' | 'window' | 'photo' | 'paper';

export type Block =
  /** An opening paragraph, set larger. */
  | { kind: 'lead'; text: string }
  | { kind: 'p'; text: string }
  /** A list; `term` renders as a bold run-in heading. */
  | { kind: 'list'; items: { term?: string; text: string }[] }
  /** Numbered cards: findings, responsibilities, solutions. */
  | { kind: 'cards'; items: { title: string; text: string; result?: string }[] }
  /** Before and after, side by side. */
  | { kind: 'compare'; before: { label: string; title: string; text: string }; after: { label: string; title: string; text: string } }
  | { kind: 'quote'; text: string; by?: string }
  | { kind: 'callout'; title?: string; text: string }
  | { kind: 'stats'; items: Stat[] }
  | { kind: 'figure'; figure: Figure }
  | { kind: 'gallery'; figures: Figure[] }
  | { kind: 'video'; src: string; caption?: string }
  /**
   * Screens laid out side by side (before, after) with notes set in the
   * site's own type, rebuilt from composites whose labels were baked in.
   * `screen` shapes the mount: a phone's rounded display, or a flat panel.
   */
  | { kind: 'annotated'; screen: 'phone' | 'panel'; items: { src: string; alt: string; label: string; notes?: string[] }[]; caption?: string };

export type ChapterId = 'overview' | 'role' | 'problem' | 'research' | 'process' | 'solution' | 'outcome' | 'lessons';

export interface Chapter {
  id: ChapterId;
  title: string;
  /** One line on what the chapter covers: shown in the chapter index and given to the curator. */
  summary: string;
  blocks: Block[];
}

export interface Project {
  title: string;
  subtitle: string;
  client: string;
  year: string;
  role: string;
  team?: string;
  tags: string[];
  tools: string[];
  cover: Figure;
  /** Two or three sentences: the whole story in brief. */
  summary: string;
  impacts: Stat[];
  chapters: Chapter[];
  /** Placeholder content still to be written. */
  wip?: boolean;
}

const IMG = '/assets/images/projects';

export const projectData: Record<string, Project> = {
  // PLACEHOLDER: replace with the real Lightsource case study.
  lightsource: {
    title: 'Lightsource',
    subtitle: 'Placeholder: a one-line summary of what Lightsource is and the problem it solves',
    client: 'Lightsource',
    year: '2025',
    role: 'Lead Product Designer',
    tags: ['Lead Product Designer', 'Placeholder tag', 'Placeholder tag'],
    tools: ['Figma'],
    cover: { src: `${IMG}/lightsource/placeholder.svg`, alt: 'Lightsource placeholder' },
    summary: 'Placeholder. Two or three sentences on what Lightsource is, what you designed, and what changed.',
    impacts: [
      { value: '00%', label: 'Placeholder metric' },
      { value: '0×', label: 'Placeholder metric' },
      { value: '—', label: 'Placeholder metric' },
    ],
    wip: true,
    chapters: [
      {
        id: 'overview',
        title: 'Overview',
        summary: 'Placeholder overview.',
        blocks: [{ kind: 'lead', text: 'Placeholder. Describe Lightsource: who it is for, what you designed, and why it matters.' }],
      },
      {
        id: 'role',
        title: 'My role',
        summary: 'Placeholder role.',
        blocks: [{ kind: 'p', text: 'Placeholder. Your role, the team, and the scope of the work.' }],
      },
    ],
  },

  flologic: {
    title: 'FloLogic Mobile App Redesign',
    subtitle: 'From one valve to a whole ecosystem: clarity for homeowners, power for property managers',
    client: 'FloLogic',
    year: '2024',
    role: 'Lead UI/UX Designer',
    team: 'Mobile and firmware engineers, customer support, a 20-person beta cohort',
    tags: ['Lead UI/UX Designer', 'Mobile App Redesign', 'Ecosystem Design', 'Beta Program Lead'],
    tools: ['Figma', 'Miro', 'Prototyping', 'User Research'],
    cover: { src: `${IMG}/flologic/image of all new pages.png`, alt: 'The redesigned FloLogic app screens', frame: 'stage' },
    summary:
      'FloLogic grew from one smart water valve into a whole ecosystem of gateways, valves and sensors, and its app couldn’t keep up. I rebuilt it around the home instead of the hardware, built the design system behind it, and ran the beta that proved it.',
    impacts: [
      { value: '↓ 50%', label: 'Taps to reach valve controls' },
      { value: '↓ 25%', label: 'Support calls in the beta cohort' },
      { value: '30%', label: 'Faster implementation, per the dev team' },
    ],
    chapters: [
      {
        id: 'problem',
        title: 'One valve became an ecosystem',
        summary: 'Why the single-device app broke once gateways, mesh valves and sensors arrived.',
        blocks: [
          {
            kind: 'lead',
            text: 'The original app was simple because it only had to control one valve. Then FloLogic launched a Gateway that runs a whole network of valves and sensors, and the app had no way to show it.',
          },
          {
            kind: 'compare',
            before: { label: 'Legacy', title: 'One valve', text: 'A single Wi-Fi valve on the home’s main water line.' },
            after: { label: 'New ecosystem', title: 'A network', text: 'A Gateway on the router, with valves, sensors and triggers connected beneath it.' },
          },
          { kind: 'figure', figure: { src: `${IMG}/flologic/screenshots of old app.avif`, alt: 'Screens from the original FloLogic app', caption: 'The original app: built for one device, one level deep.', frame: 'photo' } },
          {
            kind: 'list',
            items: [
              { term: 'No hierarchy.', text: 'Nothing showed which devices belonged to which Gateway.' },
              { term: 'Built for control only.', text: 'Every screen assumed you were operating a valve, not monitoring a sensor.' },
              { term: 'Settings sprawl.', text: 'Each new device type added another branch of settings.' },
            ],
          },
          {
            kind: 'callout',
            title: 'The first attempt',
            text: 'We first made old and new valves look identical, assuming consistency would help. In beta it did the opposite: it hid how the system actually worked.',
          },
          {
            kind: 'annotated',
            screen: 'panel',
            items: [
              {
                src: `${IMG}/flologic/parts/first-take.webp`,
                alt: 'First attempt at the new interface: a Lab Gateway with a G-Connect valve and sensors nested under it, and a legacy Lab Unit below',
                label: 'The first take',
                notes: ['New-generation devices nest under their Gateway.', 'The legacy unit sits below, styled to look the same.'],
              },
            ],
            caption: 'The first take: visual consistency that hid the real structure.',
          },
        ],
      },
      {
        id: 'research',
        title: 'What research revealed',
        summary: 'Four findings from research and beta testing that reshaped the app’s structure.',
        blocks: [
          { kind: 'lead', text: 'Testing showed the problem wasn’t how the app looked. It was how it was organised.' },
          {
            kind: 'cards',
            items: [
              { title: 'One-way navigation', text: 'Every detail sat at the end of a long path, and each new device type would make it longer.' },
              { title: 'Too unfamiliar', text: 'FloLogic’s own terms and patterns left people lost. Familiar conventions would ground them.' },
              { title: 'No shared history', text: 'Alerts were buried in each device’s settings. High-volume sensors needed one feed.' },
              { title: 'No help when things go wrong', text: 'With no troubleshooting in the app, every problem became a support call.' },
            ],
          },
          { kind: 'figure', figure: { src: `${IMG}/flologic/flologic wireframes.jpg`, alt: 'Hand-drawn wireframes for the new app structure', caption: 'Early wireframes exploring the tab bar, device tree and settings.', frame: 'paper', crop: true } },
        ],
      },
      {
        id: 'solution',
        title: 'A location-centric redesign',
        summary: 'The key shift to organising devices by home, plus a tab bar, a central history and clearer settings.',
        blocks: [
          { kind: 'lead', text: 'The breakthrough was a change of mental model: stop describing hardware, and describe a home.' },
          {
            kind: 'compare',
            before: { label: 'Device framing', title: 'Technical', text: '“You have a G-Connect valve, a legacy valve, a Gateway and sensors…”' },
            after: { label: 'Location framing', title: 'Familiar', text: '“This is your house. These are the devices protecting it.”' },
          },
          {
            kind: 'annotated',
            screen: 'panel',
            items: [
              {
                src: `${IMG}/flologic/parts/devices-old.webp`,
                alt: 'The original app: a top menu and a flat list of devices',
                label: 'Device-centric',
                notes: ['An unusual top menu, only on this page.', 'Devices listed one per line.'],
              },
              {
                src: `${IMG}/flologic/parts/devices-new.webp`,
                alt: 'The redesign: devices grouped inside a card for each address',
                label: 'Location-centric',
                notes: ['Every device sits inside a card for its home.'],
              },
            ],
            caption: 'From a list of hardware to a map of the home.',
          },
          {
            kind: 'cards',
            items: [
              { title: 'A tab bar', text: 'Scattered menus became three tabs: the device tree, one history across every device, and a profile for account and help.' },
              { title: 'Settings that read like a system', text: 'Grouped like iOS settings, mirroring the device tree, with info icons that explain FloLogic’s terms.' },
              { title: 'Help in context', text: 'Troubleshooting built into the app, so most issues get solved without a call.' },
            ],
          },
          {
            kind: 'annotated',
            screen: 'panel',
            items: [
              { src: `${IMG}/flologic/parts/nav-old.webp`, alt: 'The old top menu with Account, Sharing and Support', label: 'Old navigation', notes: ['Only available on one page.'] },
              { src: `${IMG}/flologic/parts/nav-new.webp`, alt: 'The new bottom tab bar with devices, history and profile', label: 'New navigation', notes: ['Always within reach.'] },
            ],
            caption: 'Old menu and new tab bar.',
          },
          {
            kind: 'annotated',
            screen: 'phone',
            items: [
              { src: `${IMG}/flologic/parts/gateway-old.webp`, alt: 'The original Lab Gateway settings screen', label: 'Before' },
              { src: `${IMG}/flologic/parts/gateway-new.webp`, alt: 'The redesigned System Settings screen, grouped like iOS settings', label: 'After' },
            ],
            caption: 'Gateway settings, before and after.',
          },
        ],
      },
      {
        id: 'role',
        title: 'Beyond the screens',
        summary: 'The design system, the 20-person beta and the project leadership behind the redesign.',
        blocks: [
          { kind: 'lead', text: 'The screens were half the job. The other half was making the design easy to build and proving it worked.' },
          {
            kind: 'cards',
            items: [
              {
                title: 'A design system',
                text: 'Tokens for colour, type and spacing, a starter component library and handoff docs, plus FloLogic’s first brand guidelines with another designer.',
                result: 'Engineers stopped guessing: implementation got about 30% faster.',
              },
              {
                title: 'A 20-person beta',
                text: 'Plumbers, retirees and property managers, with weekly surveys and screen recordings. Issues were ranked by severity and the worst went straight into the sprint.',
                result: 'Real homes, real leaks: problems caught before launch.',
              },
              {
                title: 'Running the project',
                text: 'Daily stand-ups with developers, weekly syncs with support, walkthroughs where leadership was invited to break the prototype, and a TestFlight build every Friday.',
              },
            ],
          },
        ],
      },
      {
        id: 'outcome',
        title: 'Outcome',
        summary: 'Half the taps to valve controls, a quarter fewer support calls, faster builds; now rolling out.',
        blocks: [
          {
            kind: 'stats',
            items: [
              { value: '↓ 50%', label: 'Taps to reach valve controls' },
              { value: '↓ 25%', label: 'Support calls within the beta cohort' },
              { value: '30%', label: 'Faster implementation, per the dev team' },
            ],
          },
          { kind: 'p', text: 'The new device hierarchy is live, and the rest of the redesign is rolling out in stages alongside firmware releases.' },
        ],
      },
      {
        id: 'lessons',
        title: 'Lessons',
        summary: 'What I’d do differently: rougher prototypes sooner, a decision log, a versioned design system.',
        blocks: [
          {
            kind: 'list',
            items: [
              { term: 'Prototype rougher, sooner.', text: 'Low-fidelity concepts test an idea without polishing work that may be thrown away.' },
              { term: 'Log decisions from day one.', text: 'One record of what was decided and why ends repeat debates.' },
              { term: 'Version the design system.', text: 'Tagged releases tell developers exactly which tokens to use.' },
            ],
          },
        ],
      },
    ],
  },

  dashboard: {
    title: 'FloLogic Dashboard MVP',
    subtitle: 'Giving property managers instant clarity across devices and properties',
    client: 'FloLogic',
    year: '2024',
    role: 'Sole Product Designer',
    tags: ['Lead Product Designer', 'B2B Dashboard', 'MVP', 'Property Management'],
    tools: ['Figma', 'MAUI / Telerik', 'User Testing', 'Design Systems'],
    cover: { src: `${IMG}/user dashboard/thumbnail.png`, alt: 'The FloLogic property dashboard', frame: 'photo' },
    summary:
      'When FloLogic moved into commercial properties, sales needed a dashboard to demo, fast. I designed it from scratch around properties instead of devices, so managers could understand their whole system at a glance.',
    impacts: [
      { value: '88%', label: 'More system visibility for property managers' },
      { value: '↓ 70%', label: 'Confusion about device grouping' },
      { value: '>3×', label: 'Faster onboarding in demos' },
    ],
    chapters: [
      {
        id: 'problem',
        title: '“We just need something to show”',
        summary: 'The brief: a fast MVP for B2B demos, and an early design that confused new users.',
        blocks: [
          {
            kind: 'lead',
            text: 'B2B partnerships were forming, and sales needed a dashboard to show prospects: devices across many properties, without overwhelming anyone.',
          },
          {
            kind: 'list',
            items: [
              { text: 'No web dashboard existed yet, and the timeline was tight.' },
              { text: 'The front end was limited to MAUI with Telerik components.' },
              { text: 'It had to work for large clients and single property managers alike.' },
            ],
          },
          { kind: 'quote', text: '“Why are the PinPoints separated out?” “Where is my Wi-Fi Connect?”', by: 'Beta users on the early design' },
          { kind: 'p', text: 'The early internal design made sense to testers who knew the system. New users couldn’t find basic device information.' },
          {
            kind: 'gallery',
            figures: [
              { src: `${IMG}/user dashboard/image of design before 1.png`, alt: 'Original dashboard layout', frame: 'window' },
              { src: `${IMG}/user dashboard/image of design before 2.png`, alt: 'Original dashboard with PinPoints separated out', frame: 'window' },
              { src: `${IMG}/user dashboard/image of design before3.png`, alt: 'Original dashboard without clear hierarchy', frame: 'window' },
              { src: `${IMG}/user dashboard/image of design before4.png`, alt: 'Original dashboard detail view', frame: 'window' },
            ],
          },
        ],
      },
      {
        id: 'solution',
        title: 'Organised by property',
        summary: 'A property-level hierarchy, a clear place for each kind of information, and simpler grouping.',
        blocks: [
          { kind: 'lead', text: 'I reorganised everything around the property: the thing a manager actually thinks about.' },
          {
            kind: 'p',
            text: 'As the sole designer, I carried over the mobile app’s structure and extended its design system, so the two products feel like one.',
          },
          {
            kind: 'cards',
            items: [
              { title: 'Property first', text: 'Gateways, valves and sensors grouped under the property they protect.' },
              { title: 'A place for everything', text: 'Each kind of information gets its own section instead of a slide-out panel.' },
              { title: 'Simple grouping', text: 'Logical device groups and an easier way to tailor the view.' },
            ],
          },
          {
            kind: 'gallery',
            figures: [
              { src: `${IMG}/user dashboard/new design.png`, alt: 'New dashboard with a property hierarchy', frame: 'window' },
              { src: `${IMG}/user dashboard/new design 2.png`, alt: 'New dashboard showing device grouping', frame: 'window' },
            ],
          },
          { kind: 'figure', figure: { src: `${IMG}/user dashboard/thumbnail.png`, alt: 'The final dashboard MVP', caption: 'The shipped MVP, ready for B2B demos.', frame: 'photo' } },
        ],
      },
      {
        id: 'outcome',
        title: 'Outcome',
        summary: 'Far better system visibility, much less grouping confusion, and prospects who got it immediately.',
        blocks: [
          {
            kind: 'stats',
            items: [
              { value: '88%', label: 'More system visibility for property managers' },
              { value: '↓ 70%', label: 'Confusion about device grouping' },
              { value: '>3×', label: 'Faster onboarding in demos' },
            ],
          },
          { kind: 'p', text: 'Prospects understood their system in demos without a walkthrough, which was exactly what sales needed.' },
        ],
      },
    ],
  },

  admintool: {
    title: 'Internal Support Tool Redesign',
    subtitle: 'Consolidating fragmented workflows into a single source of truth',
    client: 'FloLogic',
    year: '2024',
    role: 'Lead Product Designer',
    team: 'Two engineers, with the customer service team',
    tags: ['Lead Product Designer', 'Internal Tools', 'Workflow Design', 'AI Integration'],
    tools: ['Blazor', 'Telerik', 'User Testing', 'Naturalistic Observation'],
    cover: { src: `${IMG}/admintool/Main Card Photo mockup.png`, alt: 'The redesigned AdminTool', frame: 'photo' },
    summary:
      'FloLogic’s support agents juggled five programs per call and pinged engineering ten times a day. I watched how they really worked, then rebuilt AdminTool around locations, with AI ticket parsing and automatic warranty checks, so both teams could work in one place.',
    impacts: [
      { value: '~10', label: 'Daily interruptions to engineering eliminated' },
      { value: '5 → 1', label: 'Programs per support call' },
      { value: '~2 hrs', label: 'Saved per returns ticket' },
    ],
    chapters: [
      {
        id: 'problem',
        title: 'Five windows per phone call',
        summary: 'The starting point: scattered tools, a lossy handoff to engineering, and unclear returns rules.',
        blocks: [
          {
            kind: 'lead',
            text: 'Support agents kept five programs open to handle a single call, and escalated to engineering more than ten times a day.',
          },
          {
            kind: 'list',
            items: [
              { term: 'Scattered tools.', text: 'Freshdesk, Shopify, Teams, the admin dashboard and an old WooCommerce store, all at once.' },
              { term: 'A lossy handoff.', text: 'Escalations were long ticket threads pasted into chat for engineers to dig through.' },
              { term: 'Unclear rules.', text: 'Returns and replacements were open to interpretation, so the data was inconsistent.' },
            ],
          },
          {
            kind: 'stats',
            items: [
              { value: '~1 hr', label: 'Per returns ticket for support, and another for engineering' },
              { value: '~10', label: 'Pings to engineering every day' },
            ],
          },
          { kind: 'figure', figure: { src: `${IMG}/admintool/Old AdminTool Design.png`, alt: 'The original AdminTool interface', caption: 'The original tool, organised by device ID.', frame: 'window' } },
        ],
      },
      {
        id: 'research',
        title: 'Watching the work',
        summary: 'Sitting in on support calls, heatmaps and ticket analysis, and the three insights they produced.',
        blocks: [
          { kind: 'lead', text: 'Before designing anything, I watched how support actually worked. I led the project over three months with two engineers.' },
          {
            kind: 'list',
            items: [
              { term: 'Sat in on live calls', text: 'to see real behaviour and the workarounds agents had invented.' },
              { term: 'Ran usability tests and heatmaps', text: 'to find which features mattered and which were never touched.' },
              { term: 'Reviewed support tickets', text: 'to find the most common and most expensive problems.' },
            ],
          },
          { kind: 'figure', figure: { src: `${IMG}/admintool/hotspots -admintoool.png`, alt: 'Heatmap of AdminTool usage', caption: 'Heatmaps showed what was critical and what was ignored.', frame: 'window' } },
          {
            kind: 'cards',
            items: [
              { title: 'Support thinks in locations', text: 'Agents ask “who is this customer?” and “where is their system?”, but the tool was organised by device ID.' },
              { title: 'Switching costs time', text: 'Jumping between five tools added time to every ticket.' },
              { title: 'Engineers need the facts', text: 'Not the whole conversation: just the problem, the device and what had already been tried.' },
            ],
          },
        ],
      },
      {
        id: 'solution',
        title: 'One tool, four changes',
        summary: 'A location-based layout, AI ticket parsing, automatic warranty checks, and built-in orders and returns.',
        blocks: [
          { kind: 'lead', text: 'Four changes put everything support needs in one place, organised the way agents already think.' },
          {
            kind: 'cards',
            items: [
              {
                title: 'Organised by location',
                text: 'Each issue opens on the customer’s address, with live-call essentials first and system details, ticket history and warranty side by side.',
                result: 'Faster diagnosis on live calls.',
              },
              {
                title: 'AI ticket parsing',
                text: 'Freshdesk tickets flow straight in, and AI pulls out the key facts whenever an issue is escalated.',
                result: 'Engineers get structured context instead of a chat thread.',
              },
              {
                title: 'Automatic warranty checks',
                text: 'Replacement history, purchase data and customer type set the right warranty terms instantly.',
                result: 'Consistent decisions in place of guesswork.',
              },
              {
                title: 'Orders and returns, built in',
                text: 'Order lookup across both stores, and a returns form that fills itself in.',
                result: 'About two hours saved per returns ticket.',
              },
            ],
          },
          { kind: 'callout', title: 'A constraint', text: 'Freshdesk couldn’t be removed entirely, but once a ticket reaches AdminTool, support can stay there.' },
        ],
      },
      {
        id: 'outcome',
        title: 'Outcome',
        summary: 'Ten daily interruptions gone, five programs down to one, about two hours saved per returns ticket.',
        blocks: [
          {
            kind: 'stats',
            items: [
              { value: '~10', label: 'Daily interruptions to engineering eliminated' },
              { value: '5 → 1', label: 'Programs per support call' },
              { value: '~2 hrs', label: 'Saved per returns ticket' },
            ],
          },
          { kind: 'p', text: 'Support and engineering now work from the same data, and returns follow one clear set of rules.' },
        ],
      },
    ],
  },

  circadia: {
    title: 'Circadia',
    subtitle: 'An AI-powered pre-sleep ritual, designed for stillness: built to guide, not instruct',
    client: 'Circadia',
    year: '2025',
    role: 'Sole Designer',
    team: 'A small founding team; part-time alongside a full-time role',
    tags: ['Sole Designer', 'AI App Design', 'Custom Animation', 'Mobile UI'],
    tools: ['Illustrator', 'Rive', 'Prototyping'],
    cover: { src: `${IMG}/circadia/in-hand.avif`, alt: 'Circadia running on a phone', frame: 'photo' },
    summary:
      'Circadia began as a dream journal and became a nightly wind-down ritual. As the sole designer, I built its identity, design system and every flow, and turned onboarding from a form into the first step of the ritual: 100% completion in beta.',
    impacts: [
      { value: '100%', label: 'Onboarding completion in beta' },
      { value: '40+', label: 'Design tokens across every flow' },
      { value: '15+', label: 'Custom Rive animations' },
    ],
    chapters: [
      {
        id: 'overview',
        title: 'From dream journal to ritual',
        summary: 'How a simple dream journal grew into a pre-sleep ritual, and the question at its heart.',
        blocks: [
          { kind: 'lead', text: 'Circadia started as a digital dream journal and grew into something bigger: a ritual to help people disconnect and wind down before sleep.' },
          {
            kind: 'compare',
            before: { label: 'Original concept', title: 'A dream journal', text: 'A simple place to record what happened at night.' },
            after: { label: 'Realised vision', title: 'A nightly ritual', text: 'An experience that makes bedtime feel calm and intentional.' },
          },
          {
            kind: 'callout',
            title: 'The core question',
            text: 'How do you design an app that helps people put their phones down? It had to respect the quiet space between waking and sleeping.',
          },
        ],
      },
      {
        id: 'role',
        title: 'Sole designer',
        summary: 'The identity, a 40-token design system, every flow and 15+ custom animations.',
        blocks: [
          { kind: 'lead', text: 'I owned the design end to end, part-time alongside a full-time role.' },
          {
            kind: 'cards',
            items: [
              { title: 'Identity and design system', text: 'A visual identity built in Illustrator, and 40+ design tokens so a small team could ship polished work fast.' },
              { title: 'Every flow', text: 'Onboarding, manifestation guides and “unconscious tests,” with calmer, more fluid patterns than standard app UI.' },
              { title: 'Animation as interface', text: '15+ custom Rive animations: transitions that guide without demanding attention.' },
            ],
          },
          { kind: 'figure', figure: { src: `${IMG}/circadia/design-system.webp`, alt: 'Circadia typography and colour tokens', caption: 'Type and colour tokens from the design system.', frame: 'stage' } },
        ],
      },
      {
        id: 'process',
        title: 'Mapping the night',
        summary: 'User flows for onboarding, guides and tests, and the hand-drawn wireframes that explored them.',
        blocks: [
          { kind: 'p', text: 'I mapped every flow before drawing a screen, then sketched each step by hand.' },
          { kind: 'figure', figure: { src: `${IMG}/circadia/user-flows.webp`, alt: 'User flow maps for Circadia', caption: 'Flows for onboarding, the manifestation guide, the unconscious test and its report.', frame: 'paper', crop: true } },
          { kind: 'figure', figure: { src: `${IMG}/circadia/wireframes.webp`, alt: 'Hand-drawn Circadia wireframes', caption: 'Wireframe sheets exploring each flow.', frame: 'paper', crop: true } },
        ],
      },
      {
        id: 'solution',
        title: 'Onboarding as ritual',
        summary: 'The turning point: onboarding redesigned as the first step of the ritual, carried by calm pacing and animation.',
        blocks: [
          { kind: 'lead', text: 'The turning point was onboarding. It started as a typical sign-up form, which went against everything the app stood for.' },
          {
            kind: 'compare',
            before: { label: 'Before', title: 'A barrier', text: '“Give us your data, then you can come in.” It felt like work.' },
            after: { label: 'After', title: 'An invitation', text: 'Each question draws you in gently, like the start of a meditation.' },
          },
          {
            kind: 'p',
            text: 'I argued for building trust before asking for data. Onboarding became the first step of the ritual: no login screen, one gentle question at a time, with motion and pacing carrying the mood.',
          },
          { kind: 'video', src: `${IMG}/circadia/animations.mp4`, caption: 'Custom Rive animations carry the transitions.' },
          {
            kind: 'gallery',
            figures: [
              { src: `${IMG}/circadia/circadia 1.webp`, alt: 'Circadia screens showing moon phases', frame: 'photo' },
              { src: `${IMG}/circadia/Circadia Mudras.png`, alt: 'Mudra illustrations from Circadia', frame: 'stage' },
            ],
          },
          { kind: 'quote', text: 'Onboarding should feel like the beginning of the ritual, not a barrier to it.' },
        ],
      },
      {
        id: 'outcome',
        title: 'Outcome',
        summary: '100% onboarding completion in beta, a 40-token system and 15+ animations.',
        blocks: [
          {
            kind: 'stats',
            items: [
              { value: '100%', label: 'Onboarding completion in beta' },
              { value: '40+', label: 'Design tokens across every flow' },
              { value: '15+', label: 'Custom Rive animations' },
            ],
          },
          { kind: 'p', text: 'Every beta tester finished onboarding, the step where apps usually lose people.' },
        ],
      },
      {
        id: 'lessons',
        title: 'Lessons',
        summary: 'Explore wider earlier, iterate with AI, and hold one clear vision.',
        blocks: [
          {
            kind: 'list',
            items: [
              { term: 'Explore wider, earlier.', text: 'A round of divergent ideas before high fidelity could have surfaced bolder directions.' },
              { term: 'Iterate with AI.', text: 'Today’s AI tools would have sped up prototyping and testing.' },
              { term: 'Hold one clear vision.', text: '“A ritual, not just an app” kept the work coherent through every change of scope.' },
            ],
          },
        ],
      },
    ],
  },

  // PLACEHOLDER: replace with the real YGOLab case study.
  ygolab: {
    title: 'YGOLab',
    subtitle: 'Placeholder: a one-line summary of YGOLab, the Yu-Gi-Oh! card game app',
    client: 'Side project',
    year: '2025',
    role: 'Designer and developer',
    tags: ['Side project', 'Card game app', 'Placeholder tag'],
    tools: ['Figma'],
    cover: { src: `${IMG}/ygolab/placeholder.svg`, alt: 'YGOLab placeholder' },
    summary: 'Placeholder. What YGOLab is, who it is for, and what you are building.',
    impacts: [{ value: 'WIP', label: 'In progress' }],
    wip: true,
    chapters: [
      {
        id: 'overview',
        title: 'Overview',
        summary: 'Placeholder overview.',
        blocks: [{ kind: 'lead', text: 'Placeholder. What YGOLab is, who it is for, and what you are building.' }],
      },
    ],
  },
};

/**
 * How the work is grouped on the home page, in order. Client work comes
 * first, then side projects. A group is one stop in the gallery; it can hold
 * several case studies.
 */
export const workGroups: { id: string; title: string; kind: 'client' | 'side'; blurb?: string; projects: string[] }[] = [
  { id: 'lightsource', title: 'Lightsource', kind: 'client', projects: ['lightsource'] },
  {
    id: 'flologic',
    title: 'FloLogic',
    kind: 'client',
    blurb: 'Smart water-shutoff systems: the mobile app, the property-manager dashboard and the internal support tool.',
    projects: ['flologic', 'dashboard', 'admintool'],
  },
  { id: 'circadia', title: 'Circadia', kind: 'side', projects: ['circadia'] },
  { id: 'ygolab', title: 'YGOLab', kind: 'side', projects: ['ygolab'] },
];

/** Every project shown on the site, in order. */
export const projectOrder = workGroups.flatMap((g) => g.projects);

/** The gallery station a project is shown at. */
export function stationForProject(id: string) {
  const group = workGroups.find((g) => g.projects.includes(id));
  return group ? `work-${group.id}` : null;
}

/** All chapter ids in use, for the curator's tool schema. */
export const CHAPTER_IDS: ChapterId[] = ['overview', 'role', 'problem', 'research', 'process', 'solution', 'outcome', 'lessons'];
