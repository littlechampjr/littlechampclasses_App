export type User = {
  id: string;
  phoneNational10: string;
  childName: string;
  learningGoal: string;
  childGrade: number | null;
  profileComplete: boolean;
};

export type ClassSession = {
  id: string;
  title: string;
  subject: string;
  startsAt: string;
  startsAtLabel: string;
  durationMinutes: number;
  durationLabel: string;
  teacherName: string;
  dayLabel?: string;
  /** Set only for a class held on Google Meet instead of in the app. */
  meetUrl?: string;
};

export type Enrollment = {
  enrollmentId: string;
  batchId: string;
  courseTitle: string;
  batchCode: string;
  dateRangeLabel: string;
};

export type Dashboard = {
  hasPurchases: boolean;
  enrollments: Enrollment[];
  selectedBatchId: string | null;
  todaySessions: ClassSession[];
  upcomingSessions?: ClassSession[];
};

export type WeekSchedule = {
  weekRangeLabel: string;
  days: {
    ymd: string;
    dateLabel: string;
    weekdayShort: string;
    relativeLabel?: "Yesterday" | "Today" | "Tomorrow";
    sessions: ClassSession[];
  }[];
};

export type Phase = "upcoming" | "lobby" | "live" | "ended";

export type ClassStatus = {
  phase: Phase;
  recordingUrl: string;
  attachments: { title: string; url: string }[];
  attended: boolean;
  rating: number | null;
};

export type Progress = {
  classesHeld: number;
  classesAttended: number;
  minutesLearned: number;
  pollsAnswered: number;
  pollsCorrect: number;
  testsTaken: number;
  averageTestAccuracyPct: number | null;
};

export type Course = {
  id: string;
  title: string;
  slug: string;
  description: string;
  detailDescription: string;
  track: string;
  priceRupees: number;
  compareAtPriceRupees: number | null;
  thumbnailUrl: string;
  marketingTitle: string;
  marketingBullets: string[];
  bookDemoEnabled: boolean;
  batches: { id: string; code: string; startsAt: string; endsAt: string; dateRangeLabel: string }[];
  /** Present for full-year programs, which are bought rather than booked as a demo. */
  purchaseFlow: {
    scheduleBullets: string[];
    detailSections: { emoji: string; title: string; bullets: string[] }[];
  } | null;
};

export type CoursePricing = { strikePricePaise: number | null; basePayablePaise: number };
export type Coupon = { code: string; label: string; couponDiscountPaise: number; finalAmountPaise: number };

export type Program = {
  teachers: { id: string; name: string; imageUrl: string; subjectLabel: string; bioLine: string }[];
  faqs: { id: string; question: string; answer: string }[];
  studyRoom: {
    subjects: {
      key: string;
      label: string;
      chapters: { id: string; title: string; videoCount: number; noteCount: number }[];
    }[];
  };
  homework: { id: string; title: string; description: string; dueAt: string; attachmentUrl: string }[];
};

type ChapterPdf = { id: string; title: string; publishedAtLabel: string; pdfUrl: string };
export type Chapter = {
  chapterMeta: { chapterTitle: string; subjectLabel: string };
  lectures: { id: string; title: string; durationSec: number; videoUrl: string; teacherName: string }[];
  classNotes: ChapterPdf[];
  chapterPdfs: ChapterPdf[];
  dhaSolutions: ChapterPdf[];
};

export type TestSummary = {
  id: string;
  title: string;
  questionCount: number;
  totalMarks: number;
  durationMins: number;
  attemptsCount: number;
  recommended: boolean;
};

export type TestDetail = TestSummary & { generalInstructions: string; testInstructions: string };

export type Question = {
  id: string;
  text: string;
  options: { id: string; text: string }[];
  marks: number;
  negativeMarks: number;
};

export type Attempt = {
  attempt: { id: string; testId: string; endsAt: string };
  questions: Question[];
};

export type TestResult = {
  test: { id: string; title: string };
  summary: {
    totalScore: number;
    maxScore: number;
    correct: number;
    incorrect: number;
    skipped: number;
    accuracyPct: number;
    timeTakenSec: number;
  };
};

export type TestReview = {
  questions: (Question & {
    correctOptionId: string;
    selectedOptionId: string | null;
    status: "correct" | "incorrect" | "skipped";
    explanation: string;
  })[];
};

export type Doubt = {
  id: string;
  subject: string;
  text: string;
  answer: string;
  answeredBy: string;
  answeredAt: string | null;
  askedAt: string;
};

export type Notice = { id: string; title: string; body: string; at: string };

export type Meeting = {
  id: string;
  batchId: string;
  teacherName: string;
  startsAt: string;
  durationMinutes: number;
  mine: boolean;
  /** Empty until this family books the slot. */
  meetUrl: string;
};

type Rank = { rank: number; userId: string; name: string; correct: number; attempted: number };
export type Leaderboard = { totalPolls: number; top: Rank[]; me: Rank | null };
