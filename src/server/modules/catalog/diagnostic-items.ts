import type { DiagnosticTopLevelSkill } from "@/server/modules/assessments/diagnostic-item";

export type DiagnosticItemSeed = {
  key: string;
  languageCode: string;
  cardType: "READING" | "LISTENING" | "WRITING" | "SPEAKING";
  difficulty: number;
  topLevelSkill: DiagnosticTopLevelSkill;
  skillSlugs: readonly string[];
  topicSlug: string;
  scenario: string;
  context: string;
  instructions: string;
  content: {
    prompt: string;
    passage?: string;
    transcript?: string;
    options?: readonly { id: string; text: string }[];
    minWords?: number;
    maxWords?: number;
  };
  expectedAnswer: {
    correctOptionId?: string;
    acceptedAnswers?: readonly string[];
    keywords?: readonly string[];
    minWords?: number;
  };
};

type LocalizedCopy = {
  languageCode: string;
  readingEasy: DiagnosticItemSeed["content"] & { accepted?: never };
  readingEasyAnswer: string;
  readingHardPassage: string;
  readingHardPrompt: string;
  readingHardOptions: readonly { id: string; text: string }[];
  readingHardAnswer: string;
  listeningEasyTranscript: string;
  listeningEasyPrompt: string;
  listeningEasyOptions: readonly { id: string; text: string }[];
  listeningEasyAnswer: string;
  listeningHardTranscript: string;
  listeningHardPrompt: string;
  listeningHardOptions: readonly { id: string; text: string }[];
  listeningHardAnswer: string;
  writingPrompt: string;
  writingHardPrompt: string;
  speakingPrompt: string;
  speakingHardPrompt: string;
  writingKeywords: readonly string[];
  writingHardKeywords: readonly string[];
  speakingKeywords: readonly string[];
  speakingHardKeywords: readonly string[];
  scenarioReading: string;
  scenarioListening: string;
  scenarioWriting: string;
  scenarioSpeaking: string;
  instructionChoice: string;
  instructionWrite: string;
  instructionSpeak: string;
  contextTranscript: string;
};

function choiceItem(
  copy: LocalizedCopy,
  input: {
    key: string;
    cardType: "READING" | "LISTENING";
    difficulty: number;
    topLevelSkill: "reading" | "listening";
    skillSlugs: readonly string[];
    topicSlug: string;
    scenario: string;
    context: string;
    prompt: string;
    passage?: string;
    transcript?: string;
    options: readonly { id: string; text: string }[];
    correctOptionId: string;
  },
): DiagnosticItemSeed {
  return {
    key: `${copy.languageCode}-${input.key}`,
    languageCode: copy.languageCode,
    cardType: input.cardType,
    difficulty: input.difficulty,
    topLevelSkill: input.topLevelSkill,
    skillSlugs: input.skillSlugs,
    topicSlug: input.topicSlug,
    scenario: input.scenario,
    context: input.context,
    instructions: copy.instructionChoice,
    content: {
      prompt: input.prompt,
      passage: input.passage,
      transcript: input.transcript,
      options: input.options,
    },
    expectedAnswer: { correctOptionId: input.correctOptionId },
  };
}

function productionItem(
  copy: LocalizedCopy,
  input: {
    key: string;
    cardType: "WRITING" | "SPEAKING";
    difficulty: number;
    topLevelSkill: "writing" | "speaking";
    skillSlugs: readonly string[];
    topicSlug: string;
    scenario: string;
    prompt: string;
    keywords: readonly string[];
    minWords: number;
  },
): DiagnosticItemSeed {
  return {
    key: `${copy.languageCode}-${input.key}`,
    languageCode: copy.languageCode,
    cardType: input.cardType,
    difficulty: input.difficulty,
    topLevelSkill: input.topLevelSkill,
    skillSlugs: input.skillSlugs,
    topicSlug: input.topicSlug,
    scenario: input.scenario,
    context:
      input.cardType === "SPEAKING"
        ? "Spoken production is sampled as a written response until audio is available."
        : "Written production sample.",
    instructions: input.cardType === "SPEAKING" ? copy.instructionSpeak : copy.instructionWrite,
    content: {
      prompt: input.prompt,
      minWords: input.minWords,
    },
    expectedAnswer: {
      keywords: input.keywords,
      minWords: input.minWords,
    },
  };
}

function itemsFromCopy(copy: LocalizedCopy): DiagnosticItemSeed[] {
  return [
    choiceItem(copy, {
      key: "reading-easy",
      cardType: "READING",
      difficulty: 3,
      topLevelSkill: "reading",
      skillSlugs: ["reading", "reading.detail"],
      topicSlug: "daily-life",
      scenario: copy.scenarioReading,
      context: "Short public notice.",
      prompt: copy.readingEasy.prompt,
      passage: copy.readingEasy.passage,
      options: copy.readingEasy.options ?? [],
      correctOptionId: copy.readingEasyAnswer,
    }),
    choiceItem(copy, {
      key: "reading-hard",
      cardType: "READING",
      difficulty: 7,
      topLevelSkill: "reading",
      skillSlugs: ["reading", "reading.inference"],
      topicSlug: "workplace",
      scenario: copy.scenarioReading,
      context: "Workplace message that requires inference.",
      prompt: copy.readingHardPrompt,
      passage: copy.readingHardPassage,
      options: copy.readingHardOptions,
      correctOptionId: copy.readingHardAnswer,
    }),
    choiceItem(copy, {
      key: "listening-easy",
      cardType: "LISTENING",
      difficulty: 3,
      topLevelSkill: "listening",
      skillSlugs: ["listening", "listening.detail"],
      topicSlug: "travel",
      scenario: copy.scenarioListening,
      context: copy.contextTranscript,
      prompt: copy.listeningEasyPrompt,
      transcript: copy.listeningEasyTranscript,
      options: copy.listeningEasyOptions,
      correctOptionId: copy.listeningEasyAnswer,
    }),
    choiceItem(copy, {
      key: "listening-hard",
      cardType: "LISTENING",
      difficulty: 7,
      topLevelSkill: "listening",
      skillSlugs: ["listening", "listening.inference"],
      topicSlug: "workplace",
      scenario: copy.scenarioListening,
      context: copy.contextTranscript,
      prompt: copy.listeningHardPrompt,
      transcript: copy.listeningHardTranscript,
      options: copy.listeningHardOptions,
      correctOptionId: copy.listeningHardAnswer,
    }),
    productionItem(copy, {
      key: "writing-medium",
      cardType: "WRITING",
      difficulty: 4,
      topLevelSkill: "writing",
      skillSlugs: ["writing", "writing.task-achievement"],
      topicSlug: "workplace",
      scenario: copy.scenarioWriting,
      prompt: copy.writingPrompt,
      keywords: copy.writingKeywords,
      minWords: 30,
    }),
    productionItem(copy, {
      key: "writing-hard",
      cardType: "WRITING",
      difficulty: 7,
      topLevelSkill: "writing",
      skillSlugs: ["writing", "writing.coherence", "vocabulary.professional"],
      topicSlug: "software-engineering",
      scenario: copy.scenarioWriting,
      prompt: copy.writingHardPrompt,
      keywords: copy.writingHardKeywords,
      minWords: 40,
    }),
    productionItem(copy, {
      key: "speaking-medium",
      cardType: "SPEAKING",
      difficulty: 4,
      topLevelSkill: "speaking",
      skillSlugs: ["speaking", "speaking.fluency", "speaking.interaction"],
      topicSlug: "daily-life",
      scenario: copy.scenarioSpeaking,
      prompt: copy.speakingPrompt,
      keywords: copy.speakingKeywords,
      minWords: 25,
    }),
    productionItem(copy, {
      key: "speaking-hard",
      cardType: "SPEAKING",
      difficulty: 7,
      topLevelSkill: "speaking",
      skillSlugs: ["speaking", "speaking.coherence", "pragmatics.register"],
      topicSlug: "interviews",
      scenario: copy.scenarioSpeaking,
      prompt: copy.speakingHardPrompt,
      keywords: copy.speakingHardKeywords,
      minWords: 40,
    }),
  ];
}

const ENGLISH: LocalizedCopy = {
  languageCode: "en",
  readingEasy: {
    prompt: "When does the library close on weekdays?",
    passage:
      "The community library is open from 9 a.m. to 6 p.m. on weekdays. On Saturdays it opens at 10 a.m. and closes at 2 p.m. It is closed on Sundays.",
    options: [
      { id: "a", text: "2 p.m." },
      { id: "b", text: "6 p.m." },
      { id: "c", text: "9 a.m." },
      { id: "d", text: "10 a.m." },
    ],
  },
  readingEasyAnswer: "b",
  readingHardPassage:
    "Maya sent the revised proposal on Tuesday, but the client asked for one more cost breakdown before Friday's review. She finished the breakdown on Thursday evening and uploaded both files that night.",
  readingHardPrompt: "Why did Maya prepare a cost breakdown?",
  readingHardOptions: [
    { id: "a", text: "The client requested it before Friday's review." },
    { id: "b", text: "The library asked for a budget." },
    { id: "c", text: "She missed Tuesday's deadline." },
    { id: "d", text: "The office was closed on Thursday." },
  ],
  readingHardAnswer: "a",
  listeningEasyTranscript:
    "The train to the city center leaves from platform 4 in twelve minutes. Please keep your ticket ready.",
  listeningEasyPrompt: "Where does the train leave from?",
  listeningEasyOptions: [
    { id: "a", text: "Platform 2" },
    { id: "b", text: "Platform 4" },
    { id: "c", text: "Platform 12" },
    { id: "d", text: "The ticket office" },
  ],
  listeningEasyAnswer: "b",
  listeningHardTranscript:
    "I know the demo is tomorrow, but the staging server is still failing the payment test. If we cannot fix it this afternoon, we should tell the client and move the demo to Monday.",
  listeningHardPrompt: "What does the speaker suggest if the problem is not fixed today?",
  listeningHardOptions: [
    { id: "a", text: "Cancel the project." },
    { id: "b", text: "Move the demo to Monday." },
    { id: "c", text: "Ignore the payment test." },
    { id: "d", text: "Restart a laptop and continue." },
  ],
  listeningHardAnswer: "b",
  writingPrompt:
    "You missed a team meeting. Write a short message explaining why, what decision you missed, and when you can catch up.",
  writingHardPrompt:
    "Write a short update to a colleague about a production incident: what failed, who was affected, and what you will do next.",
  speakingPrompt:
    "A new neighbor asks what you usually do on weekends. Write what you would say, including at least two activities.",
  speakingHardPrompt:
    "An interviewer asks you to describe a difficult problem you solved. Write the answer you would give, including the situation, your action, and the result.",
  writingKeywords: ["meeting", "sorry", "because", "tomorrow"],
  writingHardKeywords: ["incident", "users", "failed", "next"],
  speakingKeywords: ["weekend", "usually", "and"],
  speakingHardKeywords: ["problem", "because", "then", "result"],
  scenarioReading: "You are checking a short written message.",
  scenarioListening: "You are listening to a short announcement or colleague.",
  scenarioWriting: "You need to write a practical message.",
  scenarioSpeaking: "You need to respond in a spoken situation.",
  instructionChoice: "Read the material and choose the best answer.",
  instructionWrite: "Write your response in the target language.",
  instructionSpeak: "Write what you would say. Audio recording is not available yet.",
  contextTranscript: "Listening sample shown as a transcript until audio is available.",
};

function translateCopy(languageCode: string, overrides: Partial<LocalizedCopy>): LocalizedCopy {
  return { ...ENGLISH, ...overrides, languageCode };
}

const LOCALIZED: LocalizedCopy[] = [
  ENGLISH,
  translateCopy("fa", {
    readingEasy: {
      prompt: "کتابخانه در روزهای هفته چه ساعتی بسته می‌شود؟",
      passage:
        "کتابخانه محله در روزهای هفته از ساعت ۹ صبح تا ۶ عصر باز است. شنبه‌ها از ۱۰ صبح تا ۲ بعدازظهر باز است و یکشنبه‌ها تعطیل است.",
      options: [
        { id: "a", text: "۲ بعدازظهر" },
        { id: "b", text: "۶ عصر" },
        { id: "c", text: "۹ صبح" },
        { id: "d", text: "۱۰ صبح" },
      ],
    },
    readingHardPassage:
      "مایا پیشنهاد اصلاح‌شده را سه‌شنبه فرستاد، اما مشتری قبل از بررسی جمعه یک جدول هزینه دیگر خواست. او جدول را پنجشنبه عصر تمام کرد و هر دو فایل را همان شب بارگذاری کرد.",
    readingHardPrompt: "چرا مایا جدول هزینه را آماده کرد؟",
    readingHardOptions: [
      { id: "a", text: "مشتری آن را قبل از بررسی جمعه خواسته بود." },
      { id: "b", text: "کتابخانه بودجه خواسته بود." },
      { id: "c", text: "او مهلت سه‌شنبه را از دست داده بود." },
      { id: "d", text: "دفتر پنجشنبه تعطیل بود." },
    ],
    listeningEasyTranscript:
      "قطار مرکز شهر تا دوازده دقیقه دیگر از سکوی ۴ حرکت می‌کند. لطفاً بلیت خود را آماده نگه دارید.",
    listeningEasyPrompt: "قطار از کدام سکو حرکت می‌کند؟",
    listeningEasyOptions: [
      { id: "a", text: "سکوی ۲" },
      { id: "b", text: "سکوی ۴" },
      { id: "c", text: "سکوی ۱۲" },
      { id: "d", text: "باجه بلیت" },
    ],
    listeningHardTranscript:
      "می‌دانم دمو فرداست، اما سرور آزمایشی هنوز در تست پرداخت شکست می‌خورد. اگر تا بعدازظهر درست نشود، باید به مشتری بگوییم و دمو را به دوشنبه منتقل کنیم.",
    listeningHardPrompt: "اگر مشکل امروز حل نشود، گوینده چه پیشنهادی می‌دهد؟",
    listeningHardOptions: [
      { id: "a", text: "لغو پروژه" },
      { id: "b", text: "انتقال دمو به دوشنبه" },
      { id: "c", text: "نادیده گرفتن تست پرداخت" },
      { id: "d", text: "راه‌اندازی دوباره لپ‌تاپ" },
    ],
    writingPrompt:
      "جلسه تیم را از دست داده‌اید. پیام کوتاهی بنویسید و دلیل، تصمیم ازدست‌رفته، و زمان جبران را توضیح دهید.",
    writingHardPrompt:
      "برای یک همکار درباره یک حادثه عملیاتی بنویسید: چه چیزی خراب شد، چه کسانی آسیب دیدند، و قدم بعدی چیست.",
    speakingPrompt:
      "همسایه جدید می‌پرسد آخر هفته معمولاً چه می‌کنید. پاسخی بنویسید که حداقل دو فعالیت داشته باشد.",
    speakingHardPrompt:
      "مصاحبه‌کننده می‌خواهد یک مشکل دشوار را که حل کرده‌اید شرح دهید. موقعیت، اقدام، و نتیجه را بنویسید.",
    writingKeywords: ["جلسه", "چون", "فردا"],
    writingHardKeywords: ["حادثه", "کاربر", "بعد"],
    speakingKeywords: ["آخر", "هفته", "معمولاً"],
    speakingHardKeywords: ["مشکل", "سپس", "نتیجه"],
    scenarioReading: "در حال خواندن یک پیام کوتاه هستید.",
    scenarioListening: "در حال شنیدن یک اطلاعیه کوتاه هستید.",
    scenarioWriting: "باید یک پیام کاربردی بنویسید.",
    scenarioSpeaking: "باید در یک موقعیت گفتاری پاسخ دهید.",
    instructionChoice: "متن را بخوانید و بهترین پاسخ را انتخاب کنید.",
    instructionWrite: "پاسخ را به زبان مقصد بنویسید.",
    instructionSpeak: "آنچه را می‌گویید بنویسید. ضبط صدا هنوز در دسترس نیست.",
    contextTranscript: "نمونه شنیداری تا آماده شدن صدا به‌صورت متن نمایش داده می‌شود.",
  }),
  translateCopy("de", {
    readingEasy: {
      prompt: "Wann schließt die Bibliothek an Wochentagen?",
      passage:
        "Die Stadtteilbibliothek ist werktags von 9 bis 18 Uhr geöffnet. Samstags öffnet sie um 10 Uhr und schließt um 14 Uhr. Sonntags ist sie geschlossen.",
      options: [
        { id: "a", text: "14 Uhr" },
        { id: "b", text: "18 Uhr" },
        { id: "c", text: "9 Uhr" },
        { id: "d", text: "10 Uhr" },
      ],
    },
    readingHardPassage:
      "Maya schickte den überarbeiteten Vorschlag am Dienstag, aber der Kunde wollte vor der Prüfung am Freitag noch eine Kostenaufstellung. Sie beendete die Aufstellung am Donnerstagabend und lud beide Dateien in derselben Nacht hoch.",
    readingHardPrompt: "Warum erstellte Maya eine Kostenaufstellung?",
    readingHardOptions: [
      { id: "a", text: "Der Kunde bat vor der Freitagsprüfung darum." },
      { id: "b", text: "Die Bibliothek brauchte ein Budget." },
      { id: "c", text: "Sie verpasste die Frist am Dienstag." },
      { id: "d", text: "Das Büro war am Donnerstag geschlossen." },
    ],
    listeningEasyTranscript:
      "Der Zug in die Innenstadt fährt in zwölf Minuten von Gleis 4 ab. Bitte halten Sie Ihre Fahrkarte bereit.",
    listeningEasyPrompt: "Von welchem Gleis fährt der Zug ab?",
    listeningEasyOptions: [
      { id: "a", text: "Gleis 2" },
      { id: "b", text: "Gleis 4" },
      { id: "c", text: "Gleis 12" },
      { id: "d", text: "Fahrkartenschalter" },
    ],
    listeningHardTranscript:
      "Ich weiß, dass die Demo morgen ist, aber der Staging-Server scheitert weiter am Zahlungstest. Wenn wir das heute Nachmittag nicht beheben, sollten wir den Kunden informieren und die Demo auf Montag verschieben.",
    listeningHardPrompt: "Was schlägt die sprechende Person vor, wenn das Problem heute nicht gelöst wird?",
    listeningHardOptions: [
      { id: "a", text: "Das Projekt abbrechen." },
      { id: "b", text: "Die Demo auf Montag verschieben." },
      { id: "c", text: "Den Zahlungstest ignorieren." },
      { id: "d", text: "Einen Laptop neu starten." },
    ],
    writingPrompt:
      "Sie haben ein Teammeeting verpasst. Schreiben Sie eine kurze Nachricht mit dem Grund, der verpassten Entscheidung und einem neuen Termin.",
    writingHardPrompt:
      "Schreiben Sie einer Kollegin eine kurze Meldung zu einem Produktionsvorfall: Was ist ausgefallen, wer war betroffen, und was tun Sie als Nächstes?",
    speakingPrompt:
      "Eine neue Nachbarin fragt, was Sie am Wochenende gewöhnlich tun. Schreiben Sie Ihre Antwort mit mindestens zwei Aktivitäten.",
    speakingHardPrompt:
      "Ein Interviewer bittet Sie, ein schwieriges Problem zu beschreiben, das Sie gelöst haben. Nennen Sie Situation, Handlung und Ergebnis.",
    writingKeywords: ["termin", "weil", "morgen"],
    writingHardKeywords: ["vorfall", "nutzer", "danach"],
    speakingKeywords: ["wochenende", "und"],
    speakingHardKeywords: ["problem", "dann", "ergebnis"],
    scenarioReading: "Sie lesen eine kurze schriftliche Nachricht.",
    scenarioListening: "Sie hören eine kurze Durchsage.",
    scenarioWriting: "Sie müssen eine praktische Nachricht schreiben.",
    scenarioSpeaking: "Sie müssen in einer gesprochenen Situation antworten.",
    instructionChoice: "Lesen Sie das Material und wählen Sie die beste Antwort.",
    instructionWrite: "Schreiben Sie Ihre Antwort in der Zielsprache.",
    instructionSpeak: "Schreiben Sie, was Sie sagen würden. Audio ist noch nicht verfügbar.",
    contextTranscript: "Das Hörbeispiel erscheint als Transkript, bis Audio verfügbar ist.",
  }),
];

// Remaining languages use concise original items so every catalog language can run a diagnostic.
function compactCopy(
  languageCode: string,
  texts: {
    closeWeekday: string;
    libraryPassage: string;
    optionEarly: string;
    optionClose: string;
    optionOpen: string;
    optionSaturday: string;
    readingPrompt: string;
    workplacePassage: string;
    workplacePrompt: string;
    workplaceCorrect: string;
    workplaceWrong1: string;
    workplaceWrong2: string;
    workplaceWrong3: string;
    listenTranscript: string;
    listenPrompt: string;
    platform2: string;
    platform4: string;
    platform12: string;
    ticketOffice: string;
    listenHardTranscript: string;
    listenHardPrompt: string;
    moveMonday: string;
    cancelProject: string;
    ignoreTest: string;
    restartLaptop: string;
    writingPrompt: string;
    writingHardPrompt: string;
    speakingPrompt: string;
    speakingHardPrompt: string;
    writingKeywords: readonly string[];
    writingHardKeywords: readonly string[];
    speakingKeywords: readonly string[];
    speakingHardKeywords: readonly string[];
  },
): LocalizedCopy {
  return translateCopy(languageCode, {
    readingEasy: {
      prompt: texts.readingPrompt,
      passage: texts.libraryPassage,
      options: [
        { id: "a", text: texts.optionEarly },
        { id: "b", text: texts.optionClose },
        { id: "c", text: texts.optionOpen },
        { id: "d", text: texts.optionSaturday },
      ],
    },
    readingEasyAnswer: "b",
    readingHardPassage: texts.workplacePassage,
    readingHardPrompt: texts.workplacePrompt,
    readingHardOptions: [
      { id: "a", text: texts.workplaceCorrect },
      { id: "b", text: texts.workplaceWrong1 },
      { id: "c", text: texts.workplaceWrong2 },
      { id: "d", text: texts.workplaceWrong3 },
    ],
    listeningEasyTranscript: texts.listenTranscript,
    listeningEasyPrompt: texts.listenPrompt,
    listeningEasyOptions: [
      { id: "a", text: texts.platform2 },
      { id: "b", text: texts.platform4 },
      { id: "c", text: texts.platform12 },
      { id: "d", text: texts.ticketOffice },
    ],
    listeningHardTranscript: texts.listenHardTranscript,
    listeningHardPrompt: texts.listenHardPrompt,
    listeningHardOptions: [
      { id: "a", text: texts.cancelProject },
      { id: "b", text: texts.moveMonday },
      { id: "c", text: texts.ignoreTest },
      { id: "d", text: texts.restartLaptop },
    ],
    writingPrompt: texts.writingPrompt,
    writingHardPrompt: texts.writingHardPrompt,
    speakingPrompt: texts.speakingPrompt,
    speakingHardPrompt: texts.speakingHardPrompt,
    writingKeywords: texts.writingKeywords,
    writingHardKeywords: texts.writingHardKeywords,
    speakingKeywords: texts.speakingKeywords,
    speakingHardKeywords: texts.speakingHardKeywords,
  });
}

LOCALIZED.push(
  compactCopy("fr", {
    closeWeekday: "18 h",
    libraryPassage:
      "La bibliothèque de quartier est ouverte de 9 h à 18 h en semaine. Le samedi, elle ouvre à 10 h et ferme à 14 h. Elle est fermée le dimanche.",
    optionEarly: "14 h",
    optionClose: "18 h",
    optionOpen: "9 h",
    optionSaturday: "10 h",
    readingPrompt: "À quelle heure la bibliothèque ferme-t-elle en semaine ?",
    workplacePassage:
      "Maya a envoyé la proposition révisée mardi, mais le client a demandé un nouveau détail des coûts avant la revue de vendredi. Elle a terminé ce détail jeudi soir et a téléversé les deux fichiers la même nuit.",
    workplacePrompt: "Pourquoi Maya a-t-elle préparé un détail des coûts ?",
    workplaceCorrect: "Le client l'a demandé avant la revue de vendredi.",
    workplaceWrong1: "La bibliothèque avait besoin d'un budget.",
    workplaceWrong2: "Elle a manqué l'échéance de mardi.",
    workplaceWrong3: "Le bureau était fermé jeudi.",
    listenTranscript:
      "Le train pour le centre-ville part du quai 4 dans douze minutes. Veuillez préparer votre billet.",
    listenPrompt: "De quel quai part le train ?",
    platform2: "Quai 2",
    platform4: "Quai 4",
    platform12: "Quai 12",
    ticketOffice: "Le guichet",
    listenHardTranscript:
      "Je sais que la démo est demain, mais le serveur de préproduction échoue encore au test de paiement. Si nous ne le corrigeons pas cet après-midi, nous devons prévenir le client et reporter la démo à lundi.",
    listenHardPrompt: "Que propose la personne si le problème n'est pas corrigé aujourd'hui ?",
    moveMonday: "Reporter la démo à lundi.",
    cancelProject: "Annuler le projet.",
    ignoreTest: "Ignorer le test de paiement.",
    restartLaptop: "Redémarrer un ordinateur.",
    writingPrompt:
      "Vous avez manqué une réunion d'équipe. Écrivez un court message avec la raison, la décision manquée et un moment pour rattraper.",
    writingHardPrompt:
      "Écrivez à un collègue au sujet d'un incident de production : ce qui a échoué, qui a été touché, et la prochaine action.",
    speakingPrompt:
      "Un nouveau voisin demande ce que vous faites le week-end. Écrivez votre réponse avec au moins deux activités.",
    speakingHardPrompt:
      "Un recruteur vous demande de décrire un problème difficile que vous avez résolu. Indiquez la situation, votre action et le résultat.",
    writingKeywords: ["réunion", "parce", "demain"],
    writingHardKeywords: ["incident", "utilisateurs", "ensuite"],
    speakingKeywords: ["week-end", "et"],
    speakingHardKeywords: ["problème", "ensuite", "résultat"],
  }),
  compactCopy("es", {
    closeWeekday: "18:00",
    libraryPassage:
      "La biblioteca del barrio abre de 9:00 a 18:00 entre semana. El sábado abre a las 10:00 y cierra a las 14:00. El domingo está cerrada.",
    optionEarly: "14:00",
    optionClose: "18:00",
    optionOpen: "9:00",
    optionSaturday: "10:00",
    readingPrompt: "¿A qué hora cierra la biblioteca entre semana?",
    workplacePassage:
      "Maya envió la propuesta revisada el martes, pero el cliente pidió otro desglose de costes antes de la revisión del viernes. Terminó el desglose el jueves por la tarde y subió ambos archivos esa noche.",
    workplacePrompt: "¿Por qué preparó Maya un desglose de costes?",
    workplaceCorrect: "El cliente lo pidió antes de la revisión del viernes.",
    workplaceWrong1: "La biblioteca necesitaba un presupuesto.",
    workplaceWrong2: "Ella perdió el plazo del martes.",
    workplaceWrong3: "La oficina estaba cerrada el jueves.",
    listenTranscript:
      "El tren al centro sale del andén 4 en doce minutos. Tenga preparado su billete.",
    listenPrompt: "¿De qué andén sale el tren?",
    platform2: "Andén 2",
    platform4: "Andén 4",
    platform12: "Andén 12",
    ticketOffice: "La taquilla",
    listenHardTranscript:
      "Sé que la demo es mañana, pero el servidor de pruebas sigue fallando el test de pago. Si no lo arreglamos esta tarde, debemos avisar al cliente y mover la demo al lunes.",
    listenHardPrompt: "¿Qué propone la persona si el problema no se arregla hoy?",
    moveMonday: "Mover la demo al lunes.",
    cancelProject: "Cancelar el proyecto.",
    ignoreTest: "Ignorar el test de pago.",
    restartLaptop: "Reiniciar un portátil.",
    writingPrompt:
      "Faltaste a una reunión de equipo. Escribe un mensaje corto con el motivo, la decisión que te perdiste y cuándo puedes ponerte al día.",
    writingHardPrompt:
      "Escribe a un colega sobre un incidente de producción: qué falló, quién se vio afectado y qué harás después.",
    speakingPrompt:
      "Un vecino nuevo pregunta qué sueles hacer el fin de semana. Escribe tu respuesta con al menos dos actividades.",
    speakingHardPrompt:
      "Un entrevistador pide que describas un problema difícil que resolviste. Incluye la situación, tu acción y el resultado.",
    writingKeywords: ["reunión", "porque", "mañana"],
    writingHardKeywords: ["incidente", "usuarios", "después"],
    speakingKeywords: ["fin", "semana"],
    speakingHardKeywords: ["problema", "luego", "resultado"],
  }),
  compactCopy("it", {
    closeWeekday: "18:00",
    libraryPassage:
      "La biblioteca di quartiere è aperta dalle 9:00 alle 18:00 nei giorni feriali. Il sabato apre alle 10:00 e chiude alle 14:00. La domenica è chiusa.",
    optionEarly: "14:00",
    optionClose: "18:00",
    optionOpen: "9:00",
    optionSaturday: "10:00",
    readingPrompt: "A che ora chiude la biblioteca nei giorni feriali?",
    workplacePassage:
      "Maya ha inviato la proposta rivista martedì, ma il cliente ha chiesto un altro dettaglio dei costi prima della revisione di venerdì. Ha finito il dettaglio giovedì sera e ha caricato entrambi i file quella notte.",
    workplacePrompt: "Perché Maya ha preparato un dettaglio dei costi?",
    workplaceCorrect: "Il cliente lo ha chiesto prima della revisione di venerdì.",
    workplaceWrong1: "La biblioteca aveva bisogno di un budget.",
    workplaceWrong2: "Ha perso la scadenza di martedì.",
    workplaceWrong3: "L'ufficio era chiuso giovedì.",
    listenTranscript:
      "Il treno per il centro parte dal binario 4 tra dodici minuti. Tenete pronto il biglietto.",
    listenPrompt: "Da quale binario parte il treno?",
    platform2: "Binario 2",
    platform4: "Binario 4",
    platform12: "Binario 12",
    ticketOffice: "La biglietteria",
    listenHardTranscript:
      "So che la demo è domani, ma il server di staging fallisce ancora il test di pagamento. Se non lo sistemiamo oggi pomeriggio, dobbiamo avvisare il cliente e spostare la demo a lunedì.",
    listenHardPrompt: "Cosa propone chi parla se il problema non viene risolto oggi?",
    moveMonday: "Spostare la demo a lunedì.",
    cancelProject: "Annullare il progetto.",
    ignoreTest: "Ignorare il test di pagamento.",
    restartLaptop: "Riavviare un portatile.",
    writingPrompt:
      "Hai perso una riunione di team. Scrivi un breve messaggio con il motivo, la decisione persa e quando puoi recuperare.",
    writingHardPrompt:
      "Scrivi a un collega di un incidente in produzione: cosa è fallito, chi è stato colpito e cosa farai dopo.",
    speakingPrompt:
      "Un nuovo vicino chiede cosa fai di solito nel weekend. Scrivi la risposta con almeno due attività.",
    speakingHardPrompt:
      "Un intervistatore chiede di descrivere un problema difficile che hai risolto. Includi situazione, azione e risultato.",
    writingKeywords: ["riunione", "perché", "domani"],
    writingHardKeywords: ["incidente", "utenti", "dopo"],
    speakingKeywords: ["weekend", "di solito"],
    speakingHardKeywords: ["problema", "poi", "risultato"],
  }),
  compactCopy("pt", {
    closeWeekday: "18h",
    libraryPassage:
      "A biblioteca do bairro funciona das 9h às 18h nos dias úteis. No sábado abre às 10h e fecha às 14h. No domingo está fechada.",
    optionEarly: "14h",
    optionClose: "18h",
    optionOpen: "9h",
    optionSaturday: "10h",
    readingPrompt: "A que horas a biblioteca fecha nos dias úteis?",
    workplacePassage:
      "Maya enviou a proposta revista na terça, mas o cliente pediu mais um detalhamento de custos antes da revisão de sexta. Ela terminou o detalhamento na quinta à noite e enviou os dois arquivos nessa noite.",
    workplacePrompt: "Por que Maya preparou um detalhamento de custos?",
    workplaceCorrect: "O cliente pediu isso antes da revisão de sexta.",
    workplaceWrong1: "A biblioteca precisava de um orçamento.",
    workplaceWrong2: "Ela perdeu o prazo de terça.",
    workplaceWrong3: "O escritório estava fechado na quinta.",
    listenTranscript:
      "O trem para o centro sai da plataforma 4 em doze minutos. Deixe o bilhete pronto.",
    listenPrompt: "De qual plataforma o trem sai?",
    platform2: "Plataforma 2",
    platform4: "Plataforma 4",
    platform12: "Plataforma 12",
    ticketOffice: "A bilheteria",
    listenHardTranscript:
      "Sei que a demo é amanhã, mas o servidor de homologação ainda falha no teste de pagamento. Se não corrigirmos isso hoje à tarde, devemos avisar o cliente e passar a demo para segunda.",
    listenHardPrompt: "O que a pessoa sugere se o problema não for corrigido hoje?",
    moveMonday: "Passar a demo para segunda.",
    cancelProject: "Cancelar o projeto.",
    ignoreTest: "Ignorar o teste de pagamento.",
    restartLaptop: "Reiniciar um notebook.",
    writingPrompt:
      "Você faltou a uma reunião da equipe. Escreva uma mensagem curta com o motivo, a decisão perdida e quando pode se atualizar.",
    writingHardPrompt:
      "Escreva a um colega sobre um incidente em produção: o que falhou, quem foi afetado e o que você fará em seguida.",
    speakingPrompt:
      "Um vizinho novo pergunta o que você costuma fazer no fim de semana. Escreva a resposta com pelo menos duas atividades.",
    speakingHardPrompt:
      "Um entrevistador pede que você descreva um problema difícil que resolveu. Inclua a situação, sua ação e o resultado.",
    writingKeywords: ["reunião", "porque", "amanhã"],
    writingHardKeywords: ["incidente", "usuários", "depois"],
    speakingKeywords: ["fim", "semana"],
    speakingHardKeywords: ["problema", "depois", "resultado"],
  }),
  compactCopy("tr", {
    closeWeekday: "18.00",
    libraryPassage:
      "Mahalle kütüphanesi hafta içi 09.00-18.00 arasında açıktır. Cumartesi 10.00'da açılır ve 14.00'te kapanır. Pazar günü kapalıdır.",
    optionEarly: "14.00",
    optionClose: "18.00",
    optionOpen: "09.00",
    optionSaturday: "10.00",
    readingPrompt: "Kütüphane hafta içi saat kaçta kapanır?",
    workplacePassage:
      "Maya gözden geçirilmiş teklifi salı günü gönderdi, ancak müşteri cuma incelemesinden önce bir maliyet dökümü daha istedi. Dökümü perşembe akşamı bitirdi ve iki dosyayı o gece yükledi.",
    workplacePrompt: "Maya neden bir maliyet dökümü hazırladı?",
    workplaceCorrect: "Müşteri bunu cuma incelemesinden önce istedi.",
    workplaceWrong1: "Kütüphanenin bütçeye ihtiyacı vardı.",
    workplaceWrong2: "Salı teslim tarihini kaçırdı.",
    workplaceWrong3: "Ofis perşembe günü kapalıydı.",
    listenTranscript:
      "Şehir merkezine giden tren on iki dakika içinde 4. perondan kalkacak. Lütfen biletinizi hazır tutun.",
    listenPrompt: "Tren hangi perondan kalkıyor?",
    platform2: "Peron 2",
    platform4: "Peron 4",
    platform12: "Peron 12",
    ticketOffice: "Bilet gişesi",
    listenHardTranscript:
      "Demonun yarın olduğunu biliyorum ama hazırlık sunucusu ödeme testinde hâlâ başarısız. Bugün öğleden sonra düzeltemezsek müşteriye haber vermeli ve demoyu pazartesiye almalıyız.",
    listenHardPrompt: "Sorun bugün çözülmezse konuşmacı ne öneriyor?",
    moveMonday: "Demoyu pazartesiye almak.",
    cancelProject: "Projeyi iptal etmek.",
    ignoreTest: "Ödeme testini yok saymak.",
    restartLaptop: "Dizüstünü yeniden başlatmak.",
    writingPrompt:
      "Bir ekip toplantısını kaçırdınız. Nedeni, kaçırdığınız kararı ve ne zaman yetişebileceğinizi yazın.",
    writingHardPrompt:
      "Bir iş arkadaşına üretim olayını yazın: ne bozuldu, kim etkilendi ve sonra ne yapacaksınız.",
    speakingPrompt:
      "Yeni bir komşu hafta sonu genelde ne yaptığınızı soruyor. En az iki etkinlik içeren yanıtınızı yazın.",
    speakingHardPrompt:
      "Bir görüşmeci çözdüğünüz zor bir sorunu anlatmanızı istiyor. Durumu, eyleminizi ve sonucu yazın.",
    writingKeywords: ["toplantı", "çünkü", "yarın"],
    writingHardKeywords: ["olay", "kullanıcı", "sonra"],
    speakingKeywords: ["hafta", "sonu"],
    speakingHardKeywords: ["sorun", "sonra", "sonuç"],
  }),
  compactCopy("ar", {
    closeWeekday: "السادسة مساء",
    libraryPassage:
      "مكتبة الحي مفتوحة من التاسعة صباحا حتى السادسة مساء في أيام الأسبوع. يوم السبت تفتح في العاشرة وتغلق في الثانية ظهرا. وهي مغلقة يوم الأحد.",
    optionEarly: "الثانية ظهرا",
    optionClose: "السادسة مساء",
    optionOpen: "التاسعة صباحا",
    optionSaturday: "العاشرة صباحا",
    readingPrompt: "متى تغلق المكتبة في أيام الأسبوع؟",
    workplacePassage:
      "أرسلت مايا العرض المعدل يوم الثلاثاء، لكن العميل طلب تفصيلا إضافيا للتكاليف قبل مراجعة الجمعة. أنهت التفصيل مساء الخميس ورفعت الملفين في تلك الليلة.",
    workplacePrompt: "لماذا أعدت مايا تفصيل التكاليف؟",
    workplaceCorrect: "طلبه العميل قبل مراجعة الجمعة.",
    workplaceWrong1: "احتاجت المكتبة إلى ميزانية.",
    workplaceWrong2: "فاتها موعد الثلاثاء.",
    workplaceWrong3: "كان المكتب مغلقا يوم الخميس.",
    listenTranscript: "القطار المتجه إلى وسط المدينة يغادر الرصيف 4 بعد اثنتي عشرة دقيقة. يرجى تجهيز التذكرة.",
    listenPrompt: "من أي رصيف يغادر القطار؟",
    platform2: "الرصيف 2",
    platform4: "الرصيف 4",
    platform12: "الرصيف 12",
    ticketOffice: "شباك التذاكر",
    listenHardTranscript:
      "أعلم أن العرض غدا، لكن خادم التجربة ما زال يفشل في اختبار الدفع. إذا لم نصلحه بعد الظهر فعلينا إبلاغ العميل وتأجيل العرض إلى الاثنين.",
    listenHardPrompt: "ماذا يقترح المتحدث إذا لم تُحل المشكلة اليوم؟",
    moveMonday: "تأجيل العرض إلى الاثنين.",
    cancelProject: "إلغاء المشروع.",
    ignoreTest: "تجاهل اختبار الدفع.",
    restartLaptop: "إعادة تشغيل حاسوب.",
    writingPrompt: "فاتتك اجتماع الفريق. اكتب رسالة قصيرة توضح السبب والقرار الذي فاتك ومتى يمكنك اللحاق.",
    writingHardPrompt: "اكتب لزميلك عن حادث في الإنتاج: ماذا تعطل، ومن تأثر، وماذا ستفعل بعد ذلك.",
    speakingPrompt: "جار جديد يسأل عما تفعله عادة في عطلة نهاية الأسبوع. اكتب إجابة تتضمن نشاطين على الأقل.",
    speakingHardPrompt: "يطلب منك المحاور وصف مشكلة صعبة حللتها. اذكر الموقف وفعلك والنتيجة.",
    writingKeywords: ["اجتماع", "لأن", "غدا"],
    writingHardKeywords: ["حادث", "مستخدم", "بعد"],
    speakingKeywords: ["عطلة", "عادة"],
    speakingHardKeywords: ["مشكلة", "ثم", "نتيجة"],
  }),
  compactCopy("zh", {
    closeWeekday: "下午6点",
    libraryPassage: "社区图书馆工作日从上午9点开放到下午6点。周六上午10点开放，下午2点关闭。周日闭馆。",
    optionEarly: "下午2点",
    optionClose: "下午6点",
    optionOpen: "上午9点",
    optionSaturday: "上午10点",
    readingPrompt: "图书馆工作日几点关门？",
    workplacePassage:
      "玛雅在周二发出了修改后的方案，但客户要求在周五评审前再提供一份成本明细。她在周四晚上完成明细，并在当晚上传了两个文件。",
    workplacePrompt: "玛雅为什么要准备成本明细？",
    workplaceCorrect: "客户在周五评审前提出了这个要求。",
    workplaceWrong1: "图书馆需要一份预算。",
    workplaceWrong2: "她错过了周二的截止日期。",
    workplaceWrong3: "办公室周四关门。",
    listenTranscript: "开往市中心的列车将在十二分钟后从4站台出发。请准备好车票。",
    listenPrompt: "列车从哪个站台出发？",
    platform2: "2站台",
    platform4: "4站台",
    platform12: "12站台",
    ticketOffice: "售票处",
    listenHardTranscript:
      "我知道演示是明天，但预发布服务器的支付测试仍然失败。如果今天下午修不好，我们应该告知客户，并把演示改到周一。",
    listenHardPrompt: "如果今天解决不了问题，说话人建议怎么做？",
    moveMonday: "把演示改到周一。",
    cancelProject: "取消这个项目。",
    ignoreTest: "忽略支付测试。",
    restartLaptop: "重启一台笔记本电脑。",
    writingPrompt: "你错过了团队会议。写一条短消息，说明原因、错过的决定，以及你何时可以补上。",
    writingHardPrompt: "给同事写一份生产事故说明：哪里出了问题、谁受到影响、下一步做什么。",
    speakingPrompt: "新邻居问你周末通常做什么。写下你会说的话，并至少包含两项活动。",
    speakingHardPrompt: "面试官请你描述一个你解决过的难题。写出情境、你的行动和结果。",
    writingKeywords: ["会议", "因为", "明天"],
    writingHardKeywords: ["事故", "用户", "下一步"],
    speakingKeywords: ["周末", "通常"],
    speakingHardKeywords: ["问题", "然后", "结果"],
  }),
  compactCopy("ja", {
    closeWeekday: "午後6時",
    libraryPassage:
      "地域の図書館は平日午前9時から午後6時まで開いています。土曜日は午前10時に開き、午後2時に閉まります。日曜日は休みです。",
    optionEarly: "午後2時",
    optionClose: "午後6時",
    optionOpen: "午前9時",
    optionSaturday: "午前10時",
    readingPrompt: "平日、図書館は何時に閉まりますか。",
    workplacePassage:
      "マヤは火曜日に修正した提案を送りましたが、顧客は金曜日の確認の前にもう一度費用内訳を求めました。彼女は木曜日の夜に内訳を終え、その夜に両方のファイルをアップロードしました。",
    workplacePrompt: "マヤはなぜ費用内訳を用意しましたか。",
    workplaceCorrect: "顧客が金曜日の確認前に求めたからです。",
    workplaceWrong1: "図書館が予算を必要としたからです。",
    workplaceWrong2: "火曜日の期限に遅れたからです。",
    workplaceWrong3: "木曜日に事務所が閉まっていたからです。",
    listenTranscript: "都心行きの電車は12分後に4番線から出発します。切符を用意してください。",
    listenPrompt: "電車は何番線から出発しますか。",
    platform2: "2番線",
    platform4: "4番線",
    platform12: "12番線",
    ticketOffice: "切符売り場",
    listenHardTranscript:
      "デモは明日ですが、ステージングサーバーはまだ支払いテストに失敗しています。今日の午後までに直せなければ、顧客に伝えてデモを月曜日に移すべきです。",
    listenHardPrompt: "今日中に問題が直らない場合、話し手は何を提案していますか。",
    moveMonday: "デモを月曜日に移す。",
    cancelProject: "プロジェクトを中止する。",
    ignoreTest: "支払いテストを無視する。",
    restartLaptop: "ノートパソコンを再起動する。",
    writingPrompt: "チーム会議を欠席しました。理由、逃した決定、追いつける時間を短いメッセージで書いてください。",
    writingHardPrompt: "同僚に本番障害について書いてください。何が失敗し、誰が影響を受け、次に何をするか。",
    speakingPrompt: "新しい隣人が週末に普段何をするか尋ねています。少なくとも二つの活動を含めて、話す内容を書いてください。",
    speakingHardPrompt: "面接官が、解決した難しい問題について説明するよう求めています。状況、行動、結果を書いてください。",
    writingKeywords: ["会議", "ので", "明日"],
    writingHardKeywords: ["障害", "ユーザー", "次"],
    speakingKeywords: ["週末", "普段"],
    speakingHardKeywords: ["問題", "それから", "結果"],
  }),
  compactCopy("ko", {
    closeWeekday: "오후 6시",
    libraryPassage:
      "동네 도서관은 평일 오전 9시부터 오후 6시까지 엽니다. 토요일은 오전 10시에 열고 오후 2시에 닫습니다. 일요일은 휴관입니다.",
    optionEarly: "오후 2시",
    optionClose: "오후 6시",
    optionOpen: "오전 9시",
    optionSaturday: "오전 10시",
    readingPrompt: "도서관은 평일 몇 시에 닫나요?",
    workplacePassage:
      "마야는 화요일에 수정한 제안서를 보냈지만, 고객은 금요일 검토 전에 비용 내역을 한 번 더 요청했습니다. 그녀는 목요일 저녁에 내역을 끝내고 그날 밤 두 파일을 올렸습니다.",
    workplacePrompt: "마야는 왜 비용 내역을 준비했나요?",
    workplaceCorrect: "고객이 금요일 검토 전에 요청했기 때문입니다.",
    workplaceWrong1: "도서관에 예산이 필요했기 때문입니다.",
    workplaceWrong2: "화요일 마감을 놓쳤기 때문입니다.",
    workplaceWrong3: "목요일에 사무실이 닫혀 있었기 때문입니다.",
    listenTranscript: "시내로 가는 열차가 12분 뒤 4번 승강장에서 출발합니다. 표를 준비해 주세요.",
    listenPrompt: "열차는 어느 승강장에서 출발하나요?",
    platform2: "2번 승강장",
    platform4: "4번 승강장",
    platform12: "12번 승강장",
    ticketOffice: "매표소",
    listenHardTranscript:
      "데모가 내일인 것은 알지만 스테이징 서버가 아직 결제 테스트에 실패하고 있습니다. 오늘 오후에 고치지 못하면 고객에게 알리고 데모를 월요일로 옮겨야 합니다.",
    listenHardPrompt: "오늘 문제가 해결되지 않으면 화자는 무엇을 제안하나요?",
    moveMonday: "데모를 월요일로 옮긴다.",
    cancelProject: "프로젝트를 취소한다.",
    ignoreTest: "결제 테스트를 무시한다.",
    restartLaptop: "노트북을 다시 시작한다.",
    writingPrompt: "팀 회의에 빠졌습니다. 이유, 놓친 결정, 따라잡을 수 있는 시간을 짧은 메시지로 쓰세요.",
    writingHardPrompt: "동료에게 운영 장애를 설명하세요. 무엇이 실패했는지, 누가 영향을 받았는지, 다음에 무엇을 할지.",
    speakingPrompt: "새 이웃이 주말에 보통 무엇을 하는지 묻습니다. 활동 두 가지 이상을 넣어 할 말을 쓰세요.",
    speakingHardPrompt: "면접관이 해결했던 어려운 문제를 설명해 달라고 합니다. 상황, 행동, 결과를 쓰세요.",
    writingKeywords: ["회의", "왜냐하면", "내일"],
    writingHardKeywords: ["장애", "사용자", "다음"],
    speakingKeywords: ["주말", "보통"],
    speakingHardKeywords: ["문제", "그리고", "결과"],
  }),
  compactCopy("ru", {
    closeWeekday: "18:00",
    libraryPassage:
      "Районная библиотека открыта по будням с 9:00 до 18:00. В субботу она открывается в 10:00 и закрывается в 14:00. В воскресенье она закрыта.",
    optionEarly: "14:00",
    optionClose: "18:00",
    optionOpen: "9:00",
    optionSaturday: "10:00",
    readingPrompt: "Во сколько библиотека закрывается по будням?",
    workplacePassage:
      "Майя отправила исправленное предложение во вторник, но клиент попросил ещё одну расшифровку затрат до проверки в пятницу. Она закончила расшифровку в четверг вечером и загрузила оба файла той же ночью.",
    workplacePrompt: "Почему Майя подготовила расшифровку затрат?",
    workplaceCorrect: "Клиент попросил её до проверки в пятницу.",
    workplaceWrong1: "Библиотеке нужен был бюджет.",
    workplaceWrong2: "Она пропустила срок во вторник.",
    workplaceWrong3: "Офис был закрыт в четверг.",
    listenTranscript:
      "Поезд в центр отправится с платформы 4 через двенадцать минут. Пожалуйста, держите билет наготове.",
    listenPrompt: "С какой платформы отправляется поезд?",
    platform2: "Платформа 2",
    platform4: "Платформа 4",
    platform12: "Платформа 12",
    ticketOffice: "Касса",
    listenHardTranscript:
      "Я знаю, что демо завтра, но тестовый сервер всё ещё не проходит платёжный тест. Если мы не исправим это сегодня днём, нужно сообщить клиенту и перенести демо на понедельник.",
    listenHardPrompt: "Что предлагает говорящий, если проблему не решат сегодня?",
    moveMonday: "Перенести демо на понедельник.",
    cancelProject: "Отменить проект.",
    ignoreTest: "Игнорировать платёжный тест.",
    restartLaptop: "Перезагрузить ноутбук.",
    writingPrompt:
      "Вы пропустили командную встречу. Напишите короткое сообщение: причина, какое решение вы пропустили и когда можете наверстать.",
    writingHardPrompt:
      "Напишите коллеге о сбое в продакшене: что сломалось, кто пострадал и что вы сделаете дальше.",
    speakingPrompt:
      "Новый сосед спрашивает, что вы обычно делаете на выходных. Напишите ответ минимум с двумя занятиями.",
    speakingHardPrompt:
      "Интервьюер просит описать сложную проблему, которую вы решили. Укажите ситуацию, действие и результат.",
    writingKeywords: ["встреча", "потому", "завтра"],
    writingHardKeywords: ["сбой", "пользователи", "затем"],
    speakingKeywords: ["выходные", "обычно"],
    speakingHardKeywords: ["проблема", "затем", "результат"],
  }),
  compactCopy("hi", {
    closeWeekday: "शाम 6 बजे",
    libraryPassage:
      "मोहल्ले का पुस्तकालय सप्ताह के दिनों में सुबह 9 बजे से शाम 6 बजे तक खुला रहता है। शनिवार को यह सुबह 10 बजे खुलता है और दोपहर 2 बजे बंद होता है। रविवार को बंद रहता है।",
    optionEarly: "दोपहर 2 बजे",
    optionClose: "शाम 6 बजे",
    optionOpen: "सुबह 9 बजे",
    optionSaturday: "सुबह 10 बजे",
    readingPrompt: "सप्ताह के दिनों में पुस्तकालय कितने बजे बंद होता है?",
    workplacePassage:
      "माया ने मंगलवार को संशोधित प्रस्ताव भेजा, लेकिन ग्राहक ने शुक्रवार की समीक्षा से पहले एक और लागत विवरण माँगा। उसने गुरुवार शाम विवरण पूरा किया और उसी रात दोनों फ़ाइलें अपलोड कीं।",
    workplacePrompt: "माया ने लागत विवरण क्यों तैयार किया?",
    workplaceCorrect: "ग्राहक ने शुक्रवार की समीक्षा से पहले यह माँगा था।",
    workplaceWrong1: "पुस्तकालय को बजट चाहिए था।",
    workplaceWrong2: "उसने मंगलवार की समय सीमा खो दी।",
    workplaceWrong3: "गुरुवार को कार्यालय बंद था।",
    listenTranscript: "शहर के केंद्र जाने वाली ट्रेन बारह मिनट में प्लेटफ़ॉर्म 4 से छूटेगी। कृपया टिकट तैयार रखें।",
    listenPrompt: "ट्रेन किस प्लेटफ़ॉर्म से छूटती है?",
    platform2: "प्लेटफ़ॉर्म 2",
    platform4: "प्लेटफ़ॉर्म 4",
    platform12: "प्लेटफ़ॉर्म 12",
    ticketOffice: "टिकट खिड़की",
    listenHardTranscript:
      "मुझे पता है कि डेमो कल है, लेकिन स्टेजिंग सर्वर अभी भी भुगतान परीक्षण में विफल हो रहा है। अगर हम इसे आज दोपहर तक ठीक नहीं कर पाए, तो ग्राहक को बताना चाहिए और डेमो सोमवार तक टालना चाहिए।",
    listenHardPrompt: "अगर समस्या आज ठीक न हो, तो वक्ता क्या सुझाव देता है?",
    moveMonday: "डेमो को सोमवार तक टालना।",
    cancelProject: "परियोजना रद्द करना।",
    ignoreTest: "भुगतान परीक्षण अनदेखा करना।",
    restartLaptop: "लैपटॉप फिर से चालू करना।",
    writingPrompt:
      "आप टीम मीटिंग से चूक गए। एक छोटा संदेश लिखें: कारण, छूटा हुआ निर्णय, और आप कब पूरा कर सकते हैं।",
    writingHardPrompt:
      "सहकर्मी को उत्पादन घटना के बारे में लिखें: क्या विफल हुआ, कौन प्रभावित हुआ, और आगे क्या करेंगे।",
    speakingPrompt:
      "नया पड़ोसी पूछता है कि आप सप्ताहांत पर आमतौर पर क्या करते हैं। कम से कम दो गतिविधियाँ लिखकर उत्तर दें।",
    speakingHardPrompt:
      "साक्षात्कारकर्ता आपसे एक कठिन समस्या बताने को कहता है जिसे आपने सुलझाया। स्थिति, कार्रवाई और परिणाम लिखें।",
    writingKeywords: ["मीटिंग", "क्योंकि", "कल"],
    writingHardKeywords: ["घटना", "उपयोगकर्ता", "आगे"],
    speakingKeywords: ["सप्ताहांत", "आमतौर"],
    speakingHardKeywords: ["समस्या", "फिर", "परिणाम"],
  }),
);

export const DIAGNOSTIC_ITEM_CATALOG: readonly DiagnosticItemSeed[] = LOCALIZED.flatMap(itemsFromCopy);
