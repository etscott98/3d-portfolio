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
    subtitle: 'From one valve to an entire ecosystem: clarity for homeowners, power for property managers',
    client: 'FloLogic',
    year: '2024',
    role: 'Lead UI/UX Designer',
    team: 'Mobile and firmware engineers, customer support, a 20-person beta cohort',
    tags: ['Lead UI/UX Designer', 'Mobile App Redesign', 'Ecosystem Design', 'Beta Program Lead'],
    tools: ['Figma', 'Miro', 'Prototyping', 'User Research'],
    cover: { src: `${IMG}/flologic/image of all new pages.png`, alt: 'The redesigned FloLogic app screens', frame: 'stage' },
    summary:
      'FloLogic grew from a single smart water valve into a whole ecosystem of gateways, valves and sensors, and its app could not keep up. Erin rebuilt it around where devices are rather than what they are, built the design system behind it, and ran the beta that proved it.',
    impacts: [
      { value: '↓ 50%', label: 'Taps to reach valve controls' },
      { value: '↓ 25%', label: 'Support calls in the beta cohort' },
      { value: '30%', label: 'Faster implementation, per the dev team' },
    ],
    chapters: [
      {
        id: 'problem',
        title: 'One valve became an ecosystem',
        summary: 'Why the original, single-device app broke down once gateways, mesh valves and sensors arrived.',
        blocks: [
          {
            kind: 'lead',
            text: 'The original app was elegantly simple because it only had to handle one thing: a single valve on the home’s main water line. The new product line changed that.',
          },
          {
            kind: 'compare',
            before: { label: 'Legacy', title: 'Simple and direct', text: 'One standalone valve, connected straight to Wi-Fi, controlling the main shutoff.' },
            after: {
              label: 'New ecosystem',
              title: 'Modular and nested',
              text: 'A Gateway hub on the router, managing Thread-connected valves, environmental sensors and dry-contact triggers beneath it.',
            },
          },
          { kind: 'figure', figure: { src: `${IMG}/flologic/screenshots of old app.avif`, alt: 'Screens from the original FloLogic app', caption: 'The original app: built for one device, one level deep.', frame: 'photo' } },
          {
            kind: 'list',
            items: [
              { term: 'No device hierarchy.', text: 'Nothing could show that valves and sensors belong to a Gateway.' },
              { term: 'Everything assumed direct control.', text: 'There was no model for monitoring-only devices like Gateways or extenders.' },
              { term: 'Invisible dependencies.', text: 'Users couldn’t see why one device affected another on the mesh network.' },
              { term: 'Inconsistent alerts.', text: 'Each device type needed its own status and notification patterns.' },
              { term: 'Settings sprawl.', text: 'Every new device type added another branch of settings logic.' },
            ],
          },
          {
            kind: 'callout',
            title: 'The first attempt',
            text: 'Our first instinct was to make legacy Wi-Fi valves and new Gateway valves look identical, assuming users would read them as the same thing. It failed in beta testing.',
          },
          {
            kind: 'annotated',
            screen: 'panel',
            items: [
              {
                src: `${IMG}/flologic/parts/first-take.webp`,
                alt: 'First attempt at the new interface: a Lab Gateway with a G-Connect valve and sensors nested under it, and a legacy Lab Unit below',
                label: 'The first take',
                notes: ['New-generation devices nest under their Gateway to show the hierarchy.', 'The legacy unit sits below, styled to look the same.'],
              },
            ],
            caption: 'The first take: visual consistency that hid the real structure.',
          },
        ],
      },
      {
        id: 'research',
        title: 'What research revealed',
        summary: 'Four findings from research and beta testing: linear navigation, novelty, recall burden and missing help.',
        blocks: [
          {
            kind: 'cards',
            items: [
              {
                title: 'Linear navigation',
                text: 'Every piece of information sat at the end of a long, one-way path. With more device types coming, cross-referencing would become nearly impossible (Miller’s Law).',
              },
              {
                title: 'Overly novel',
                text: 'FloLogic’s own language and patterns made the app feel unfamiliar. Leaning on established conventions (Jakob’s Law) would help people feel grounded.',
              },
              {
                title: 'Recall over recognition',
                text: 'Notifications were buried inside individual device settings. With high-volume sensors on the way, a central history was essential.',
              },
              {
                title: 'No help when things go wrong',
                text: 'The app offered almost nothing for preventing or recovering from errors, so the support team fielded a flood of troubleshooting calls.',
              },
            ],
          },
          { kind: 'figure', figure: { src: `${IMG}/flologic/flologic wireframes.jpg`, alt: 'Hand-drawn wireframes for the new app structure', caption: 'Early wireframes exploring the tab bar, device tree and settings.', frame: 'paper', crop: true } },
        ],
      },
      {
        id: 'solution',
        title: 'A location-centric redesign',
        summary: 'The breakthrough of organising devices by place, a new tab bar and central history, and Apple-inspired settings.',
        blocks: [
          {
            kind: 'lead',
            text: 'The breakthrough was a change of mental model: stop describing hardware, and start describing a home.',
          },
          {
            kind: 'compare',
            before: { label: 'Device-type framing', title: 'Technical and abstract', text: '“You have a GConnect valve, a legacy valve, a Gateway, and sensors…”' },
            after: { label: 'Location framing', title: 'Spatial and familiar', text: '“This is your house. These are the devices protecting it.”' },
          },
          {
            kind: 'annotated',
            screen: 'panel',
            items: [
              {
                src: `${IMG}/flologic/parts/devices-old.webp`,
                alt: 'The original app: a top menu and a flat list of devices',
                label: 'Device-centric',
                notes: ['An unconventional top menu, only on this page.', 'Legacy devices listed one per line.'],
              },
              {
                src: `${IMG}/flologic/parts/devices-new.webp`,
                alt: 'The redesign: devices grouped inside a card for each address',
                label: 'Location-centric',
                notes: ['Every device sits inside a location card with the home’s address.'],
              },
            ],
            caption: 'From a list of hardware to a map of the home.',
          },
          {
            kind: 'cards',
            items: [
              {
                title: 'A central tab bar',
                text: 'Account, sharing and support used to be scattered dead ends. They became a device tree, a single scannable history of events across every device, and a profile page for account, notifications and help.',
              },
              {
                title: 'Settings that read like a system',
                text: 'Inspired by the Apple look FloLogic admires: like settings grouped together, the device tree’s structure carried into valve settings, and small info icons that explain FloLogic’s own terminology.',
              },
              {
                title: 'Help where it’s needed',
                text: 'Inline troubleshooting and contextual help, so people can solve most issues without calling support.',
              },
            ],
          },
          {
            kind: 'annotated',
            screen: 'panel',
            items: [
              { src: `${IMG}/flologic/parts/nav-old.webp`, alt: 'The old top menu with Account, Sharing and Support', label: 'Old navigation', notes: ['Only available on one page.'] },
              { src: `${IMG}/flologic/parts/nav-new.webp`, alt: 'The new bottom tab bar with devices, history and profile', label: 'New navigation', notes: ['A bottom bar, reachable throughout the app.'] },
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
        summary: 'The design system, the 20-person beta program, stakeholder reviews and cross-team management Erin ran.',
        blocks: [
          {
            kind: 'cards',
            items: [
              {
                title: 'A design system and brand guidelines',
                text: 'Primitive and semantic tokens for colour, type, spacing, radius and opacity; a starter component library (valve cards, alert chips, status pills); Figma-to-Storybook handoff docs; and, with another designer, FloLogic’s first brand guidelines.',
                result: 'Handoff became plug-and-play: engineers reached for primary-600 instead of “any blue.”',
              },
              {
                title: 'A 20-person beta',
                text: 'Plumbers, retirees and property managers, with weekly surveys, guided walkthroughs and screen recordings. Every friction point was logged and tagged by severity, high-impact fixes went straight to the sprint, and testers heard back when their issue was fixed.',
                result: 'Real houses, real leaks: early truths that saved months of rework.',
              },
              {
                title: 'Stakeholder reviews',
                text: 'Live prototype walkthroughs with the CEO, hardware lead and support manager, who were invited to break it. Every question went into a decision log, which kept scope creep in check.',
              },
              {
                title: 'Running the project',
                text: 'Daily stand-ups with developers, weekly syncs with support, demos for leadership, and a public timeline for design freeze, handoff, QA and TestFlight. Shipped to TestFlight every Friday.',
              },
            ],
          },
        ],
      },
      {
        id: 'outcome',
        title: 'Outcome',
        summary: 'Results: half the taps to valve controls, a quarter fewer support calls, faster implementation; now rolling out.',
        blocks: [
          { kind: 'stats', items: [
            { value: '↓ 50%', label: 'Taps to reach valve controls' },
            { value: '↓ 25%', label: 'Support calls within the beta cohort' },
            { value: '30%', label: 'Faster implementation, per the dev team' },
          ] },
          {
            kind: 'p',
            text: 'The new device hierarchy is live in production, and the rest of the redesign is rolling out in stages as engineering implements it, evolving with each firmware release and round of beta feedback.',
          },
        ],
      },
      {
        id: 'lessons',
        title: 'Lessons',
        summary: 'What Erin would do differently: lower-fidelity prototypes, a decision log from day one, a versioned design system.',
        blocks: [
          {
            kind: 'list',
            items: [
              { term: 'Prototype at lower fidelity.', text: 'With a design system in place, quick low-fidelity concepts communicate an idea without investing in polish that might be thrown away.' },
              { term: 'Keep a decision log.', text: 'One running record of what was decided and why prevents repeat debates and speeds up approvals.' },
              { term: 'Version the design system.', text: 'Tagging releases (v1.0, v1.1) tells developers which tokens to use and prevents mystery overrides.' },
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
      'When FloLogic moved into commercial properties, sales needed a dashboard to demo, fast. Erin designed it from scratch around properties rather than devices, so property managers understood their whole system at a glance.',
    impacts: [
      { value: '88%', label: 'More system visibility for property managers' },
      { value: '↓ 70%', label: 'Confusion about device grouping' },
      { value: '>3×', label: 'Faster onboarding in demos' },
    ],
    chapters: [
      {
        id: 'problem',
        title: '“We just need something to show”',
        summary: 'The brief: a fast MVP for B2B demos, with no prior dashboard and an existing design that confused new users.',
        blocks: [
          {
            kind: 'lead',
            text: 'New B2B partnerships were forming and sales needed a working dashboard to demo: one that showed devices across many properties without overwhelming anyone.',
          },
          {
            kind: 'list',
            items: [
              { text: 'No web dashboard existed before.' },
              { text: 'MVP scope, on a tight timeline.' },
              { text: 'Little backend flexibility (MAUI with Telerik components).' },
              { text: 'It had to work for large B2B clients and individual property managers alike.' },
              { text: 'The data was device-heavy but context-light.' },
            ],
          },
          {
            kind: 'quote',
            text: '“Why are the PinPoints separated out?” “Where is my Wi-Fi Connect?”',
            by: 'Beta users and stakeholders on the early design',
          },
          { kind: 'p', text: 'The existing design worked for internal testers who already knew the system. New users hit a wall finding even basic device information.' },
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
        summary: 'A property-level hierarchy, dedicated information sections, and clearer grouping and customisation.',
        blocks: [
          {
            kind: 'p',
            text: 'As the sole designer, Erin built the dashboard from scratch, carrying over the direction of the mobile app she had designed and extending FloLogic’s new design system.',
          },
          {
            kind: 'cards',
            items: [
              { title: 'A property-level hierarchy', text: 'Gateways, valves and sensors grouped under the property they protect.' },
              { title: 'Dedicated information sections', text: 'Confusing slide-outs replaced by clear, designated places for each kind of information.' },
              { title: 'Clear grouping and customisation', text: 'Logical device groups and a more intuitive way to tailor the dashboard.' },
            ],
          },
          {
            kind: 'gallery',
            figures: [
              { src: `${IMG}/user dashboard/new design.png`, alt: 'New dashboard with a property hierarchy', frame: 'window' },
              { src: `${IMG}/user dashboard/new design 2.png`, alt: 'New dashboard showing device grouping', frame: 'window' },
            ],
          },
          { kind: 'figure', figure: { src: `${IMG}/user dashboard/thumbnail.png`, alt: 'The final dashboard MVP', caption: 'The shipped MVP: clear, purposeful, and ready for B2B demos.', frame: 'photo' } },
        ],
      },
      {
        id: 'outcome',
        title: 'Outcome',
        summary: 'Results: far better system visibility, much less grouping confusion, and prospects who understood it immediately.',
        blocks: [
          { kind: 'stats', items: [
            { value: '88%', label: 'More system visibility for property managers' },
            { value: '↓ 70%', label: 'Confusion about device grouping' },
            { value: '>3×', label: 'Faster onboarding in demos' },
          ] },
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
      'FloLogic’s support team juggled five programs per call and pinged engineering ten times a day. Erin observed how they really worked, then redesigned AdminTool around locations, with AI ticket parsing and automated warranty checks, so both teams could work in one place.',
    impacts: [
      { value: '~10', label: 'Daily interruptions to engineering eliminated' },
      { value: '5 → 1', label: 'Programs per support call' },
      { value: '~2 hrs', label: 'Saved per returns ticket' },
    ],
    chapters: [
      {
        id: 'problem',
        title: 'Five windows per phone call',
        summary: 'The starting point: scattered tools, a lossy handoff to engineering, ambiguous returns protocols.',
        blocks: [
          {
            kind: 'lead',
            text: 'Customer service relied on engineering for daily troubleshooting, reaching out more than ten times a day. Agents kept at least five programs open to handle a single call.',
          },
          {
            kind: 'list',
            items: [
              { term: 'Scattered tools.', text: 'Freshdesk, Shopify, Teams, the admin dashboard and a historic WooCommerce reference, all at once.' },
              { term: 'A lossy handoff.', text: 'Escalations were long Freshdesk threads pasted into chat, which engineers had to read in full to find what mattered.' },
              { term: 'Ambiguous protocols.', text: 'Returns, lost devices and restocks were “up for interpretation,” causing inconsistent data and repeat escalations.' },
            ],
          },
          { kind: 'stats', items: [
            { value: '~1 hr', label: 'Per ticket for support, plus ~1 hr for engineering on returns' },
            { value: '~10', label: 'Pings to engineering every day' },
          ] },
          { kind: 'figure', figure: { src: `${IMG}/admintool/Old AdminTool Design.png`, alt: 'The original AdminTool interface', caption: 'The original tool: fragmented and organised by device ID.', frame: 'window' } },
        ],
      },
      {
        id: 'research',
        title: 'Watching the work',
        summary: 'Naturalistic observation, heatmaps and ticket analysis, and the three insights they produced.',
        blocks: [
          {
            kind: 'p',
            text: 'Erin led the project over three months in Q4 2024 with two engineers, starting by understanding *why* the workflows were fragmented.',
          },
          {
            kind: 'list',
            items: [
              { term: 'Naturalistic observation.', text: 'Silently sitting in on live support calls to see genuine behaviour and the workarounds people had invented.' },
              { term: 'Usability tests and heatmaps.', text: 'Finding which features mattered and which were never used.' },
              { term: 'Ticket analysis.', text: 'Reviewing Freshdesk ticket types and frequency to find the most common, most expensive problems.' },
            ],
          },
          { kind: 'figure', figure: { src: `${IMG}/admintool/hotspots -admintoool.png`, alt: 'Heatmap of AdminTool usage', caption: 'Heatmaps showed what was critical and what was ignored.', frame: 'window' } },
          {
            kind: 'cards',
            items: [
              { title: 'Support thinks in locations', text: 'Agents ask “who is this customer?” and “where is this system?”, but the tool was organised by device ID.' },
              { title: 'The five-window problem', text: 'Constant context switching between tools added real time to every ticket.' },
              { title: 'Lost in translation', text: 'Engineering didn’t need the whole conversation, just the problem, the device and the steps already tried.' },
            ],
          },
        ],
      },
      {
        id: 'solution',
        title: 'One tool, four changes',
        summary: 'A location-based layout, AI ticket parsing from Freshdesk, automated warranty checks, and integrated orders and returns.',
        blocks: [
          {
            kind: 'cards',
            items: [
              {
                title: 'A location-based layout',
                text: 'The issue view was rebuilt around the customer’s address, with live-call essentials first and a multi-column view for system details, ticket history and warranty side by side.',
                result: 'Matched how support already troubleshoots, cutting time to diagnosis on live calls.',
              },
              {
                title: 'AI-powered Freshdesk integration',
                text: 'Ticket data flows straight into AdminTool, and an AI parser extracts and organises the key facts whenever an issue is escalated.',
                result: 'No more manual copying: engineers get structured context immediately.',
              },
              {
                title: 'Automated warranty decisions',
                text: 'The tool checks replacement history, purchase data and customer type (homeowner or plumber) to apply the right warranty terms instantly.',
                result: 'Consistent, transparent decisions in place of interpretation.',
              },
              {
                title: 'Orders and returns, built in',
                text: 'Order lookup across WooCommerce and Shopify, plus a guided returns request that fills in device, customer and warranty details automatically.',
                result: 'About two hours saved per returns ticket across both teams.',
              },
            ],
          },
          {
            kind: 'callout',
            title: 'A constraint',
            text: 'Freshdesk couldn’t be cut out of the flow entirely, but once a ticket reaches AdminTool, support can stay there.',
          },
        ],
      },
      {
        id: 'outcome',
        title: 'Outcome',
        summary: 'Results: ten daily interruptions gone, five programs down to one, about two hours saved per returns ticket.',
        blocks: [
          { kind: 'stats', items: [
            { value: '~10', label: 'Daily interruptions to engineering eliminated' },
            { value: '5 → 1', label: 'Programs per support call' },
            { value: '~2 hrs', label: 'Saved per returns ticket' },
          ] },
          { kind: 'p', text: 'Automated warranty checks and a guided returns flow also replaced ambiguous protocols, making the data consistent across both teams.' },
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
      'Circadia began as a dream journal and became a nightly ritual. As sole designer, Erin built its identity, design system and every flow, and turned onboarding from a form into the first step of the ritual, reaching 100% completion in beta.',
    impacts: [
      { value: '100%', label: 'Onboarding completion in beta' },
      { value: '40+', label: 'Design tokens across every flow' },
      { value: '15+', label: 'Custom Rive animations' },
    ],
    chapters: [
      {
        id: 'overview',
        title: 'From dream journal to ritual',
        summary: 'How a simple dream journal became an immersive pre-sleep ritual, and the core design question.',
        blocks: [
          {
            kind: 'lead',
            text: 'Circadia started with a simple premise: a digital dream journal. The vision grew into something else: a pre-sleep ritual to help people disconnect, wind down and set their intentions.',
          },
          {
            kind: 'compare',
            before: { label: 'Original concept', title: 'A dream journal', text: 'A simple, functional place to record what happened at night.' },
            after: { label: 'Realised vision', title: 'A nightly ritual', text: 'An immersive experience that makes bedtime feel sacred, not transactional.' },
          },
          {
            kind: 'callout',
            title: 'The core question',
            text: 'How do you design an app that helps people disconnect from their digital lives? The answer had to respect the quiet space between waking and sleeping: using technology to escape technology.',
          },
        ],
      },
      {
        id: 'role',
        title: 'Sole designer',
        summary: 'Erin owned the identity, a 40-token design system, every user flow, and 15+ custom animations.',
        blocks: [
          {
            kind: 'cards',
            items: [
              {
                title: 'Identity and design system',
                text: 'The whole visual system, built from the ground up in Illustrator, with a 40+ token design system so a small team could ship something polished, fast and consistently.',
              },
              {
                title: 'Every flow',
                text: 'Onboarding, manifestation guides and “unconscious tests,” with familiar UI patterns replaced by calmer, more fluid interactions.',
                result: 'A meditative onboarding with no login screens and 100% completion in beta.',
              },
              {
                title: 'Animation as interface',
                text: 'Over 15 custom Rive animations: transitions and micro-interactions that guide without demanding attention.',
              },
              {
                title: 'UX strategy',
                text: 'Through fast-moving requirements, Erin argued for a trust-building approach over data collection, which reshaped onboarding entirely.',
              },
            ],
          },
          { kind: 'figure', figure: { src: `${IMG}/circadia/design-system.webp`, alt: 'Circadia typography and colour tokens', caption: 'Type and colour tokens from the design system.', frame: 'stage' } },
        ],
      },
      {
        id: 'process',
        title: 'Mapping the night',
        summary: 'User flows for onboarding, manifestation guides and tests, and the wireframes that explored them.',
        blocks: [
          { kind: 'figure', figure: { src: `${IMG}/circadia/user-flows.webp`, alt: 'User flow maps for Circadia', caption: 'Flows for onboarding, the manifestation guide, the unconscious test and its report.', frame: 'paper', crop: true } },
          { kind: 'figure', figure: { src: `${IMG}/circadia/wireframes.webp`, alt: 'Hand-drawn Circadia wireframes', caption: 'Wireframe sheets exploring each flow.', frame: 'paper', crop: true } },
        ],
      },
      {
        id: 'solution',
        title: 'Onboarding as ritual',
        summary: 'The breakthrough: onboarding redesigned as the first step of the ritual, carried by calm pacing and animation.',
        blocks: [
          {
            kind: 'lead',
            text: 'The pivotal change was onboarding. It began as a typical gateway, “give us your information before you can come in,” which contradicted everything the app stood for.',
          },
          {
            kind: 'compare',
            before: { label: 'Transactional gateway', title: 'A barrier', text: '“Give us your data, then you can use the app.” It felt like work.' },
            after: { label: 'Meditative experience', title: 'An invitation', text: '“Each question draws you in gently, like the start of a meditation.” It builds trust.' },
          },
          { kind: 'quote', text: 'Onboarding should feel like the beginning of the ritual, not a barrier to it.' },
          { kind: 'video', src: `${IMG}/circadia/animations.mp4`, caption: 'Custom Rive animations carry the transitions.' },
          {
            kind: 'gallery',
            figures: [
              { src: `${IMG}/circadia/circadia 1.webp`, alt: 'Circadia screens showing moon phases', frame: 'photo' },
              { src: `${IMG}/circadia/Circadia Mudras.png`, alt: 'Mudra illustrations from Circadia', frame: 'stage' },
            ],
          },
          { kind: 'quote', text: 'With limited features, the experience had to carry emotional weight: subtle micro-interactions, calm pacing, seamless transitions. Everything needed to feel intentional.', by: 'Erin' },
        ],
      },
      {
        id: 'outcome',
        title: 'Outcome',
        summary: 'Results: 100% onboarding completion in beta, a 40-token system, 15+ animations.',
        blocks: [
          { kind: 'stats', items: [
            { value: '100%', label: 'Onboarding completion in beta' },
            { value: '40+', label: 'Design tokens across every flow' },
            { value: '15+', label: 'Custom Rive animations' },
          ] },
        ],
      },
      {
        id: 'lessons',
        title: 'Lessons',
        summary: 'More divergent exploration early, AI-accelerated iteration, and the value of one clear vision.',
        blocks: [
          {
            kind: 'list',
            items: [
              { term: 'Explore wider, earlier.', text: 'A dedicated phase of divergent thinking before high fidelity could have surfaced even bolder ideas.' },
              { term: 'Iterate with AI.', text: 'Modern AI tools would have sped up prototyping and testing visual concepts and flows.' },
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
