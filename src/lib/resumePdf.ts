import type { Content, DynamicContent, TDocumentDefinitions } from 'pdfmake/interfaces';
import type { ImprovedResume } from '../types/career';
import { getContactDisplayParts } from './resumeFormat';

export type ResumePdfStyleId = 'classic' | 'modern' | 'minimal';

export interface ResumePdfStyleOption {
  id: ResumePdfStyleId;
  label: string;
  accentColor: string;
  showSectionLines: boolean;
}

export const RESUME_PDF_STYLES: ResumePdfStyleOption[] = [
  {
    id: 'classic',
    label: 'Классический',
    accentColor: '#1F3A5F',
    showSectionLines: true,
  },
  {
    id: 'modern',
    label: 'Современный',
    accentColor: '#4F46E5',
    showSectionLines: true,
  },
  {
    id: 'minimal',
    label: 'Минимализм',
    accentColor: '#333333',
    showSectionLines: false,
  },
];

let pdfMakeInitialized = false;

async function getPdfMakeInstance() {
  const [pdfMakeModule, vfsModule] = await Promise.all([
    import('pdfmake/build/pdfmake'),
    import('pdfmake/build/vfs_fonts'),
  ]);

  const pdfMake = (pdfMakeModule.default ?? pdfMakeModule) as unknown as {
    addVirtualFileSystem?: (vfs: Record<string, string>) => void;
    vfs?: Record<string, string>;
    createPdf: (docDefinition: TDocumentDefinitions) => {
      getBlob: () => Promise<Blob>;
      getBuffer?: () => Promise<Uint8Array>;
    };
  };

  if (!pdfMakeInitialized) {
    const rawVfs = (vfsModule.default ?? vfsModule) as Record<string, unknown>;
    const vfsData =
      rawVfs &&
      typeof rawVfs === 'object' &&
      'pdfMake' in rawVfs &&
      rawVfs.pdfMake &&
      typeof rawVfs.pdfMake === 'object' &&
      'vfs' in (rawVfs.pdfMake as Record<string, unknown>)
        ? ((rawVfs.pdfMake as { vfs: Record<string, string> }).vfs)
        : (rawVfs as Record<string, string>);

    if (typeof pdfMake.addVirtualFileSystem === 'function') {
      pdfMake.addVirtualFileSystem(vfsData);
    } else {
      pdfMake.vfs = vfsData;
    }
    pdfMakeInitialized = true;
  }

  return pdfMake;
}

export function buildResumePdfFilename(fullName: string): string {
  const cleaned = fullName
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned ? `Резюме_${cleaned}.pdf` : 'Резюме.pdf';
}

function getStyleOption(styleId: ResumePdfStyleId): ResumePdfStyleOption {
  return RESUME_PDF_STYLES.find((s) => s.id === styleId) ?? RESUME_PDF_STYLES[0];
}

export function buildResumePdfDefinition(
  resume: ImprovedResume,
  styleId: ResumePdfStyleId,
  compact: boolean,
  onPageCount?: (pageCount: number) => void
): TDocumentDefinitions {
  const style = getStyleOption(styleId);
  const marginX = compact ? 32 : 40;
  const marginY = compact ? 26 : 36;
  const contentWidth = 595.28 - marginX * 2;
  const baseFontSize = compact ? 9.5 : 10;
  const lineHeight = compact ? 1.18 : 1.25;
  const sectionTopMargin = compact ? 9 : 12;
  const jobGap = compact ? 5 : 8;
  const mutedColor = '#64748B';
  const bodyColor = '#1E293B';
  const darkColor = '#0F172A';

  const content: Content[] = [];

  // Шапка резюме
  const headerItems: Content[] = [];
  if (resume.fullName.trim()) {
    headerItems.push({
      text: resume.fullName.trim(),
      fontSize: compact ? 20 : 22,
      bold: true,
      color: darkColor,
      lineHeight: 1.15,
    });
  }

  if (resume.desiredPosition.trim()) {
    headerItems.push({
      text: resume.desiredPosition.trim(),
      fontSize: compact ? 12 : 13,
      bold: true,
      color: style.accentColor,
      margin: [0, compact ? 2 : 3, 0, 0],
    });
  }

  const contactParts = getContactDisplayParts(resume);
  if (contactParts.length > 0) {
    headerItems.push({
      text: contactParts.join(' · '),
      fontSize: compact ? 9 : 9.5,
      color: mutedColor,
      margin: [0, compact ? 4 : 5, 0, 0],
    });
  }

  if (headerItems.length > 0) {
    headerItems.push({
      canvas: [
        {
          type: 'line',
          x1: 0,
          y1: 0,
          x2: contentWidth,
          y2: 0,
          lineWidth: 0.9,
          lineColor: style.accentColor,
        },
      ],
      margin: [0, compact ? 6 : 8, 0, 2],
    });

    content.push({
      stack: headerItems,
      unbreakable: true,
    });
  }

  const createSectionHeader = (title: string): Content => {
    const headerStack: Content[] = [
      {
        text: title.toUpperCase(),
        fontSize: compact ? 10 : 10.5,
        bold: true,
        color: style.accentColor,
        margin: [0, sectionTopMargin, 0, style.showSectionLines ? 3 : 4],
      },
    ];

    if (style.showSectionLines) {
      headerStack.push({
        canvas: [
          {
            type: 'line',
            x1: 0,
            y1: 0,
            x2: contentWidth,
            y2: 0,
            lineWidth: 0.6,
            lineColor: style.accentColor,
          },
        ],
        margin: [0, 0, 0, compact ? 4 : 5],
      });
    }

    return { stack: headerStack };
  };

  const pushSectionWithItems = (title: string, items: Content[]) => {
    if (items.length === 0) return;
    const [firstItem, ...restItems] = items;
    // Скрепляем заголовок раздела с первым элементом, чтобы заголовок не отрывался внизу страницы
    content.push({
      stack: [createSectionHeader(title), firstItem],
      unbreakable: true,
    });
    for (const item of restItems) {
      content.push(item);
    }
  };

  // О себе
  if (resume.summary.trim()) {
    pushSectionWithItems('О себе', [
      {
        text: resume.summary.trim(),
        color: bodyColor,
      },
    ]);
  }

  // Навыки (строки без таблиц)
  const nonEmptySkills = resume.skills
    .map((g) => ({
      group: g.group.trim(),
      items: g.items.map((item) => item.trim()).filter(Boolean),
    }))
    .filter((g) => g.items.length > 0);

  if (nonEmptySkills.length > 0) {
    const skillNodes: Content[] = nonEmptySkills.map((g, idx) => ({
      text: g.group
        ? [
            { text: `${g.group}: `, bold: true, color: darkColor },
            { text: g.items.join(', '), color: bodyColor },
          ]
        : { text: g.items.join(', '), color: bodyColor },
      margin: [0, 0, 0, idx < nonEmptySkills.length - 1 ? 3 : 0],
    }));
    pushSectionWithItems('Навыки', skillNodes);
  }

  // Опыт работы
  const nonEmptyExp = resume.experience.filter((e) =>
    Boolean(e.position.trim() || e.company.trim() || e.bullets.some((b) => b.trim()))
  );

  if (nonEmptyExp.length > 0) {
    const expNodes: Content[] = nonEmptyExp.map((exp, idx) => {
      const jobStack: Content[] = [];
      const positionText = exp.position.trim() || 'Должность';
      const periodText = exp.period.trim();

      if (periodText) {
        jobStack.push({
          columns: [
            {
              text: positionText,
              bold: true,
              color: darkColor,
              width: '*',
            },
            {
              text: periodText,
              color: mutedColor,
              fontSize: compact ? 9 : 9.5,
              alignment: 'right',
              width: 'auto',
            },
          ],
          columnGap: 10,
        });
      } else {
        jobStack.push({
          text: positionText,
          bold: true,
          color: darkColor,
        });
      }

      const companyAndCity = [exp.company.trim(), exp.location.trim()]
        .filter(Boolean)
        .join(', ');
      if (companyAndCity) {
        jobStack.push({
          text: companyAndCity,
          italics: true,
          color: mutedColor,
          fontSize: compact ? 9 : 9.5,
          margin: [0, 1, 0, 2],
        });
      }

      const bullets = exp.bullets.map((b) => b.trim()).filter(Boolean);
      if (bullets.length > 0) {
        jobStack.push({
          ul: bullets.map((b, bIdx) => ({
            text: b,
            color: bodyColor,
            margin: [0, 0, 0, bIdx < bullets.length - 1 ? 2 : 0],
          })),
          margin: [10, 2, 0, 0],
        });
      }

      return {
        stack: jobStack,
        unbreakable: true,
        margin: [0, 0, 0, idx < nonEmptyExp.length - 1 ? jobGap : 0],
      };
    });

    pushSectionWithItems('Опыт работы', expNodes);
  }

  // Образование
  const nonEmptyEdu = resume.education.filter((ed) =>
    Boolean(ed.institution.trim() || ed.degree.trim() || ed.details.trim())
  );

  if (nonEmptyEdu.length > 0) {
    const eduNodes: Content[] = nonEmptyEdu.map((ed, idx) => {
      const eduStack: Content[] = [];
      const title = [ed.institution.trim(), ed.degree.trim()].filter(Boolean).join(' — ');
      const years = ed.years.trim();

      if (title && years) {
        eduStack.push({
          columns: [
            { text: title, bold: true, color: darkColor, width: '*' },
            {
              text: years,
              color: mutedColor,
              fontSize: compact ? 9 : 9.5,
              alignment: 'right',
              width: 'auto',
            },
          ],
          columnGap: 10,
        });
      } else if (title) {
        eduStack.push({ text: title, bold: true, color: darkColor });
      } else if (years) {
        eduStack.push({ text: years, color: mutedColor, fontSize: compact ? 9 : 9.5 });
      }

      if (ed.details.trim()) {
        eduStack.push({
          text: ed.details.trim(),
          color: '#475569',
          fontSize: compact ? 9 : 9.5,
          margin: [0, 1, 0, 0],
        });
      }

      return {
        stack: eduStack,
        unbreakable: true,
        margin: [0, 0, 0, idx < nonEmptyEdu.length - 1 ? 4 : 0],
      };
    });

    pushSectionWithItems('Образование', eduNodes);
  }

  // Языки
  const nonEmptyLangs = resume.languages.filter((l) => Boolean(l.language.trim()));
  if (nonEmptyLangs.length > 0) {
    const langNodes: Content[] = nonEmptyLangs.map((lang, idx) => {
      const langName = lang.language.trim();
      const level = lang.level.trim();
      if (level) {
        return {
          columns: [
            { text: langName, bold: true, color: darkColor, width: '*' },
            {
              text: level,
              color: mutedColor,
              fontSize: compact ? 9 : 9.5,
              alignment: 'right',
              width: 'auto',
            },
          ],
          columnGap: 10,
          margin: [0, 0, 0, idx < nonEmptyLangs.length - 1 ? 2 : 0],
        };
      }
      return {
        text: langName,
        bold: true,
        color: darkColor,
        margin: [0, 0, 0, idx < nonEmptyLangs.length - 1 ? 2 : 0],
      };
    });

    pushSectionWithItems('Языки', langNodes);
  }

  // Дополнительно
  const nonEmptyAdditional = resume.additional.map((a) => a.trim()).filter(Boolean);
  if (nonEmptyAdditional.length > 0) {
    pushSectionWithItems('Дополнительно', [
      {
        ul: nonEmptyAdditional.map((item, idx) => ({
          text: item,
          color: bodyColor,
          margin: [0, 0, 0, idx < nonEmptyAdditional.length - 1 ? 2 : 0],
        })),
        margin: [10, 0, 0, 0],
      },
    ]);
  }

  if (content.length === 0) {
    content.push({ text: 'Резюме', fontSize: 12, bold: true });
  }

  const footer: DynamicContent = (currentPage: number, pageCount: number) => {
    if (onPageCount) {
      onPageCount(pageCount);
    }
    if (pageCount <= 1) {
      return null;
    }
    return {
      text: `${currentPage} / ${pageCount}`,
      alignment: 'right',
      fontSize: 8.5,
      color: mutedColor,
      margin: [0, 6, marginX, 0],
    };
  };

  return {
    pageSize: 'A4',
    pageMargins: [marginX, marginY, marginX, marginY],
    defaultStyle: {
      font: 'Roboto',
      fontSize: baseFontSize,
      lineHeight,
      color: bodyColor,
    },
    content,
    footer,
  };
}

export async function generateImprovedResumePdfBlob(
  resume: ImprovedResume,
  styleId: ResumePdfStyleId = 'classic'
): Promise<{ blob: Blob; filename: string; pageCount: number }> {
  const pdfMake = await getPdfMakeInstance();

  let pageCount = 1;
  const normalDef = buildResumePdfDefinition(resume, styleId, false, (count) => {
    pageCount = Math.max(pageCount, count);
  });

  const normalBlob = await pdfMake.createPdf(normalDef).getBlob();

  if (pageCount > 2) {
    let compactCount = pageCount;
    const compactDef = buildResumePdfDefinition(resume, styleId, true, (count) => {
      compactCount = count;
    });
    const compactBlob = await pdfMake.createPdf(compactDef).getBlob();
    return {
      blob: compactBlob,
      filename: buildResumePdfFilename(resume.fullName),
      pageCount: compactCount,
    };
  }

  return {
    blob: normalBlob,
    filename: buildResumePdfFilename(resume.fullName),
    pageCount,
  };
}
