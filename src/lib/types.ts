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
  isTomorrow?: boolean;
  /** Set only for a class held on Google Meet instead of in the app. */
  meetUrl?: string;
};

export type Enrollment = {
  enrollmentId: string;
  batchId: string;
  courseId: string;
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

export type Streak = {
  current: number;
  best: number;
  activeToday: boolean;
  minutesToday: number;
  minutesNeeded: number;
  week: { ymd: string; weekdayShort: string; active: boolean; isToday: boolean }[];
};

export type FunVideo = {
  id: string;
  kind: "bite" | "wonder";
  title: string;
  subject: string;
  videoUrl: string;
  thumbnailUrl: string;
  durationSec: number;
  publishedAt: string;
};

export type Challenge = {
  id: string;
  title: string;
  subject: string;
  day: string;
  isToday: boolean;
  questionCount: number;
  durationMins: number;
  done: boolean;
  bestAccuracyPct: number | null;
  bestAttemptId: string | null;
};

export type FunZone = {
  streak: Streak;
  bites: FunVideo[];
  wonderOfTheDay: FunVideo | null;
  moreWonders: FunVideo[];
  todayChallenge: Challenge | null;
  challenges: Challenge[];
};

type SubjectRow<T> = T & { subject: string };
export type ReportCard = {
  batch: { batchId: string; label: string };
  batches: { batchId: string; label: string }[];
  weekOffset: number;
  canGoBack: boolean;
  weekLabel: string;
  quizzes: {
    asked: number;
    answered: number;
    correct: number;
    accuracyPct: number;
    classAccuracyPct: number;
    bySubject: SubjectRow<{ asked: number; answered: number; correct: number; accuracyPct: number }>[];
  };
  learningTime: {
    totalMinutes: number;
    avgMinutesPerDay: number;
    goalMinutes: number;
    goalDays: number;
    goalPct: number;
    byDay: { ymd: string; weekdayShort: string; dateLabel: string; minutes: number }[];
  };
  attendance: {
    held: number;
    attended: number;
    presentPct: number;
    classPresentPct: number;
    bySubject: SubjectRow<{ held: number; attended: number; presentPct: number }>[];
  };
  engagement: { chatMessages: number; handsRaised: number; cameOnStage: number };
  testsTaken: number;
};

export type Recording = {
  id: string;
  title: string;
  subject: string;
  teacherName: string;
  startsAt: string;
  dayLabel: string;
  durationLabel: string;
  recordingUrl: string;
  attachments: { title: string; url: string }[];
};
export type Recordings = { subjects: string[]; classes: Recording[]; hasMore: boolean };
