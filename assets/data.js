// Academic structure of the Kankoor (کانکور) entrance exam.
// Subject lists follow the eight exam fields; each field adds the shared
// language and Islamic studies papers.

export const SUBJECTS = [
  { id: "math", name: "Mathematics", dari: "ریاضی" },
  { id: "physics", name: "Physics", dari: "فزیک" },
  { id: "chemistry", name: "Chemistry", dari: "کیمیا" },
  { id: "biology", name: "Biology", dari: "بیولوژی" },
  { id: "english", name: "English", dari: "انگلیسی" },
  { id: "dari", name: "Dari", dari: "دری" },
  { id: "pashto", name: "Pashto", dari: "پشتو" },
  { id: "islamic", name: "Islamic Studies", dari: "معارف اسلامی" },
  { id: "history", name: "History", dari: "تاریخ" },
  { id: "geography", name: "Geography", dari: "جغرافیه" },
  { id: "economics", name: "Economics", dari: "اقتصاد" },
  { id: "civic", name: "Civic & National Studies", dari: "تربیت مدنی" },
  { id: "computer", name: "Computer Science", dari: "کمپیوتر" },
  { id: "agriculture", name: "Agriculture", dari: "زراعت" },
  { id: "psychology", name: "Psychology", dari: "روان‌شناسی" },
  { id: "arabic", name: "Arabic", dari: "عربی" },
  { id: "geology", name: "Geology", dari: "زمین‌شناسی" },
  { id: "health", name: "Health & Nutrition", dari: "صحت و تغذیه" },
  { id: "statistics", name: "Statistics", dari: "احصایه" },
  { id: "foreign", name: "Second Foreign Language", dari: "زبان خارجی دوم" },
];

export const SUBJECT_MAP = Object.fromEntries(SUBJECTS.map((s) => [s.id, s]));

export const FIELDS = [
  {
    id: "medical",
    name: "Medical Sciences",
    dari: "علوم طبی",
    icon: "🩺",
    summary: "Medicine, dentistry, pharmacy, nursing and midwifery.",
    competition: "very high",
    subjects: ["biology", "chemistry", "physics", "math", "english", "dari", "pashto", "islamic"],
  },
  {
    id: "engineering",
    name: "Engineering",
    dari: "انجنیری",
    icon: "📐",
    summary: "Civil, electrical, mechanical and computer engineering.",
    competition: "very high",
    subjects: ["math", "physics", "chemistry", "computer", "english", "dari", "pashto", "islamic"],
  },
  {
    id: "economics",
    name: "Economics & Management",
    dari: "اقتصاد و مدیریت",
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
    icon: "⚖️",
    summary: "Law, sharia law, political science and public administration.",
    competition: "high",
    subjects: ["history", "civic", "islamic", "economics", "geography", "english", "dari", "pashto"],
  },
  {
    id: "agriculture",
    name: "Agriculture",
    dari: "زراعت",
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
    icon: "📰",
    summary: "Journalism, literature, translation and media studies.",
    competition: "moderate",
    subjects: ["dari", "pashto", "history", "geography", "civic", "english", "islamic", "arabic"],
  },
  {
    id: "islamic",
    name: "Islamic Studies",
    dari: "شرعیات",
    icon: "🕌",
    summary: "Sharia, theology, Quranic studies and Islamic jurisprudence.",
    competition: "moderate",
    subjects: ["islamic", "arabic", "dari", "pashto", "history", "geography", "english", "civic"],
  },
];

export const FIELD_MAP = Object.fromEntries(FIELDS.map((f) => [f.id, f]));

export const EXAM_FACTS = [
  { label: "Candidates a year", value: "100,000+" },
  { label: "Exam fields", value: "8" },
  { label: "Subjects", value: "20+" },
  { label: "Format", value: "Multiple choice" },
];

export function subjectName(id) {
  return SUBJECT_MAP[id]?.name || id;
}
