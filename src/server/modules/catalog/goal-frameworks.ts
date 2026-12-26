export type FrameworkSectionSeed = {
  slug: string;
  name: string;
  skillSlugs: readonly string[];
  taskFormats: readonly string[];
  timeLimitMinutes: number | null;
  notes: string;
};

export type FrameworkRubricSeed = {
  dimensions: readonly string[];
  notes: string;
};

export type UnofficialScoreMappingSeed = {
  kind: "ielts-band" | "toefl-total" | "pte-score" | "cambridge-scale";
  min: number;
  max: number;
  step: number;
  unitLabel: string;
  disclaimer: string;
};

export type GoalFrameworkSeed = {
  goalSlug: string;
  frameworkKey: string;
  version: number;
  slug: string;
  title: string;
  sourceNotes: string;
  sections: readonly FrameworkSectionSeed[];
  skillSlugs: readonly string[];
  objectiveSlugs: readonly string[];
  activityTypes: readonly string[];
  timeConstraints: {
    suggestedSessionMinutes: number;
    examTimingNotes: string | null;
  };
  rubrics: {
    MULTIPLE_CHOICE: FrameworkRubricSeed;
    FILL_IN_THE_BLANK: FrameworkRubricSeed;
    SHORT_ANSWER: FrameworkRubricSeed;
  };
  unofficialScoreMapping: UnofficialScoreMappingSeed | null;
};

const PRACTICE_ACTIVITY_TYPES = ["MULTIPLE_CHOICE", "FILL_IN_THE_BLANK", "SHORT_ANSWER"] as const;

const CLOSED_RECOGNITION: FrameworkRubricSeed = {
  dimensions: ["recognition", "accuracy"],
  notes: "Score recognition and accuracy. Do not score production or pronunciation.",
};

const CLOSED_FORM: FrameworkRubricSeed = {
  dimensions: ["accuracy", "form-control"],
  notes: "Score whether each blank matches an accepted form.",
};

const PRACTICE_SHORT: FrameworkRubricSeed = {
  dimensions: ["task-achievement", "clarity"],
  notes: "Score whether the written response meets the task and is understandable.",
};

function examDisclaimer(examName: string): string {
  return `${examName} figures here are unofficial practice estimates. They are not official exam scores, bands, or certificate results.`;
}

export const GOAL_FRAMEWORK_CATALOG: readonly GoalFrameworkSeed[] = [
  {
    goalSlug: "ielts-academic",
    frameworkKey: "ielts-academic",
    version: 1,
    slug: "ielts-academic.v1",
    title: "IELTS Academic",
    sourceNotes:
      "Unofficial practice structure based on the public IELTS Academic format: Listening, Academic Reading, Academic Writing, and Speaking. Scoring uses IELTS-style criteria and a 0-9 unofficial band mapping. This is not an official IELTS score.",
    sections: [
      {
        slug: "listening",
        name: "Listening",
        skillSlugs: ["listening", "listening.detail", "listening.gist"],
        taskFormats: ["form completion", "multiple choice", "matching"],
        timeLimitMinutes: 30,
        notes: "Audio playback is not available yet. Listening practice currently uses transcripts.",
      },
      {
        slug: "reading",
        name: "Academic Reading",
        skillSlugs: ["reading", "reading.gist", "reading.inference", "vocabulary.academic"],
        taskFormats: ["matching headings", "true/false/not given", "short answer"],
        timeLimitMinutes: 60,
        notes: "Academic texts and inference, not a full 40-item paper.",
      },
      {
        slug: "writing",
        name: "Academic Writing",
        skillSlugs: ["writing", "writing.task-achievement", "writing.coherence", "writing.lexis", "writing.grammar"],
        taskFormats: ["task 1 description", "task 2 argument"],
        timeLimitMinutes: 60,
        notes: "Short written responses use IELTS writing criteria without claiming a band.",
      },
      {
        slug: "speaking",
        name: "Speaking",
        skillSlugs: ["speaking", "speaking.coherence", "speaking.fluency", "speaking.interaction"],
        taskFormats: ["interview", "long turn", "discussion"],
        timeLimitMinutes: 14,
        notes: "Spoken audio is not scored yet. Written samples can still practice content and coherence.",
      },
    ],
    skillSlugs: ["speaking", "writing", "reading", "listening", "vocabulary.academic"],
    objectiveSlugs: ["paragraph-topic-sentences"],
    activityTypes: PRACTICE_ACTIVITY_TYPES,
    timeConstraints: {
      suggestedSessionMinutes: 20,
      examTimingNotes: "Official IELTS Academic timing is stored for later exam-shaped activities.",
    },
    rubrics: {
      MULTIPLE_CHOICE: CLOSED_RECOGNITION,
      FILL_IN_THE_BLANK: CLOSED_FORM,
      SHORT_ANSWER: {
        dimensions: ["task-response", "coherence-cohesion", "lexical-resource", "grammatical-range"],
        notes:
          "Use IELTS Academic writing/speaking practice criteria that a written response can assess. Do not score pronunciation. Do not report an official band.",
      },
    },
    unofficialScoreMapping: {
      kind: "ielts-band",
      min: 0,
      max: 9,
      step: 0.5,
      unitLabel: "unofficial IELTS practice band",
      disclaimer: examDisclaimer("IELTS Academic"),
    },
  },
  {
    goalSlug: "ielts-general",
    frameworkKey: "ielts-general",
    version: 1,
    slug: "ielts-general.v1",
    title: "IELTS General Training",
    sourceNotes:
      "Unofficial practice structure based on the public IELTS General Training format. Reading and writing tasks differ from Academic. This is not an official IELTS score.",
    sections: [
      {
        slug: "listening",
        name: "Listening",
        skillSlugs: ["listening", "listening.detail", "listening.gist"],
        taskFormats: ["form completion", "multiple choice", "matching"],
        timeLimitMinutes: 30,
        notes: "Shared listening format with Academic. Audio is not available yet.",
      },
      {
        slug: "reading",
        name: "General Training Reading",
        skillSlugs: ["reading", "reading.detail", "reading.gist"],
        taskFormats: ["everyday texts", "workplace texts", "general interest texts"],
        timeLimitMinutes: 60,
        notes: "General Training reading uses everyday and workplace texts.",
      },
      {
        slug: "writing",
        name: "General Training Writing",
        skillSlugs: ["writing", "writing.task-achievement", "pragmatics.register"],
        taskFormats: ["letter", "task 2 argument"],
        timeLimitMinutes: 60,
        notes: "Letter writing and register matter more than Academic Task 1.",
      },
      {
        slug: "speaking",
        name: "Speaking",
        skillSlugs: ["speaking", "speaking.interaction", "speaking.coherence"],
        taskFormats: ["interview", "long turn", "discussion"],
        timeLimitMinutes: 14,
        notes: "Spoken audio is not scored yet.",
      },
    ],
    skillSlugs: ["speaking", "writing", "reading", "listening"],
    objectiveSlugs: ["formal-requests"],
    activityTypes: PRACTICE_ACTIVITY_TYPES,
    timeConstraints: {
      suggestedSessionMinutes: 20,
      examTimingNotes: "Official IELTS General Training timing is stored for later exam-shaped activities.",
    },
    rubrics: {
      MULTIPLE_CHOICE: CLOSED_RECOGNITION,
      FILL_IN_THE_BLANK: CLOSED_FORM,
      SHORT_ANSWER: {
        dimensions: ["task-response", "coherence-cohesion", "lexical-resource", "grammatical-range"],
        notes:
          "Use IELTS General Training practice criteria for letters and everyday writing. Do not score pronunciation. Do not report an official band.",
      },
    },
    unofficialScoreMapping: {
      kind: "ielts-band",
      min: 0,
      max: 9,
      step: 0.5,
      unitLabel: "unofficial IELTS practice band",
      disclaimer: examDisclaimer("IELTS General Training"),
    },
  },
  {
    goalSlug: "toefl-ibt",
    frameworkKey: "toefl-ibt",
    version: 1,
    slug: "toefl-ibt.v1",
    title: "TOEFL iBT",
    sourceNotes:
      "Unofficial practice structure based on the public TOEFL iBT format. TOEFL uses section scores 0-30 and a 0-120 total, not IELTS bands. This is not an official TOEFL score.",
    sections: [
      {
        slug: "reading",
        name: "Reading",
        skillSlugs: ["reading", "reading.gist", "reading.inference", "vocabulary.academic"],
        taskFormats: ["academic passage questions"],
        timeLimitMinutes: 35,
        notes: "Academic reading, not a full TOEFL paper.",
      },
      {
        slug: "listening",
        name: "Listening",
        skillSlugs: ["listening", "listening.gist", "listening.detail"],
        taskFormats: ["lecture", "conversation"],
        timeLimitMinutes: 36,
        notes: "Audio playback is not available yet.",
      },
      {
        slug: "speaking",
        name: "Speaking",
        skillSlugs: ["speaking", "speaking.coherence", "speaking.fluency"],
        taskFormats: ["independent speaking", "integrated speaking"],
        timeLimitMinutes: 16,
        notes: "Spoken delivery is not scored yet.",
      },
      {
        slug: "writing",
        name: "Writing",
        skillSlugs: ["writing", "writing.task-achievement", "writing.coherence"],
        taskFormats: ["integrated writing", "academic discussion"],
        timeLimitMinutes: 29,
        notes: "Written responses use TOEFL topic-development and language-use criteria.",
      },
    ],
    skillSlugs: ["speaking", "writing", "reading", "listening", "vocabulary.academic"],
    objectiveSlugs: ["paragraph-topic-sentences"],
    activityTypes: PRACTICE_ACTIVITY_TYPES,
    timeConstraints: {
      suggestedSessionMinutes: 20,
      examTimingNotes: "Official TOEFL iBT section timing is stored for later exam-shaped activities.",
    },
    rubrics: {
      MULTIPLE_CHOICE: CLOSED_RECOGNITION,
      FILL_IN_THE_BLANK: CLOSED_FORM,
      SHORT_ANSWER: {
        dimensions: ["topic-development", "organization", "language-use"],
        notes:
          "Use TOEFL iBT writing practice criteria. Do not convert the result to an IELTS band or an official TOEFL score.",
      },
    },
    unofficialScoreMapping: {
      kind: "toefl-total",
      min: 0,
      max: 120,
      step: 1,
      unitLabel: "unofficial TOEFL practice total",
      disclaimer: examDisclaimer("TOEFL iBT"),
    },
  },
  {
    goalSlug: "pte-academic",
    frameworkKey: "pte-academic",
    version: 1,
    slug: "pte-academic.v1",
    title: "PTE Academic",
    sourceNotes:
      "Unofficial practice structure based on the public PTE Academic format. PTE uses a 10-90 score scale and integrated tasks. This is not an official PTE score.",
    sections: [
      {
        slug: "speaking-writing",
        name: "Speaking and Writing",
        skillSlugs: ["speaking", "writing", "writing.mechanics"],
        taskFormats: ["summarize written text", "essay", "describe image"],
        timeLimitMinutes: 54,
        notes: "Integrated speaking/writing. Audio scoring is not available yet.",
      },
      {
        slug: "reading",
        name: "Reading",
        skillSlugs: ["reading", "reading.detail", "reading.inference"],
        taskFormats: ["fill in the blanks", "reorder paragraphs", "multiple choice"],
        timeLimitMinutes: 30,
        notes: "PTE reading includes integrated item types.",
      },
      {
        slug: "listening",
        name: "Listening",
        skillSlugs: ["listening", "listening.detail", "writing.mechanics"],
        taskFormats: ["summarize spoken text", "write from dictation", "highlight"],
        timeLimitMinutes: 30,
        notes: "Dictation and spoken summaries wait for audio.",
      },
    ],
    skillSlugs: ["speaking", "writing", "reading", "listening"],
    objectiveSlugs: ["paragraph-topic-sentences"],
    activityTypes: PRACTICE_ACTIVITY_TYPES,
    timeConstraints: {
      suggestedSessionMinutes: 20,
      examTimingNotes: "Official PTE Academic timing is stored for later exam-shaped activities.",
    },
    rubrics: {
      MULTIPLE_CHOICE: CLOSED_RECOGNITION,
      FILL_IN_THE_BLANK: {
        dimensions: ["accuracy", "form-control", "spelling"],
        notes: "PTE fill-in items score accepted form and spelling. Do not report an official PTE score.",
      },
      SHORT_ANSWER: {
        dimensions: ["content", "form", "grammar", "vocabulary", "spelling"],
        notes:
          "Use PTE Academic written-response practice criteria. Do not convert the result to an IELTS band or an official PTE score.",
      },
    },
    unofficialScoreMapping: {
      kind: "pte-score",
      min: 10,
      max: 90,
      step: 1,
      unitLabel: "unofficial PTE practice score",
      disclaimer: examDisclaimer("PTE Academic"),
    },
  },
  {
    goalSlug: "cambridge-english",
    frameworkKey: "cambridge-english",
    version: 1,
    slug: "cambridge-english.v1",
    title: "Cambridge English",
    sourceNotes:
      "Unofficial practice structure for Cambridge English exam tasks. Cambridge uses its own scale and paper structure, not IELTS bands or TOEFL totals. This is not an official Cambridge result.",
    sections: [
      {
        slug: "reading-use",
        name: "Reading and Use of English",
        skillSlugs: ["reading", "grammar", "vocabulary"],
        taskFormats: ["multiple choice cloze", "word formation", "reading"],
        timeLimitMinutes: 75,
        notes: "Use of English is practiced with closed items until more card types exist.",
      },
      {
        slug: "writing",
        name: "Writing",
        skillSlugs: ["writing", "writing.task-achievement", "writing.coherence"],
        taskFormats: ["essay", "email", "report"],
        timeLimitMinutes: 80,
        notes: "Written responses use Cambridge content and communicative-achievement criteria.",
      },
      {
        slug: "listening",
        name: "Listening",
        skillSlugs: ["listening"],
        taskFormats: ["multiple choice", "sentence completion"],
        timeLimitMinutes: 40,
        notes: "Audio playback is not available yet.",
      },
      {
        slug: "speaking",
        name: "Speaking",
        skillSlugs: ["speaking", "speaking.interaction"],
        taskFormats: ["interview", "collaborative task", "long turn"],
        timeLimitMinutes: 15,
        notes: "Spoken audio is not scored yet.",
      },
    ],
    skillSlugs: ["speaking", "writing", "reading", "listening"],
    objectiveSlugs: ["paragraph-topic-sentences"],
    activityTypes: PRACTICE_ACTIVITY_TYPES,
    timeConstraints: {
      suggestedSessionMinutes: 20,
      examTimingNotes: "Official Cambridge paper timing is stored for later exam-shaped activities.",
    },
    rubrics: {
      MULTIPLE_CHOICE: CLOSED_RECOGNITION,
      FILL_IN_THE_BLANK: CLOSED_FORM,
      SHORT_ANSWER: {
        dimensions: ["content", "communicative-achievement", "organisation", "language"],
        notes:
          "Use Cambridge English writing practice criteria. Do not report an official Cambridge scale or certificate result.",
      },
    },
    unofficialScoreMapping: {
      kind: "cambridge-scale",
      min: 80,
      max: 230,
      step: 1,
      unitLabel: "unofficial Cambridge practice scale",
      disclaimer: examDisclaimer("Cambridge English"),
    },
  },
  ...nonExamFrameworks(),
];

function nonExamFrameworks(): GoalFrameworkSeed[] {
  const goals: Array<{
    goalSlug: string;
    title: string;
    skillSlugs: readonly string[];
    objectiveSlugs: readonly string[];
    notes: string;
  }> = [
    {
      goalSlug: "general-english",
      title: "General English",
      skillSlugs: ["speaking", "writing", "reading", "listening", "grammar", "vocabulary"],
      objectiveSlugs: ["past-simple", "present-perfect"],
      notes: "Everyday language practice across the four skills.",
    },
    {
      goalSlug: "business-english",
      title: "Business English",
      skillSlugs: ["speaking", "writing", "pragmatics.register", "vocabulary.professional"],
      objectiveSlugs: ["formal-requests"],
      notes: "Meetings, email, and workplace discussion.",
    },
    {
      goalSlug: "professional-communication",
      title: "Professional communication",
      skillSlugs: ["speaking.interaction", "writing", "pragmatics", "vocabulary.professional"],
      objectiveSlugs: ["formal-requests", "follow-up-questions"],
      notes: "Clear professional conversations and writing.",
    },
    {
      goalSlug: "academic-english",
      title: "Academic English",
      skillSlugs: ["reading", "writing", "vocabulary.academic", "speaking.coherence"],
      objectiveSlugs: ["paragraph-topic-sentences"],
      notes: "Academic reading, writing, and discussion.",
    },
    {
      goalSlug: "software-engineering-communication",
      title: "Software engineering communication",
      skillSlugs: ["speaking.coherence", "writing.coherence", "vocabulary.professional", "pragmatics.register"],
      objectiveSlugs: ["incident-communication"],
      notes: "Explain technical work, incidents, and trade-offs.",
    },
    {
      goalSlug: "job-interview-preparation",
      title: "Job interview preparation",
      skillSlugs: ["speaking.interaction", "speaking.coherence", "pragmatics.register"],
      objectiveSlugs: ["follow-up-questions"],
      notes: "Interview answers with relevant examples. Full interview sessions come later.",
    },
    {
      goalSlug: "university-preparation",
      title: "University preparation",
      skillSlugs: ["reading", "writing", "listening", "speaking.coherence", "vocabulary.academic"],
      objectiveSlugs: ["paragraph-topic-sentences"],
      notes: "Seminars, academic writing, and study listening.",
    },
    {
      goalSlug: "travel",
      title: "Travel",
      skillSlugs: ["speaking.interaction", "listening.detail", "vocabulary.range"],
      objectiveSlugs: ["follow-up-questions"],
      notes: "Transport, hotels, and directions.",
    },
    {
      goalSlug: "daily-conversation",
      title: "Daily conversation",
      skillSlugs: ["speaking.fluency", "speaking.interaction", "listening.gist", "vocabulary.range"],
      objectiveSlugs: ["follow-up-questions"],
      notes: "Everyday conversation with more confidence and range.",
    },
  ];

  return goals.map((goal) => ({
    goalSlug: goal.goalSlug,
    frameworkKey: goal.goalSlug,
    version: 1,
    slug: `${goal.goalSlug}.v1`,
    title: goal.title,
    sourceNotes: goal.notes,
    sections: [
      {
        slug: "practice",
        name: "Goal practice",
        skillSlugs: goal.skillSlugs,
        taskFormats: ["multiple choice", "fill in the blank", "short answer"],
        timeLimitMinutes: null,
        notes: goal.notes,
      },
    ],
    skillSlugs: goal.skillSlugs,
    objectiveSlugs: goal.objectiveSlugs,
    activityTypes: PRACTICE_ACTIVITY_TYPES,
    timeConstraints: {
      suggestedSessionMinutes: 15,
      examTimingNotes: null,
    },
    rubrics: {
      MULTIPLE_CHOICE: CLOSED_RECOGNITION,
      FILL_IN_THE_BLANK: CLOSED_FORM,
      SHORT_ANSWER: PRACTICE_SHORT,
    },
    unofficialScoreMapping: null,
  }));
}

export function getCatalogFrameworkByGoalSlug(goalSlug: string): GoalFrameworkSeed | undefined {
  return GOAL_FRAMEWORK_CATALOG.find((item) => item.goalSlug === goalSlug);
}
