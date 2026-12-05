// Academic structure of the Kankoor (کانکور) entrance exam.
// Subject lists follow the eight exam fields; each field adds the shared
// language and Islamic studies papers. Names carry an English, Dari and
// Pashto form so the interface can follow the language toggle.

export const SUBJECTS = [
  { id: "math", name: "Mathematics", dari: "ریاضی", ps: "ریاضي" },
  { id: "physics", name: "Physics", dari: "فزیک", ps: "فزیک" },
  { id: "chemistry", name: "Chemistry", dari: "کیمیا", ps: "کیمیا" },
  { id: "biology", name: "Biology", dari: "بیولوژی", ps: "بیولوژي" },
  { id: "english", name: "English", dari: "انگلیسی", ps: "انګلیسي" },
  { id: "dari", name: "Dari", dari: "دری", ps: "دري" },
  { id: "pashto", name: "Pashto", dari: "پشتو", ps: "پښتو" },
  { id: "islamic", name: "Islamic Studies", dari: "معارف اسلامی", ps: "اسلامي معارف" },
  { id: "history", name: "History", dari: "تاریخ", ps: "تاریخ" },
  { id: "geography", name: "Geography", dari: "جغرافیه", ps: "جغرافیه" },
  { id: "economics", name: "Economics", dari: "اقتصاد", ps: "اقتصاد" },
  { id: "civic", name: "Civic & National Studies", dari: "تربیت مدنی", ps: "مدني روزنه" },
  { id: "computer", name: "Computer Science", dari: "کمپیوتر", ps: "کمپیوټر" },
  { id: "agriculture", name: "Agriculture", dari: "زراعت", ps: "کرنه" },
  { id: "psychology", name: "Psychology", dari: "روان‌شناسی", ps: "روانپوهنه" },
  { id: "arabic", name: "Arabic", dari: "عربی", ps: "عربي" },
  { id: "geology", name: "Geology", dari: "زمین‌شناسی", ps: "ځمکپوهنه" },
  { id: "health", name: "Health & Nutrition", dari: "صحت و تغذیه", ps: "روغتیا او تغذیه" },
  { id: "statistics", name: "Statistics", dari: "احصایه", ps: "احصایه" },
  { id: "foreign", name: "Second Foreign Language", dari: "زبان خارجی دوم", ps: "دوهمه بهرنۍ ژبه" },
];

export const SUBJECT_MAP = Object.fromEntries(SUBJECTS.map((s) => [s.id, s]));

export const FIELDS = [
  {
    id: "medical",
    name: "Medical Sciences",
    dari: "علوم طبی",
    ps: "طبي علوم",
    icon: "🩺",
    summary: "Medicine, dentistry, pharmacy, nursing and midwifery.",
    competition: "very high",
    subjects: ["biology", "chemistry", "physics", "math", "english", "dari", "pashto", "islamic"],
  },
  {
    id: "engineering",
    name: "Engineering",
    dari: "انجنیری",
    ps: "انجینري",
    icon: "📐",
    summary: "Civil, electrical, mechanical and computer engineering.",
    competition: "very high",
    subjects: ["math", "physics", "chemistry", "computer", "english", "dari", "pashto", "islamic"],
  },
  {
    id: "economics",
    name: "Economics & Management",
    dari: "اقتصاد و مدیریت",
    ps: "اقتصاد او مدیریت",
    icon: "📊",
    summary: "Economics, business administration, banking and accounting.",
    competition: "high",
    subjects: [
      "economics",
      "math",
      "statistics",
      "geography",
      "history",
      "english",
      "dari",
      "pashto",
      "islamic",
    ],
  },
  {
    id: "law",
    name: "Law & Political Science",
    dari: "حقوق و علوم سیاسی",
    ps: "حقوق او سیاسي علوم",
    icon: "⚖️",
    summary: "Law, sharia law, political science and public administration.",
    competition: "high",
    subjects: ["history", "civic", "islamic", "economics", "geography", "english", "dari", "pashto"],
  },
  {
    id: "agriculture",
    name: "Agriculture",
    dari: "زراعت",
    ps: "کرنه",
    icon: "🌾",
    summary: "Agronomy, veterinary science, forestry and food science.",
    competition: "moderate",
    subjects: [
      "agriculture",
      "biology",
      "chemistry",
      "geology",
      "math",
      "english",
      "dari",
      "pashto",
      "islamic",
    ],
  },
  {
    id: "education",
    name: "Education",
    dari: "تعلیم و تربیه",
    ps: "تعلیم او تربیه",
    icon: "📚",
    summary: "Teaching, pedagogy, counselling and educational leadership.",
    competition: "moderate",
    subjects: [
      "psychology",
      "history",
      "geography",
      "math",
      "english",
      "dari",
      "pashto",
      "islamic",
      "civic",
    ],
  },
  {
    id: "journalism",
    name: "Journalism & Literature",
    dari: "ژورنالیزم و ادبیات",
    ps: "ژورنالیزم او ادبیات",
    icon: "📰",
    summary: "Journalism, literature, translation and media studies.",
    competition: "moderate",
    subjects: ["dari", "pashto", "history", "geography", "civic", "english", "islamic", "arabic"],
  },
  {
    id: "islamic",
    name: "Islamic Studies",
    dari: "شرعیات",
    ps: "شرعیات",
    icon: "🕌",
    summary: "Sharia, theology, Quranic studies and Islamic jurisprudence.",
    competition: "moderate",
    subjects: ["islamic", "arabic", "dari", "pashto", "history", "geography", "english", "civic"],
  },
];

export const FIELD_MAP = Object.fromEntries(FIELDS.map((f) => [f.id, f]));

export function subjectName(id) {
  return SUBJECT_MAP[id]?.name || id;
}

/** Localised subject name: English fallback, Dari for "fa", Pashto for "ps". */
export function subjectLabel(id, lang) {
  const s = SUBJECT_MAP[id];
  if (!s) return id;
  if (lang === "ps") return s.ps;
  if (lang === "fa") return s.dari;
  return s.name;
}

/** Localised field name. */
export function fieldLabel(field, lang) {
  if (!field) return "";
  if (lang === "ps") return field.ps;
  if (lang === "fa") return field.dari;
  return field.name;
}
