/**
 * Site copy for the home page. Case-study content lives in projectData.ts.
 * The chat assistant's knowledge base is built from this file and projectData.
 */

export const site = {
  name: 'Erin Scott',
  role: 'Lead Product Designer',
  tagline: ['I design to feel something,', 'code to feel nothing,', 'and live somewhere in between.'],
  mission: 'Working to make you feel 1% more human.',
  email: 'lunarspired@gmail.com',
  links: {
    linkedin: 'https://www.linkedin.com/in/erin-scott-6369071b2/',
    github: 'https://github.com/etscott98',
  },
};

export const about = {
  // Erin's words, loosely: the work up top, the person below. Adjust freely.
  body: 'I think design should be in the room when a product’s direction gets decided, not just handed the plan afterwards. I like getting to know a problem really well first: the people, the weird edge cases, the why behind it all. There’s always more to learn, which is honestly the fun part. And with AI blurring every job title, I’d rather understand the whole picture than guard my little corner of it.',
  personal: 'Off the clock I’m into systems for learning, basically anything that helps an idea actually stick. I also have a cat who comes outside on adventures with me. He’s mostly on board.',
  pillars: [
    { title: 'Design', text: 'User-centered work backed by research, data, and measurable outcomes.' },
    { title: 'Build', text: 'Technical execution with modern frameworks, performance, and scale in mind.' },
    { title: 'Impact', text: '25% fewer support calls, 50% faster workflows, and users who love the product.' },
  ],
  timeline: [
    { year: '2025', title: 'Leading innovation', text: 'Leading product design for AI-powered applications and IoT platforms.' },
    { year: '2024', title: 'FloLogic mobile redesign', text: 'Complete app overhaul: 50% fewer taps and 25% fewer support calls.' },
    { year: '2023', title: 'Product designer', text: 'Shipped B2B and consumer products, from internal tools to AI social platforms.' },
  ],
};

/**
 * Skills, in three groups, each shown with an instrument in the Instruments
 * room: the astrolabe (finding the way), the armillary sphere (a system of
 * parts working together) and the celestial globe (the whole mapped out).
 */
export const skills = [
  {
    instrument: 'The astrolabe',
    title: 'Research & product design',
    items: [
      'End-to-end process: research, wireframes, UI, developer handoff',
      'Naturalistic observation, usability testing, beta programs',
      'Accessibility-first workflows (semantic HTML, WCAG)',
      'Figma (auto layout, variants), Miro, Maze, Adobe CC',
    ],
  },
  {
    instrument: 'The armillary sphere',
    title: 'Design systems',
    items: [
      'Primitive and semantic tokens: colour, type, spacing, radius',
      'Component libraries with Figma-to-Storybook handoff',
      'Brand guidelines: tone, imagery and motion',
      'Motion design with Rive',
    ],
  },
  {
    instrument: 'The celestial globe',
    title: 'Engineering',
    items: [
      'HTML, CSS, JavaScript, TypeScript, React, Next.js',
      'Web animation and 3D: GSAP, Three.js',
      'Node.js, Express, PostgreSQL, REST and GraphQL APIs',
      'Git workflows, CI/CD with Vercel and GitHub Actions',
    ],
  },
];

export const testimonials = [
  {
    quote:
      'Honestly one of the easiest designers I’ve worked with. Erin gets how stuff actually gets built, so her handoffs just drop into our code, and she usually spots the weird edge cases before we do.',
    author: 'Senior Software Engineer',
    org: 'FloLogic',
  },
  {
    quote:
      'Early on we had a lot of ideas and not much shape. Erin helped us figure out who we were building for and what the product actually was. A lot of where Teamu ended up started with her.',
    author: 'CEO',
    org: 'Teamu',
  },
  {
    quote:
      'Erin made my life so much easier. She owned the visuals, the animations, the whole feel of the app, and whatever she sent over just worked. We moved as fast as we did because of her.',
    author: 'Founding Developer',
    org: 'Circadia',
  },
];
