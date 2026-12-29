// Everything you'd want to edit about yourself lives in this file.

export const me = {
  name: 'Ayushman Bhatnagar',
  tagline: 'I build digital products that refuse to be boring.',
  roles: ['Full Stack Developer', 'AI / LLM Tinkerer', 'UI/UX Designer', 'Software Engineering Student'],
  email: 'ayushman.bhatnagar@outlook.com',
  github: 'm3ayush',
  resume: '/Ayushman_Bhatnagar.pdf',
  timezone: 'Asia/Kolkata',
  bio: [
    'The internet has become a sea of templates. I’m here to bring back the craft.',
    'I’m a software engineering student at SRM Institute of Science and Technology who builds full stack products, usually with something intelligent running underneath: RAG chatbots, semantic search, AI trip planners.',
  ],
  socials: [
    ['github', 'GitHub', 'https://github.com/m3ayush'],
    ['linkedin', 'LinkedIn', 'https://www.linkedin.com/in/ayushman-bhatnagar'],
    ['instagram', 'Instagram', 'https://www.instagram.com/_ayushmanbhatnagar_'],
    ['pinterest', 'Pinterest', 'https://pin.it/5W6uJ6kI8'],
  ],
};

export const splashes = ['Now with 100% more cows!', 'while(alive) { code(); }', 'Try punching a tree!', 'Refuses to be boring!', 'Don’t dig straight down!', 'Pet the cat!', 'Hiss-free commits!', '9.48 CGPA!', 'Handmade voxels!', 'AWS certified, creeper tested!', 'Press / for commands!'];

// `recipe` uses skill ids from below. They power the crafting table.
export const projects = [
  { id: 'safarnama', title: 'Safarnama AI', when: 'Jul 2026 – now', img: 'safarnama.jpg', recipe: ['next', 'ts', 'tailwind', 'firebase', 'genai'], tags: ['Next.js', 'TypeScript', 'MapLibre GL', 'Firebase', 'Gemini API'],
    desc: 'Explore India through a 3D map, community stories and photo posts. Covers 127+ destinations, with an AI travel assistant that plans itineraries and cites the community posts it learned from.' },
  { id: 'insure', title: 'Insure Ensure', when: 'Feb 2026 – now', img: 'insureensure.jpg', recipe: ['react', 'node', 'express', 'mongodb', 'firebase', 'rag'], tags: ['React', 'Node.js', 'MongoDB', 'Firebase', 'RAG'], repo: 'https://github.com/m3ayush/Insure_Ensure',
    desc: 'An insurance platform across 21 policy categories. Ask questions of your own policy PDF, and get a claim-readiness score before you file.' },
  { id: 'emms', title: 'EMMS', when: 'Jan 2026 – now', img: 'emms.jpg', recipe: ['react', 'tailwind', 'node', 'express', 'mongodb', 'firebase'], tags: ['React', 'Express', 'MongoDB', 'Firebase Auth'], repo: 'https://github.com/m3ayush/EMMS',
    desc: 'Built for SRMIST to run 100+ institutional agreements end to end: signed PDFs, approvals, renewals and alerts before anything expires.' },
  { id: 'bookshelf', title: 'My Bookshelf', when: '2026', img: 'my-bookshelf.jpg', recipe: ['next', 'ts', 'react', 'tailwind'], tags: ['Next.js', 'React Three Fiber', 'GSAP', 'Zustand'], repo: 'https://github.com/m3ayush/Bookshelf_test',
    desc: 'A cosy 3D library that grows a new shelf as you read. Rate, review, level up, and share a year-in-reading card.' },
  { id: 'resumy', title: 'ResuMy', when: 'Dec 2026', img: 'resumy.jpg', recipe: ['ts', 'llm', 'prompt'], tags: ['TypeScript', 'LaTeX', 'macOS'], repo: 'https://github.com/m3ayush/ResuMy',
    desc: 'A Mac app for tailoring one LaTeX resume to many jobs: live PDF preview, one-page fitting, job matching and an ATS check.' },
  { id: 'hostel', title: 'Hostel Insight', when: '2025 – 26', img: 'hostelinsight.jpg', recipe: ['react', 'ts', 'firebase'], tags: ['React', 'TypeScript', 'Firestore'], repo: 'https://github.com/m3ayush/hostelInsight', live: 'https://hostel-insight.vercel.app/',
    desc: 'Room bookings, laundry, complaints and mess menus for a college hostel, in one place instead of five registers.' },
];

// 27 skills: exactly one chest.
export const skills = [
  ['react', 'React', 'Library'], ['next', 'Next.js', 'Framework'], ['ts', 'TypeScript', 'Language'], ['js', 'JavaScript', 'Language'], ['tailwind', 'Tailwind CSS', 'Styling'], ['html', 'HTML5', 'Core'], ['node', 'Node.js', 'Backend'], ['express', 'Express.js', 'Framework'], ['rest', 'REST APIs', 'Backend'],
  ['python', 'Python', 'Language'], ['java', 'Java', 'Language'], ['cpp', 'C / C++', 'Language'], ['mongodb', 'MongoDB', 'Data'], ['mysql', 'MySQL', 'Data'], ['firebase', 'Firebase', 'Data'], ['git', 'Git', 'Version control'], ['github', 'GitHub', 'Ops'], ['vercel', 'Vercel', 'Hosting'],
  ['genai', 'Generative AI', 'AI / LLM', 1], ['rag', 'RAG', 'AI / LLM', 1], ['vector', 'Vector Embeddings', 'AI / LLM', 1], ['semantic', 'Semantic Search', 'AI / LLM', 1], ['prompt', 'Prompt Engineering', 'AI / LLM', 1], ['llm', 'LLM APIs', 'AI / LLM', 1], ['cicd', 'CI/CD', 'DevOps'], ['jira', 'Jira', 'Tool'], ['jupyter', 'Jupyter', 'Tool'],
];

export const quests = [
  { title: 'Internship Trainee', place: 'Reliance Power Limited', where: 'Singrauli, Madhya Pradesh', when: 'Jun – Jul 2024', block: 'coal_ore', points: ['Worked around large-scale power and mining operations, including dragline workflows and coal extraction. Yes, an actual mine.', 'Studied Unity-based operator training simulators and real-time monitoring systems for industrial safety.'] },
  { title: 'B.Tech, Computer Science (Software Engineering)', place: 'SRM Institute of Science and Technology', where: 'Kattankulathur', when: '2023 – 2027', block: 'bookshelf', points: ['CGPA 9.48 / 10.'] },
  { title: 'Higher Secondary, Science (PCM)', place: 'De Paul School', where: 'Vindhyanagar', when: '2021 – 2023', block: 'crafting_top', points: ['Mathematics and Computer Science.'] },
];

export const advancements = [
  { title: 'Head in the Clouds', sub: 'AWS Certified Cloud Practitioner', when: '20 Apr 2026', img: 'aws-cloud-practitioner.jpg', block: 'diamond_ore', rare: 1 },
  { title: 'It’s Alive!', sub: 'AWS Certified AI Practitioner', when: '19 Apr 2026', img: 'aws-ai-practitioner.jpg', block: 'emerald_ore', rare: 1 },
  { title: 'Top 4 of 170', sub: 'Special Mention, Vision to Venture 2.0, SSN IEEE hackathon', when: '2026', block: 'gold_ore', rare: 1 },
  { title: 'Scholar’s Loot', sub: 'Performance-based scholarship, CINTEL Department, SRMIST', when: 'Second year', block: 'lapis_ore' },
  { title: 'Organised Storage', sub: 'DBMS: Fundamentals and Advanced Concepts, Scaler Topics', when: '24 Mar 2025', img: 'DBMS.jpg', block: 'hay_side' },
];
