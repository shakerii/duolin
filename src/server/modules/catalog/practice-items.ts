import type { PracticeableCardType } from "@/server/modules/content/card-types";

export const PRACTICE_CARD_TAG = "practice";

export type PracticeItemSeed = {
  key: string;
  languageCode: string;
  cardType: PracticeableCardType;
  difficulty: number;
  skillSlugs: readonly string[];
  topicSlug: string;
  objectiveSlug?: string;
  scenario: string;
  context: string;
  instructions: string;
  explanation: string;
  content: Record<string, unknown>;
  expectedAnswer: Record<string, unknown>;
  rubric: { dimensions: string[]; notes: string };
};

type LocalizedPractice = {
  languageCode: string;
  mcPrompt: string;
  mcPassage: string;
  mcOptions: readonly { id: string; text: string }[];
  mcCorrect: string;
  mcExplanation: string;
  fitbPrompt: string;
  fitbText: string;
  fitbAnswers: readonly string[];
  fitbExplanation: string;
  shortPrompt: string;
  shortCriteria: readonly string[];
  shortSample: string;
  shortExplanation: string;
};

const LOCALIZED: readonly LocalizedPractice[] = [
  {
    languageCode: "en",
    mcPrompt: "Why did the deploy slip?",
    mcPassage:
      "The deploy slipped because the migration ran longer than planned. We will retry after the database is stable.",
    mcOptions: [
      { id: "a", text: "The migration ran longer than planned." },
      { id: "b", text: "The office was closed for a holiday." },
      { id: "c", text: "The invoice was paid twice." },
      { id: "d", text: "The package arrived early." },
    ],
    mcCorrect: "a",
    mcExplanation: "The passage says the migration ran longer than planned.",
    fitbPrompt: "Complete the status sentence.",
    fitbText: "Yesterday the team {{blank1}} the incident report.",
    fitbAnswers: ["sent", "submitted", "filed"],
    fitbExplanation: "A past-simple verb fits the time marker yesterday.",
    shortPrompt: "Explain what failed and what you will do next.",
    shortCriteria: ["names the failure", "states a next step"],
    shortSample: "The payment check failed, so I will rerun it and update the client.",
    shortExplanation: "A complete answer names the problem and the next action.",
  },
  {
    languageCode: "fa",
    mcPrompt: "چرا استقرار به تأخیر افتاد؟",
    mcPassage:
      "استقرار به این دلیل عقب افتاد که مهاجرت پایگاه داده بیشتر از برنامه طول کشید. پس از پایدار شدن پایگاه داده دوباره تلاش می‌کنیم.",
    mcOptions: [
      { id: "a", text: "مهاجرت بیشتر از برنامه طول کشید." },
      { id: "b", text: "دفتر به خاطر تعطیلی بسته بود." },
      { id: "c", text: "صورتحساب دو بار پرداخت شد." },
      { id: "d", text: "بسته زودتر رسید." },
    ],
    mcCorrect: "a",
    mcExplanation: "متن می‌گوید مهاجرت بیشتر از برنامه طول کشید.",
    fitbPrompt: "جمله را کامل کنید.",
    fitbText: "دیروز تیم گزارش حادثه را {{blank1}}.",
    fitbAnswers: ["فرستاد", "ارسال کرد", "ثبت کرد"],
    fitbExplanation: "با قید دیروز باید فعل گذشته به کار رود.",
    shortPrompt: "توضیح دهید چه چیزی خراب شد و قدم بعدی شما چیست.",
    shortCriteria: ["مشکل را نام می‌برد", "قدم بعدی را می‌گوید"],
    shortSample: "بررسی پرداخت ناموفق بود، بنابراین آن را دوباره اجرا می‌کنم و به مشتری خبر می‌دهم.",
    shortExplanation: "پاسخ کامل هم مشکل و هم اقدام بعدی را می‌گوید.",
  },
  {
    languageCode: "de",
    mcPrompt: "Warum hat sich das Deployment verzögert?",
    mcPassage:
      "Das Deployment hat sich verzögert, weil die Migration länger als geplant dauerte. Wir versuchen es erneut, wenn die Datenbank stabil ist.",
    mcOptions: [
      { id: "a", text: "Die Migration dauerte länger als geplant." },
      { id: "b", text: "Das Büro war wegen eines Feiertags geschlossen." },
      { id: "c", text: "Die Rechnung wurde zweimal bezahlt." },
      { id: "d", text: "Das Paket kam zu früh an." },
    ],
    mcCorrect: "a",
    mcExplanation: "Der Text sagt, dass die Migration länger als geplant dauerte.",
    fitbPrompt: "Ergänze den Satz.",
    fitbText: "Gestern {{blank1}} das Team den Vorfallsbericht.",
    fitbAnswers: ["schickte", "sendete", "reichte"],
    fitbExplanation: "Mit gestern steht das Verb im Präteritum oder Perfektkontext der Aufgabe.",
    shortPrompt: "Erkläre, was fehlgeschlagen ist und was du als Nächstes tun wirst.",
    shortCriteria: ["nennt den Fehler", "nennt den nächsten Schritt"],
    shortSample: "Die Zahlungsprüfung ist fehlgeschlagen, deshalb starte ich sie neu und informiere den Kunden.",
    shortExplanation: "Eine vollständige Antwort nennt das Problem und die nächste Handlung.",
  },
  {
    languageCode: "fr",
    mcPrompt: "Pourquoi le déploiement a-t-il pris du retard ?",
    mcPassage:
      "Le déploiement a pris du retard parce que la migration a duré plus longtemps que prévu. Nous réessaierons quand la base sera stable.",
    mcOptions: [
      { id: "a", text: "La migration a duré plus longtemps que prévu." },
      { id: "b", text: "Le bureau était fermé pour un jour férié." },
      { id: "c", text: "La facture a été payée deux fois." },
      { id: "d", text: "Le colis est arrivé en avance." },
    ],
    mcCorrect: "a",
    mcExplanation: "Le texte dit que la migration a duré plus longtemps que prévu.",
    fitbPrompt: "Complétez la phrase.",
    fitbText: "Hier, l'équipe {{blank1}} le rapport d'incident.",
    fitbAnswers: ["a envoyé", "a soumis", "a déposé"],
    fitbExplanation: "Avec hier, le passé composé convient.",
    shortPrompt: "Expliquez ce qui a échoué et ce que vous ferez ensuite.",
    shortCriteria: ["nomme l'échec", "indique la prochaine action"],
    shortSample: "Le contrôle du paiement a échoué, donc je vais le relancer et prévenir le client.",
    shortExplanation: "Une réponse complète nomme le problème et l'action suivante.",
  },
  {
    languageCode: "es",
    mcPrompt: "¿Por qué se retrasó el despliegue?",
    mcPassage:
      "El despliegue se retrasó porque la migración tardó más de lo previsto. Lo intentaremos de nuevo cuando la base de datos esté estable.",
    mcOptions: [
      { id: "a", text: "La migración tardó más de lo previsto." },
      { id: "b", text: "La oficina estaba cerrada por un festivo." },
      { id: "c", text: "La factura se pagó dos veces." },
      { id: "d", text: "El paquete llegó antes de tiempo." },
    ],
    mcCorrect: "a",
    mcExplanation: "El texto dice que la migración tardó más de lo previsto.",
    fitbPrompt: "Completa la frase.",
    fitbText: "Ayer el equipo {{blank1}} el informe del incidente.",
    fitbAnswers: ["envió", "entregó", "presentó"],
    fitbExplanation: "Con ayer corresponde un verbo en pasado.",
    shortPrompt: "Explica qué falló y qué harás a continuación.",
    shortCriteria: ["nombra el fallo", "indica el siguiente paso"],
    shortSample: "La comprobación del pago falló, así que la repetiré y avisaré al cliente.",
    shortExplanation: "Una respuesta completa nombra el problema y la siguiente acción.",
  },
  {
    languageCode: "ar",
    mcPrompt: "لماذا تأخر النشر؟",
    mcPassage:
      "تأخر النشر لأن الترحيل استغرق وقتا أطول من المخطط. سنعيد المحاولة بعد استقرار قاعدة البيانات.",
    mcOptions: [
      { id: "a", text: "استغرق الترحيل وقتا أطول من المخطط." },
      { id: "b", text: "كان المكتب مغلقا بسبب عطلة." },
      { id: "c", text: "دُفعت الفاتورة مرتين." },
      { id: "d", text: "وصلت الطرد مبكرا." },
    ],
    mcCorrect: "a",
    mcExplanation: "يقول النص إن الترحيل استغرق وقتا أطول من المخطط.",
    fitbPrompt: "أكمل الجملة.",
    fitbText: "أمس {{blank1}} الفريق تقرير الحادث.",
    fitbAnswers: ["أرسل", "قدّم", "سجّل"],
    fitbExplanation: "مع أمس يناسب فعل الماضي.",
    shortPrompt: "اشرح ما الذي فشل وماذا ستفعل بعد ذلك.",
    shortCriteria: ["يسمي الفشل", "يذكر الخطوة التالية"],
    shortSample: "فشل التحقق من الدفع، لذلك سأعيد تشغيله وأبلغ العميل.",
    shortExplanation: "الإجابة الكاملة تذكر المشكلة والإجراء التالي.",
  },
  {
    languageCode: "zh",
    mcPrompt: "部署为什么推迟了？",
    mcPassage: "部署推迟是因为迁移比计划用时更长。数据库稳定后我们会再试一次。",
    mcOptions: [
      { id: "a", text: "迁移比计划用时更长。" },
      { id: "b", text: "办公室因假日关闭。" },
      { id: "c", text: "发票被支付了两次。" },
      { id: "d", text: "包裹提前到达。" },
    ],
    mcCorrect: "a",
    mcExplanation: "短文说明迁移比计划用时更长。",
    fitbPrompt: "补全句子。",
    fitbText: "昨天团队{{blank1}}了事故报告。",
    fitbAnswers: ["提交", "发送", "递交"],
    fitbExplanation: "“昨天”提示已经完成的动作。",
    shortPrompt: "说明出了什么问题，以及你下一步会做什么。",
    shortCriteria: ["指出故障", "说明下一步"],
    shortSample: "付款检查失败了，所以我会重新运行，并通知客户。",
    shortExplanation: "完整回答需要同时说明问题和后续行动。",
  },
  {
    languageCode: "ja",
    mcPrompt: "デプロイはなぜ遅れましたか。",
    mcPassage:
      "移行作業が予定より長くかかったため、デプロイが遅れました。データベースが安定したら再試行します。",
    mcOptions: [
      { id: "a", text: "移行作業が予定より長くかかった。" },
      { id: "b", text: "祝日で事務所が閉まっていた。" },
      { id: "c", text: "請求書が二重に支払われた。" },
      { id: "d", text: "荷物が早く届いた。" },
    ],
    mcCorrect: "a",
    mcExplanation: "本文は移行作業が予定より長くかかったと述べています。",
    fitbPrompt: "文を完成させてください。",
    fitbText: "昨日、チームはインシデント報告を{{blank1}}。",
    fitbAnswers: ["送りました", "提出しました", "出しました"],
    fitbExplanation: "「昨日」があるので過去の動作が適切です。",
    shortPrompt: "何が失敗したか、次に何をするかを説明してください。",
    shortCriteria: ["失敗を述べる", "次の行動を述べる"],
    shortSample: "支払い確認が失敗したので、再実行して顧客に連絡します。",
    shortExplanation: "問題と次の行動の両方があると十分な回答です。",
  },
  {
    languageCode: "ko",
    mcPrompt: "배포가 왜 지연되었나요?",
    mcPassage:
      "마이그레이션이 계획보다 오래 걸려서 배포가 지연되었습니다. 데이터베이스가 안정되면 다시 시도하겠습니다.",
    mcOptions: [
      { id: "a", text: "마이그레이션이 계획보다 오래 걸렸다." },
      { id: "b", text: "휴일이라 사무실이 닫혀 있었다." },
      { id: "c", text: "청구서가 두 번 결제되었다." },
      { id: "d", text: "소포가 일찍 도착했다." },
    ],
    mcCorrect: "a",
    mcExplanation: "지문은 마이그레이션이 계획보다 오래 걸렸다고 말합니다.",
    fitbPrompt: "문장을 완성하세요.",
    fitbText: "어제 팀은 사고 보고서를 {{blank1}}.",
    fitbAnswers: ["보냈습니다", "제출했습니다", "올렸습니다"],
    fitbExplanation: "어제라는 시간 표현에는 완료된 동작이 맞습니다.",
    shortPrompt: "무엇이 실패했는지와 다음에 무엇을 할지 설명하세요.",
    shortCriteria: ["실패를 말한다", "다음 단계를 말한다"],
    shortSample: "결제 확인이 실패해서 다시 실행하고 고객에게 알리겠습니다.",
    shortExplanation: "문제와 다음 행동을 모두 말해야 합니다.",
  },
  {
    languageCode: "it",
    mcPrompt: "Perché il deploy è slittato?",
    mcPassage:
      "Il deploy è slittato perché la migrazione ha richiesto più tempo del previsto. Riproveremo quando il database sarà stabile.",
    mcOptions: [
      { id: "a", text: "La migrazione ha richiesto più tempo del previsto." },
      { id: "b", text: "L'ufficio era chiuso per una festività." },
      { id: "c", text: "La fattura è stata pagata due volte." },
      { id: "d", text: "Il pacco è arrivato in anticipo." },
    ],
    mcCorrect: "a",
    mcExplanation: "Il testo dice che la migrazione ha richiesto più tempo del previsto.",
    fitbPrompt: "Completa la frase.",
    fitbText: "Ieri il team {{blank1}} il rapporto sull'incidente.",
    fitbAnswers: ["ha inviato", "ha presentato", "ha consegnato"],
    fitbExplanation: "Con ieri serve un verbo al passato.",
    shortPrompt: "Spiega che cosa non ha funzionato e che cosa farai dopo.",
    shortCriteria: ["indica il problema", "indica il passo successivo"],
    shortSample: "Il controllo del pagamento è fallito, quindi lo rieseguirò e avviserò il cliente.",
    shortExplanation: "Una risposta completa indica il problema e l'azione successiva.",
  },
  {
    languageCode: "pt",
    mcPrompt: "Por que o deploy atrasou?",
    mcPassage:
      "O deploy atrasou porque a migração demorou mais do que o previsto. Vamos tentar de novo quando o banco estiver estável.",
    mcOptions: [
      { id: "a", text: "A migração demorou mais do que o previsto." },
      { id: "b", text: "O escritório estava fechado por feriado." },
      { id: "c", text: "A fatura foi paga duas vezes." },
      { id: "d", text: "O pacote chegou cedo." },
    ],
    mcCorrect: "a",
    mcExplanation: "O texto diz que a migração demorou mais do que o previsto.",
    fitbPrompt: "Complete a frase.",
    fitbText: "Ontem a equipe {{blank1}} o relatório do incidente.",
    fitbAnswers: ["enviou", "entregou", "submeteu"],
    fitbExplanation: "Com ontem, o verbo no passado é adequado.",
    shortPrompt: "Explique o que falhou e o que você fará em seguida.",
    shortCriteria: ["nomeia a falha", "indica o próximo passo"],
    shortSample: "A verificação do pagamento falhou, então vou executá-la de novo e avisar o cliente.",
    shortExplanation: "Uma resposta completa nomeia o problema e a próxima ação.",
  },
  {
    languageCode: "tr",
    mcPrompt: "Dağıtım neden gecikti?",
    mcPassage:
      "Dağıtım, geçiş işlemi planlanandan uzun sürdüğü için gecikti. Veritabanı kararlı olunca yeniden deneyeceğiz.",
    mcOptions: [
      { id: "a", text: "Geçiş işlemi planlanandan uzun sürdü." },
      { id: "b", text: "Ofis tatil nedeniyle kapalıydı." },
      { id: "c", text: "Fatura iki kez ödendi." },
      { id: "d", text: "Paket erken geldi." },
    ],
    mcCorrect: "a",
    mcExplanation: "Metin, geçiş işleminin planlanandan uzun sürdüğünü söylüyor.",
    fitbPrompt: "Cümleyi tamamlayın.",
    fitbText: "Dün ekip olay raporunu {{blank1}}.",
    fitbAnswers: ["gönderdi", "iletti", "sundu"],
    fitbExplanation: "Dün ifadesi geçmiş zaman gerektirir.",
    shortPrompt: "Neyin başarısız olduğunu ve sonra ne yapacağınızı açıklayın.",
    shortCriteria: ["hatayı belirtir", "sonraki adımı belirtir"],
    shortSample: "Ödeme kontrolü başarısız oldu, bu yüzden yeniden çalıştırıp müşteriye haber vereceğim.",
    shortExplanation: "Tam bir yanıt hem sorunu hem sonraki eylemi söyler.",
  },
  {
    languageCode: "ru",
    mcPrompt: "Почему задержался деплой?",
    mcPassage:
      "Деплой задержался, потому что миграция заняла больше времени, чем планировали. Мы повторим попытку, когда база данных стабилизируется.",
    mcOptions: [
      { id: "a", text: "Миграция заняла больше времени, чем планировали." },
      { id: "b", text: "Офис был закрыт из-за праздника." },
      { id: "c", text: "Счёт оплатили дважды." },
      { id: "d", text: "Посылка пришла раньше." },
    ],
    mcCorrect: "a",
    mcExplanation: "В тексте сказано, что миграция заняла больше времени, чем планировали.",
    fitbPrompt: "Дополните предложение.",
    fitbText: "Вчера команда {{blank1}} отчёт об инциденте.",
    fitbAnswers: ["отправила", "подала", "передала"],
    fitbExplanation: "Слово «вчера» требует формы прошедшего времени.",
    shortPrompt: "Объясните, что не сработало и что вы сделаете дальше.",
    shortCriteria: ["называет сбой", "называет следующий шаг"],
    shortSample: "Проверка платежа не прошла, поэтому я запущу её снова и сообщу клиенту.",
    shortExplanation: "Полный ответ называет проблему и следующее действие.",
  },
  {
    languageCode: "hi",
    mcPrompt: "डिप्लॉय क्यों टल गया?",
    mcPassage:
      "डिप्लॉय इसलिए टला क्योंकि माइग्रेशन योजना से अधिक समय ले गया। डेटाबेस स्थिर होने पर हम फिर कोशिश करेंगे।",
    mcOptions: [
      { id: "a", text: "माइग्रेशन योजना से अधिक समय ले गया।" },
      { id: "b", text: "छुट्टी के कारण कार्यालय बंद था।" },
      { id: "c", text: "चालान का भुगतान दो बार हुआ।" },
      { id: "d", text: "पैकेट जल्दी पहुँच गया।" },
    ],
    mcCorrect: "a",
    mcExplanation: "पाठ कहता है कि माइग्रेशन योजना से अधिक समय ले गया।",
    fitbPrompt: "वाक्य पूरा करें।",
    fitbText: "कल टीम ने घटना रिपोर्ट {{blank1}}।",
    fitbAnswers: ["भेजी", "जमा की", "दर्ज की"],
    fitbExplanation: "कल के साथ पूर्ण भूतकाल उपयुक्त है।",
    shortPrompt: "बताएँ क्या विफल हुआ और आप आगे क्या करेंगे।",
    shortCriteria: ["विफलता बताता है", "अगला कदम बताता है"],
    shortSample: "भुगतान जाँच विफल रही, इसलिए मैं उसे फिर चलाऊँगा और ग्राहक को बताऊँगा।",
    shortExplanation: "पूरे उत्तर में समस्या और अगली कार्रवाई दोनों होने चाहिए।",
  },
];

function toItems(copy: LocalizedPractice): PracticeItemSeed[] {
  return [
    {
      key: `${copy.languageCode}-practice-mc`,
      languageCode: copy.languageCode,
      cardType: "MULTIPLE_CHOICE",
      difficulty: 3,
      skillSlugs: ["reading", "reading.detail"],
      topicSlug: "software-engineering",
      scenario: copy.mcPassage,
      context: "Short incident note.",
      instructions: copy.mcPrompt,
      explanation: copy.mcExplanation,
      content: {
        prompt: copy.mcPrompt,
        passage: copy.mcPassage,
        options: copy.mcOptions,
      },
      expectedAnswer: { correctOptionId: copy.mcCorrect },
      rubric: {
        dimensions: ["recognition", "accuracy"],
        notes: "Select the option supported by the passage.",
      },
    },
    {
      key: `${copy.languageCode}-practice-fitb`,
      languageCode: copy.languageCode,
      cardType: "FILL_IN_THE_BLANK",
      difficulty: 4,
      skillSlugs: ["grammar", "grammar.tenses"],
      topicSlug: "workplace",
      objectiveSlug: "past-simple",
      scenario: copy.fitbPrompt,
      context: "One missing verb form.",
      instructions: copy.fitbPrompt,
      explanation: copy.fitbExplanation,
      content: {
        prompt: copy.fitbPrompt,
        textWithBlanks: copy.fitbText,
        blanks: [{ id: "blank1" }],
      },
      expectedAnswer: {
        blanks: [{ id: "blank1", acceptedAnswers: [...copy.fitbAnswers] }],
      },
      rubric: {
        dimensions: ["accuracy", "form-control", "grammar"],
        notes: "Accept a past-time verb that fits the sentence.",
      },
    },
    {
      key: `${copy.languageCode}-practice-short`,
      languageCode: copy.languageCode,
      cardType: "SHORT_ANSWER",
      difficulty: 5,
      skillSlugs: ["writing", "writing.task-achievement"],
      topicSlug: "workplace",
      objectiveSlug: "incident-communication",
      scenario: copy.shortPrompt,
      context: "Two-sentence written reply.",
      instructions: copy.shortPrompt,
      explanation: copy.shortExplanation,
      content: {
        prompt: copy.shortPrompt,
        minWords: 8,
        maxWords: 40,
      },
      expectedAnswer: {
        criteria: [...copy.shortCriteria],
        sampleAnswer: copy.shortSample,
      },
      rubric: {
        dimensions: ["task-achievement", "clarity"],
        notes: "Score whether both required points appear.",
      },
    },
  ];
}

export const PRACTICE_ITEM_CATALOG: readonly PracticeItemSeed[] = LOCALIZED.flatMap(toItems);
