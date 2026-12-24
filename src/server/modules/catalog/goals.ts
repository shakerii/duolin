export type GoalSeed = {
  slug: string;
  name: string;
  description: string;
  category: "EXAM" | "GENERAL" | "PROFESSIONAL" | "ACADEMIC";
  assessmentFramework: string | null;
  skillSlugs: readonly string[];
};

export const GOAL_CATALOG: readonly GoalSeed[] = [
  {
    slug: "ielts-academic",
    name: "IELTS Academic",
    description: "Prepare for IELTS Academic listening, reading, writing, and speaking.",
    category: "EXAM",
    assessmentFramework: "ielts-academic",
    skillSlugs: ["speaking", "writing", "reading", "listening", "vocabulary.academic"],
  },
  {
    slug: "ielts-general",
    name: "IELTS General Training",
    description: "Prepare for IELTS General Training tasks and communication.",
    category: "EXAM",
    assessmentFramework: "ielts-general",
    skillSlugs: ["speaking", "writing", "reading", "listening"],
  },
  {
    slug: "toefl-ibt",
    name: "TOEFL iBT",
    description: "Prepare for TOEFL iBT academic English tasks.",
    category: "EXAM",
    assessmentFramework: "toefl-ibt",
    skillSlugs: ["speaking", "writing", "reading", "listening", "vocabulary.academic"],
  },
  {
    slug: "pte-academic",
    name: "PTE Academic",
    description: "Prepare for PTE Academic integrated language tasks.",
    category: "EXAM",
    assessmentFramework: "pte-academic",
    skillSlugs: ["speaking", "writing", "reading", "listening"],
  },
  {
    slug: "cambridge-english",
    name: "Cambridge English",
    description: "Prepare for Cambridge English exam tasks.",
    category: "EXAM",
    assessmentFramework: "cambridge-english",
    skillSlugs: ["speaking", "writing", "reading", "listening"],
  },
  {
    slug: "general-english",
    name: "General English",
    description: "Improve everyday language ability across the four skills.",
    category: "GENERAL",
    assessmentFramework: null,
    skillSlugs: ["speaking", "writing", "reading", "listening", "grammar", "vocabulary"],
  },
  {
    slug: "business-english",
    name: "Business English",
    description: "Communicate clearly in meetings, email, and workplace discussions.",
    category: "PROFESSIONAL",
    assessmentFramework: null,
    skillSlugs: ["speaking", "writing", "pragmatics.register", "vocabulary.professional"],
  },
  {
    slug: "professional-communication",
    name: "Professional communication",
    description: "Handle professional conversations with clarity and appropriate register.",
    category: "PROFESSIONAL",
    assessmentFramework: null,
    skillSlugs: ["speaking.interaction", "writing", "pragmatics", "vocabulary.professional"],
  },
  {
    slug: "academic-english",
    name: "Academic English",
    description: "Read, write, and discuss academic material with precision.",
    category: "ACADEMIC",
    assessmentFramework: null,
    skillSlugs: ["reading", "writing", "vocabulary.academic", "speaking.coherence"],
  },
  {
    slug: "software-engineering-communication",
    name: "Software engineering communication",
    description: "Explain technical work, incidents, and trade-offs in the target language.",
    category: "PROFESSIONAL",
    assessmentFramework: null,
    skillSlugs: [
      "speaking.coherence",
      "writing.coherence",
      "vocabulary.professional",
      "pragmatics.register",
    ],
  },
  {
    slug: "job-interview-preparation",
    name: "Job interview preparation",
    description: "Answer interview questions clearly with relevant examples.",
    category: "PROFESSIONAL",
    assessmentFramework: null,
    skillSlugs: ["speaking.interaction", "speaking.coherence", "pragmatics.register"],
  },
  {
    slug: "university-preparation",
    name: "University preparation",
    description: "Prepare for university study, seminars, and academic writing.",
    category: "ACADEMIC",
    assessmentFramework: null,
    skillSlugs: ["reading", "writing", "listening", "speaking.coherence", "vocabulary.academic"],
  },
  {
    slug: "travel",
    name: "Travel",
    description: "Handle travel situations such as transport, hotels, and directions.",
    category: "GENERAL",
    assessmentFramework: null,
    skillSlugs: ["speaking.interaction", "listening.detail", "vocabulary.range"],
  },
  {
    slug: "daily-conversation",
    name: "Daily conversation",
    description: "Hold everyday conversations with more confidence and range.",
    category: "GENERAL",
    assessmentFramework: null,
    skillSlugs: ["speaking.fluency", "speaking.interaction", "listening.gist", "vocabulary.range"],
  },
];
