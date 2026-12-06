import type { ImprovedResume, ResumeAnalysis } from '../types/career.ts';

export interface CapturedPii {
  emails: string[];
  phones: string[];
  links: string[];
}

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const URL_REGEX = /(?:https?:\/\/|www\.)[^\s,;)>\]"']+/gi;
const SOCIAL_DOMAIN_REGEX =
  /(?:t\.me|telegram\.me|telegram\.dog|vk\.com|linkedin\.com|instagram\.com|facebook\.com|fb\.com|ok\.ru|twitter\.com|x\.com|tiktok\.com|threads\.net|wa\.me|youtube\.com|youtu\.be|github\.com|gitlab\.com|behance\.net|dribbble\.com|hh\.ru|hh\.kz)\/[^\s,;)>\]"']+/gi;
const HANDLE_REGEX = /(^|[\s:(,])(@[a-zA-Z0-9_]{3,})(?=$|[\s.,;!?)\]])/g;
const PHONE_REGEX =
  /(?:\+\d{1,3}[\s().-]*|(?<!\d)8[\s().-]*)(?:\(?\d{3,4}\)?[\s().-]*){1,2}\d{2,4}[\s().-]*\d{2}[\s().-]*\d{2,4}|\(\d{3,4}\)[\s().-]*\d{3}[\s().-]*\d{2}[\s().-]*\d{2}/g;

const EMAIL_PLACEHOLDER_REGEX = /\[\s*(?:EMAIL|E-MAIL|ЭЛ\.?\s*ПОЧТА)\s*\]/gi;
const PHONE_PLACEHOLDER_REGEX = /\[\s*(?:ТЕЛЕФОН|PHONE|ТЕЛ\.?)\s*\]/gi;
const LINK_PLACEHOLDER_REGEX = /\[\s*(?:ССЫЛКА|LINK|URL)\s*\]/gi;

function pushUnique(list: string[], value: string) {
  const trimmed = value.trim();
  if (trimmed && !list.includes(trimmed)) {
    list.push(trimmed);
  }
}

export function redactResumePiiWithMap(text: string): {
  sanitizedText: string;
  pii: CapturedPii;
} {
  const pii: CapturedPii = {
    emails: [],
    phones: [],
    links: [],
  };

  // 1. Замена email-адресов
  let sanitized = text.replace(EMAIL_REGEX, (match) => {
    pushUnique(pii.emails, match);
    return '[EMAIL]';
  });

  // 2. Замена URL-ссылок и ссылок на соцсети / профили
  sanitized = sanitized.replace(URL_REGEX, (match) => {
    pushUnique(pii.links, match);
    return '[ССЫЛКА]';
  });

  sanitized = sanitized.replace(SOCIAL_DOMAIN_REGEX, (match) => {
    pushUnique(pii.links, match);
    return '[ССЫЛКА]';
  });

  // Хэндлы мессенджеров/соцсетей вида @username
  sanitized = sanitized.replace(HANDLE_REGEX, (_full, prefix: string, handle: string) => {
    pushUnique(pii.links, handle);
    return `${prefix}[ССЫЛКА]`;
  });

  // 3. Замена телефонных номеров (10–15 цифр, без ложных срабатываний на годы и суммы)
  sanitized = sanitized.replace(PHONE_REGEX, (match) => {
    const digitsCount = match.replace(/\D/g, '').length;
    if (digitsCount >= 10 && digitsCount <= 15) {
      pushUnique(pii.phones, match);
      return '[ТЕЛЕФОН]';
    }
    return match;
  });

  return { sanitizedText: sanitized, pii };
}

function stripUnresolvedPlaceholders(text: string): {
  cleaned: string;
  hadUnresolved: boolean;
} {
  let hadUnresolved = false;

  const cleaned = text
    .replace(EMAIL_PLACEHOLDER_REGEX, () => {
      hadUnresolved = true;
      return '';
    })
    .replace(PHONE_PLACEHOLDER_REGEX, () => {
      hadUnresolved = true;
      return '';
    })
    .replace(LINK_PLACEHOLDER_REGEX, () => {
      hadUnresolved = true;
      return '';
    })
    // Убираем осиротевшие разделители и лишние пробелы после удаления метки
    .replace(/\s*[·|,;]\s*(?=[·|,;]|$)/g, '')
    .replace(/^(?:Email|E-mail|Телефон|Тел\.?|Ссылка|Ссылки|GitHub|Telegram)\s*:\s*$/gim, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

  return { cleaned, hadUnresolved };
}

export function restorePiiInString(
  text: string,
  pii: CapturedPii,
  cursors?: { email: number; phone: number; link: number }
): { value: string; hadUnresolved: boolean } {
  if (!text) {
    return { value: '', hadUnresolved: false };
  }

  let restored = text.replace(EMAIL_PLACEHOLDER_REGEX, (match) => {
    if (pii.emails.length === 0) return match;
    const idx = cursors ? Math.min(cursors.email, pii.emails.length - 1) : 0;
    if (cursors) cursors.email += 1;
    return pii.emails[idx] ?? match;
  });

  restored = restored.replace(PHONE_PLACEHOLDER_REGEX, (match) => {
    if (pii.phones.length === 0) return match;
    const idx = cursors ? Math.min(cursors.phone, pii.phones.length - 1) : 0;
    if (cursors) cursors.phone += 1;
    return pii.phones[idx] ?? match;
  });

  restored = restored.replace(LINK_PLACEHOLDER_REGEX, (match) => {
    if (pii.links.length === 0) return match;
    if (cursors) {
      if (cursors.link < pii.links.length) {
        const val = pii.links[cursors.link];
        cursors.link += 1;
        return val;
      }
      return match;
    }
    return pii.links[0] ?? match;
  });

  const { cleaned, hadUnresolved } = stripUnresolvedPlaceholders(restored);
  return { value: cleaned, hadUnresolved };
}

export function restoreAndCleanImprovedResume(
  resume: ImprovedResume,
  pii: CapturedPii
): { improvedResume: ImprovedResume; hasUnresolvedContactPlaceholders: boolean } {
  let hasUnresolved = false;

  const contactCursors = { email: 0, phone: 0, link: 0 };

  const restoreContactField = (raw: string): string => {
    const res = restorePiiInString(raw, pii, contactCursors);
    if (res.hadUnresolved) hasUnresolved = true;
    return res.value;
  };

  const restoreTextField = (raw: string): string => {
    const res = restorePiiInString(raw, pii);
    if (res.hadUnresolved) hasUnresolved = true;
    return res.value;
  };

  const cleanedLinks = resume.contacts.links
    .map((link) => restoreContactField(link))
    .filter((link) => link.length > 0);

  const cleanedEmail = restoreContactField(resume.contacts.email);
  const cleanedPhone = restoreContactField(resume.contacts.phone);
  const cleanedCity = restoreTextField(resume.contacts.city);
  const cleanedRelocation = restoreTextField(resume.contacts.relocationOrRemote);

  const improvedResume: ImprovedResume = {
    fullName: restoreTextField(resume.fullName),
    desiredPosition: restoreTextField(resume.desiredPosition),
    contacts: {
      city: cleanedCity,
      phone: cleanedPhone,
      email: cleanedEmail,
      links: cleanedLinks,
      relocationOrRemote: cleanedRelocation,
    },
    summary: restoreTextField(resume.summary),
    skills: resume.skills
      .map((group) => ({
        group: restoreTextField(group.group),
        items: group.items.map((item) => restoreTextField(item)).filter(Boolean),
      }))
      .filter((group) => group.items.length > 0),
    experience: resume.experience
      .map((exp) => ({
        position: restoreTextField(exp.position),
        company: restoreTextField(exp.company),
        location: restoreTextField(exp.location),
        period: restoreTextField(exp.period),
        bullets: exp.bullets.map((b) => restoreTextField(b)).filter(Boolean),
      }))
      .filter((exp) => Boolean(exp.position || exp.company || exp.bullets.length > 0)),
    education: resume.education
      .map((edu) => ({
        institution: restoreTextField(edu.institution),
        degree: restoreTextField(edu.degree),
        years: restoreTextField(edu.years),
        details: restoreTextField(edu.details),
      }))
      .filter((edu) => Boolean(edu.institution || edu.degree || edu.details)),
    languages: resume.languages
      .map((lang) => ({
        language: restoreTextField(lang.language),
        level: restoreTextField(lang.level),
      }))
      .filter((lang) => Boolean(lang.language)),
    additional: resume.additional.map((item) => restoreTextField(item)).filter(Boolean),
  };

  return {
    improvedResume,
    hasUnresolvedContactPlaceholders: hasUnresolved,
  };
}

export function restoreAndCleanAnalysis(
  analysis: ResumeAnalysis,
  pii: CapturedPii
): ResumeAnalysis {
  const restorePlain = (text: string): string => restorePiiInString(text, pii).value;

  const { improvedResume, hasUnresolvedContactPlaceholders } = restoreAndCleanImprovedResume(
    analysis.improvedResume,
    pii
  );

  return {
    ...analysis,
    summary: restorePlain(analysis.summary),
    extractedData: {
      education: analysis.extractedData.education.map(restorePlain).filter(Boolean),
      skills: analysis.extractedData.skills.map(restorePlain).filter(Boolean),
      experience: analysis.extractedData.experience.map(restorePlain).filter(Boolean),
    },
    matchingSkills: analysis.matchingSkills.map((item) => ({
      skill: restorePlain(item.skill),
      explanation: restorePlain(item.explanation),
    })),
    missingSkills: analysis.missingSkills.map((item) => ({
      skill: restorePlain(item.skill),
      explanation: restorePlain(item.explanation),
    })),
    recommendations: analysis.recommendations.map((rec) => ({
      section: restorePlain(rec.section),
      issue: restorePlain(rec.issue),
      fix: restorePlain(rec.fix),
    })),
    improvedResume,
    hasUnresolvedContactPlaceholders: Boolean(
      analysis.hasUnresolvedContactPlaceholders || hasUnresolvedContactPlaceholders
    ),
  };
}
