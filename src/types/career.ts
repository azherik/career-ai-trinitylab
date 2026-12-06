export interface AiTokenUsage {
  promptTokens?: number;
  candidatesTokens?: number;
  totalTokens?: number;
}

export interface AiRequestMeta {
  label: string;
  durationSeconds: number;
  usage: AiTokenUsage | null;
}

export type FeedbackBlockId =
  | 'skillsAnalysis'
  | 'resumeImprovement'
  | 'coverLetter'
  | 'developmentPlan'
  | 'interviewEvaluation';

export interface SkillComparisonItem {
  skill: string;
  explanation: string;
}

export interface ResumeSectionRecommendation {
  section: string;
  issue: string;
  fix: string;
}

export interface ParsedResumeData {
  education: string[];
  skills: string[];
  experience: string[];
}

export interface ImprovedResumeContacts {
  city: string;
  phone: string;
  email: string;
  links: string[];
  relocationOrRemote: string;
}

export interface ImprovedResumeSkillGroup {
  group: string;
  items: string[];
}

export interface ImprovedResumeExperienceItem {
  position: string;
  company: string;
  location: string;
  period: string;
  bullets: string[];
}

export interface ImprovedResumeEducationItem {
  institution: string;
  degree: string;
  years: string;
  details: string;
}

export interface ImprovedResumeLanguageItem {
  language: string;
  level: string;
}

export interface ImprovedResume {
  fullName: string;
  desiredPosition: string;
  contacts: ImprovedResumeContacts;
  summary: string;
  skills: ImprovedResumeSkillGroup[];
  experience: ImprovedResumeExperienceItem[];
  education: ImprovedResumeEducationItem[];
  languages: ImprovedResumeLanguageItem[];
  additional: string[];
}

export interface ResumeAnalysis {
  matchScore: number;
  summary: string;
  extractedData: ParsedResumeData;
  matchingSkills: SkillComparisonItem[];
  missingSkills: SkillComparisonItem[];
  recommendations: ResumeSectionRecommendation[];
  improvedResume: ImprovedResume;
  hasUnresolvedContactPlaceholders?: boolean;
  _meta?: AiRequestMeta;
}

export interface InterviewQuestion {
  id: number;
  question: string;
  focus: string;
}

export interface StarCriterion {
  present: boolean;
  comment: string;
}

export interface StarBreakdown {
  situation: StarCriterion;
  task: StarCriterion;
  action: StarCriterion;
  result: StarCriterion;
}

export interface AnswerEvaluation {
  score: number;
  star: StarBreakdown;
  improvements: string[];
  strongExample: string;
  _meta?: AiRequestMeta;
}

export interface InterviewAnswerRecord {
  question: InterviewQuestion;
  answer: string;
  evaluation: AnswerEvaluation;
}

export interface InterviewSummary {
  averageScore: number;
  overallVerdict: string;
  mainRecommendations: string[];
  _meta?: AiRequestMeta;
}

export interface DevelopmentSkillPlan {
  priority: number;
  skill: string;
  whyImportant: string;
  whatToLearn: string;
  practiceFormat: string;
  resourceTypes: string[];
  resumeProof: string;
}

export interface DevelopmentWeekTask {
  id: string;
  title: string;
  resourceType: string;
  relatedSkill: string;
}

export interface DevelopmentWeek {
  week: number;
  title: string;
  goal: string;
  tasks: DevelopmentWeekTask[];
}

export interface ResumeUpdatePreview {
  summary: string;
  updatedBullets: string[];
  addedKeywords: string[];
}

export interface DevelopmentPlan {
  skills: DevelopmentSkillPlan[];
  weeks: DevelopmentWeek[];
  resumeUpdatePreview: ResumeUpdatePreview;
  _meta?: AiRequestMeta;
}

export type CoverLetterStyle = 'business' | 'student' | 'hh_short';

export interface CoverLetterResult {
  style: CoverLetterStyle;
  subject: string;
  keyPoints: string[];
  body: string;
  _meta?: AiRequestMeta;
}
