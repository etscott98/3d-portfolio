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
  // PLACEHOLDER bio and likes, written casually to be adjusted by Erin.
  body: 'Hi, I’m Erin. I’m a product designer who also codes, mostly because I can’t leave a question alone: I want to know how things work, who they’re for, and how to make them feel right. Learning is kind of my whole thing, and every project teaches me something I bring to the next one.',
  likes: ['Tending roses', 'My cat', 'Yu-Gi-Oh! (still)', 'Thrift finds', 'Late-night playlists', 'Sketchbooks'],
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
