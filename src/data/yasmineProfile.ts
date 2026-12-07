export type SupportedLanguage = "en" | "fr" | "ar" | "ko";

export interface LanguageOption {
  code: SupportedLanguage;
  label: string;
  nativeLabel: string;
  proficiency: string;
  greetingPrompt: string;
  sampleQuestion: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    code: "en",
    label: "English",
    nativeLabel: "English",
    proficiency: "Fluent · Native",
    greetingPrompt: "Please introduce yourself as Jazz and give a brief overview of Yasmine Kadi's background in English.",
    sampleQuestion: "Tell me about Yasmine's real estate results in Dubai.",
  },
  {
    code: "fr",
    label: "French",
    nativeLabel: "Français",
    proficiency: "Fluent · Native",
    greetingPrompt: "Présente-toi en tant que Jazz et résume brièvement le parcours de Yasmine Kadi en français.",
    sampleQuestion: "Quel est son rythme d'alternance et sa disponibilité ?",
  },
  {
    code: "ar",
    label: "Arabic",
    nativeLabel: "العربية",
    proficiency: "Fluent · Native",
    greetingPrompt: "قدّمي نفسك كمساعدة لياسمين اسمكِ جاز وعرّفي بخلفيتها المهنية بإيجاز باللغة العربية.",
    sampleQuestion: "حدثيني عن خبرة ياسمين في التطوير التجاري والعقارات.",
  },
  {
    code: "ko",
    label: "Korean",
    nativeLabel: "한국어",
    proficiency: "Basic · Conversational",
    greetingPrompt: "안녕하세요 재즈입니다라고 한국어로 간단히 인사하고 야스민 카디를 짧게 소개해 주세요.",
    sampleQuestion: "안녕하세요, 야스민에 대해 간단히 소개해 주세요.",
  },
];

export const YASMINE_PROFILE = {
  name: "Yasmine Kadi",
  targetRole: "Alternante Chargée de Développement Commercial",
  apprenticeshipRhythm: "2-year apprenticeship · 3 weeks in company / 1 week at school",
  location: "Paris · La Défense",
  mobility: "Permis B · Europe & Middle East",
  email: "kadiyasminedxb@gmail.com",
  phone: "+971 58 599 1536",
  linkedinUrl: "https://linkedin.com/in/yasmine-kadi-721501220",
  linkedinDisplay: "linkedin.com/in/yasmine-kadi-721501220",
  cvUrl: "/assets/aistudio/CV_Yasmine_Dev.pdf__1__03cd054d.pdf",
  summary:
    "Master 1 student in Business Engineering (Ingénierie d'Affaires) at ESCE, trilingual in French, English, and Arabic with conversational Korean. Insightful, proactive, and field-oriented, bridging commercial strategy and luxury real estate execution between Paris and Dubai.",
  highlights: [
    {
      figure: "2M €",
      label: "Off-plan sales contribution",
      context: "2 units closed in coordination at RNS Real Estate",
    },
    {
      figure: "30%",
      label: "Lead conversion rate",
      context: "25+ off-plan leads qualified into active prospects",
    },
    {
      figure: "40+",
      label: "Managed property portfolio",
      context: "Including 15 exclusive mandates at Engel & Völkers",
    },
    {
      figure: "4",
      label: "Spoken languages",
      context: "French, English, Arabic fluent · Korean basic",
    },
  ],
  experiences: [
    {
      role: "Chargée de Prospection et Coordination Commerciale",
      company: "RNS Real Estate",
      location: "Dubai",
      period: "May 2025 – Present",
      points: [
        "Qualified and managed 25+ off-plan leads with a 30% conversion rate into active prospects.",
        "Contributed to the sale of 2 units (~2M €) in close coordination with internal teams and partner agents.",
        "Oversaw administrative CRM follow-up across 20+ properties, coordinating client relances and updates.",
        "Partnered with commercial and marketing teams to sharpen project presentations and cross-selling.",
      ],
    },
    {
      role: "Consultante en Leasing Immobilier",
      company: "Engel & Völkers",
      location: "Dubai",
      period: "Nov 2024 – May 2025",
      points: [
        "Prospected and qualified off-plan leads, closing 3 sales in a single weekend (€6,700 commission).",
        "Managed a portfolio of 40+ properties, including 15 exclusive mandates.",
        "Advised 50+ international clients through end-to-end commercial negotiations and cross-selling.",
        "Executed CRM follow-up, mandate administration, and marketing coordination.",
      ],
    },
    {
      role: "Stagiaire en Social Media & Content Creation",
      company: "Chain Reaction",
      location: "Dubai",
      period: "May 2024 – Jul 2024",
      points: [
        "Co-created visual and video campaigns for flagship clients including Ferrari MENA and Dubai Festival City.",
        "Directed editorial calendars aligned with brand KPIs and covered live shoots and events.",
        "Analyzed weekly campaign metrics and contributed creative concepts during client brainstorms.",
      ],
    },
  ],
  education: [
    {
      school: "ESCE — International Business School",
      degree: "Master 1 en Ingénierie d'Affaires",
      location: "La Défense, Paris",
      period: "Sept 2025 – Aug 2027",
      focus: "Commercial strategy, KPIs, negotiation, market analysis, and growth strategy.",
    },
    {
      school: "EUCLEA Business School",
      degree: "BBA International Business (3rd Year)",
      location: "Sharjah, UAE",
      period: "Oct 2023 – Nov 2024",
      focus: "International business operations and cross-cultural commerce.",
    },
    {
      school: "EMLV — Business School",
      degree: "BBA Digital & International Business (1st & 2nd Year)",
      location: "La Défense, Paris",
      period: "Sept 2021 – Jun 2023",
      focus: "Digital strategy, international trade foundations, and commercial analytics.",
    },
  ],
  technicalSkills: [
    { group: "CRM & Operations", items: "HubSpot · Salesforce · Notion" },
    { group: "Analytics & Suite", items: "Microsoft Office · Google Workspace" },
    { group: "Creative & Media", items: "Adobe Photoshop & Illustrator · Canva · CapCut · Meta Suite" },
  ],
  softSkills: [
    "Persuasive negotiation",
    "Performance-driven mindset",
    "Autonomous & proactive",
    "Creative problem-solving",
    "Team spirit & adaptability",
  ],
  interests: [
    "Competitive kick-boxing & gymnastics",
    "Languages & cultures",
    "Volunteering at Dubai Charity Association",
    "Drawing & painting",
  ],
};
