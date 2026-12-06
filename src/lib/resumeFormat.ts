import type { ImprovedResume } from '../types/career.ts';

function cleanStr(val: unknown): string {
  return typeof val === 'string' ? val.trim() : '';
}

function cleanStrArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => item.length > 0);
}

export function createEmptyImprovedResume(): ImprovedResume {
  return {
    fullName: '',
    desiredPosition: '',
    contacts: {
      city: '',
      phone: '',
      email: '',
      links: [],
      relocationOrRemote: '',
    },
    summary: '',
    skills: [],
    experience: [],
    education: [],
    languages: [],
    additional: [],
  };
}

export function normalizeImprovedResume(raw: unknown): ImprovedResume {
  if (!raw || typeof raw !== 'object') {
    return createEmptyImprovedResume();
  }

  const obj = raw as Record<string, unknown>;
  const rawContacts =
    obj.contacts && typeof obj.contacts === 'object'
      ? (obj.contacts as Record<string, unknown>)
      : {};

  const skills = Array.isArray(obj.skills)
    ? obj.skills
        .map((group) => {
          const g = group && typeof group === 'object' ? (group as Record<string, unknown>) : {};
          return {
            group: cleanStr(g.group),
            items: cleanStrArray(g.items),
          };
        })
        .filter((g) => g.items.length > 0)
    : [];

  const experience = Array.isArray(obj.experience)
    ? obj.experience
        .map((exp) => {
          const e = exp && typeof exp === 'object' ? (exp as Record<string, unknown>) : {};
          return {
            position: cleanStr(e.position),
            company: cleanStr(e.company),
            location: cleanStr(e.location),
            period: cleanStr(e.period),
            bullets: cleanStrArray(e.bullets),
          };
        })
        .filter((e) => Boolean(e.position || e.company || e.bullets.length > 0))
    : [];

  const education = Array.isArray(obj.education)
    ? obj.education
        .map((edu) => {
          const ed = edu && typeof edu === 'object' ? (edu as Record<string, unknown>) : {};
          return {
            institution: cleanStr(ed.institution),
            degree: cleanStr(ed.degree),
            years: cleanStr(ed.years),
            details: cleanStr(ed.details),
          };
        })
        .filter((ed) => Boolean(ed.institution || ed.degree || ed.details))
    : [];

  const languages = Array.isArray(obj.languages)
    ? obj.languages
        .map((lang) => {
          const l = lang && typeof lang === 'object' ? (lang as Record<string, unknown>) : {};
          return {
            language: cleanStr(l.language),
            level: cleanStr(l.level),
          };
        })
        .filter((l) => Boolean(l.language))
    : [];

  return {
    fullName: cleanStr(obj.fullName),
    desiredPosition: cleanStr(obj.desiredPosition),
    contacts: {
      city: cleanStr(rawContacts.city),
      phone: cleanStr(rawContacts.phone),
      email: cleanStr(rawContacts.email),
      links: cleanStrArray(rawContacts.links),
      relocationOrRemote: cleanStr(rawContacts.relocationOrRemote),
    },
    summary: cleanStr(obj.summary),
    skills,
    experience,
    education,
    languages,
    additional: cleanStrArray(obj.additional),
  };
}

export function getContactDisplayParts(resume: ImprovedResume): string[] {
  const parts: string[] = [];
  if (resume.contacts.city.trim()) parts.push(resume.contacts.city.trim());
  if (resume.contacts.relocationOrRemote.trim()) {
    parts.push(resume.contacts.relocationOrRemote.trim());
  }
  if (resume.contacts.phone.trim()) parts.push(resume.contacts.phone.trim());
  if (resume.contacts.email.trim()) parts.push(resume.contacts.email.trim());
  for (const link of resume.contacts.links) {
    if (link.trim()) parts.push(link.trim());
  }
  return parts;
}

export function formatImprovedResumeAsText(resume: ImprovedResume): string {
  const sections: string[] = [];

  // Шапка резюме
  const headerLines: string[] = [];
  if (resume.fullName.trim()) {
    headerLines.push(resume.fullName.trim());
  }
  if (resume.desiredPosition.trim()) {
    headerLines.push(resume.desiredPosition.trim());
  }
  const contactParts = getContactDisplayParts(resume);
  if (contactParts.length > 0) {
    headerLines.push(contactParts.join(' · '));
  }
  if (headerLines.length > 0) {
    sections.push(headerLines.join('\n'));
  }

  // О себе
  if (resume.summary.trim()) {
    sections.push(`О СЕБЕ\n${resume.summary.trim()}`);
  }

  // Навыки
  const nonEmptySkills = resume.skills
    .map((g) => ({
      group: g.group.trim(),
      items: g.items.map((item) => item.trim()).filter(Boolean),
    }))
    .filter((g) => g.items.length > 0);

  if (nonEmptySkills.length > 0) {
    const skillLines = nonEmptySkills.map((g) =>
      g.group ? `- ${g.group}: ${g.items.join(', ')}` : `- ${g.items.join(', ')}`
    );
    sections.push(`НАВЫКИ\n${skillLines.join('\n')}`);
  }

  // Опыт работы
  const nonEmptyExp = resume.experience.filter((e) =>
    Boolean(e.position.trim() || e.company.trim() || e.bullets.some((b) => b.trim()))
  );
  if (nonEmptyExp.length > 0) {
    const expBlocks = nonEmptyExp.map((exp) => {
      const titleParts = [exp.position.trim(), exp.company.trim()].filter(Boolean);
      const titleLine = titleParts.join(' — ');
      const metaParts = [exp.location.trim(), exp.period.trim()].filter(Boolean);
      const header =
        metaParts.length > 0
          ? titleLine
            ? `${titleLine} (${metaParts.join(', ')})`
            : metaParts.join(', ')
          : titleLine;

      const lines: string[] = [];
      if (header) lines.push(header);
      for (const bullet of exp.bullets) {
        if (bullet.trim()) {
          lines.push(`- ${bullet.trim()}`);
        }
      }
      return lines.join('\n');
    });
    sections.push(`ОПЫТ РАБОТЫ\n${expBlocks.join('\n\n')}`);
  }

  // Образование
  const nonEmptyEdu = resume.education.filter((ed) =>
    Boolean(ed.institution.trim() || ed.degree.trim() || ed.details.trim())
  );
  if (nonEmptyEdu.length > 0) {
    const eduLines = nonEmptyEdu.map((ed) => {
      const mainParts = [ed.institution.trim(), ed.degree.trim()].filter(Boolean);
      let line = mainParts.join(' — ');
      if (ed.years.trim()) {
        line = line ? `${line} (${ed.years.trim()})` : ed.years.trim();
      }
      const entryLines = [`- ${line}`];
      if (ed.details.trim()) {
        entryLines.push(`  ${ed.details.trim()}`);
      }
      return entryLines.join('\n');
    });
    sections.push(`ОБРАЗОВАНИЕ\n${eduLines.join('\n')}`);
  }

  // Языки
  const nonEmptyLangs = resume.languages.filter((l) => Boolean(l.language.trim()));
  if (nonEmptyLangs.length > 0) {
    const langLines = nonEmptyLangs.map((l) =>
      l.level.trim() ? `- ${l.language.trim()} — ${l.level.trim()}` : `- ${l.language.trim()}`
    );
    sections.push(`ЯЗЫКИ\n${langLines.join('\n')}`);
  }

  // Дополнительно
  const nonEmptyAdditional = resume.additional.map((a) => a.trim()).filter(Boolean);
  if (nonEmptyAdditional.length > 0) {
    const addLines = nonEmptyAdditional.map((item) => `- ${item}`);
    sections.push(`ДОПОЛНИТЕЛЬНО\n${addLines.join('\n')}`);
  }

  return sections.join('\n\n');
}
