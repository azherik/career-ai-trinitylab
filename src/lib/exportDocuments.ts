import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import { jsPDF } from 'jspdf';
import dejaVuBoldUrl from '../assets/fonts/DejaVuSans-Bold.ttf?url';
import dejaVuRegularUrl from '../assets/fonts/DejaVuSans.ttf?url';
import type { ImprovedResume, ResumeAnalysis } from '../types/career';
import { formatImprovedResumeAsText, getContactDisplayParts } from './resumeFormat';
import { generateImprovedResumePdfBlob, type ResumePdfStyleId } from './resumePdf';

interface FontBase64Cache {
  regular: string;
  bold: string;
}

let cachedFonts: FontBase64Cache | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

async function loadCyrillicFonts(): Promise<FontBase64Cache> {
  if (cachedFonts) {
    return cachedFonts;
  }

  const [regularRes, boldRes] = await Promise.all([
    fetch(dejaVuRegularUrl),
    fetch(dejaVuBoldUrl),
  ]);

  if (!regularRes.ok || !boldRes.ok) {
    throw new Error('Не удалось загрузить кириллические шрифты для создания PDF.');
  }

  const [regularBuf, boldBuf] = await Promise.all([
    regularRes.arrayBuffer(),
    boldRes.arrayBuffer(),
  ]);

  cachedFonts = {
    regular: arrayBufferToBase64(regularBuf),
    bold: arrayBufferToBase64(boldBuf),
  };
  return cachedFonts;
}

async function createCyrillicPdf(): Promise<jsPDF> {
  const fonts = await loadCyrillicFonts();
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  doc.addFileToVFS('DejaVuSans.ttf', fonts.regular);
  doc.addFont('DejaVuSans.ttf', 'DejaVuSans', 'normal');

  doc.addFileToVFS('DejaVuSans-Bold.ttf', fonts.bold);
  doc.addFont('DejaVuSans-Bold.ttf', 'DejaVuSans', 'bold');

  doc.setFont('DejaVuSans', 'normal');
  return doc;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function triggerTextDownload(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  triggerBlobDownload(blob, filename);
}

function addPageNumbers(doc: jsPDF) {
  const totalPages = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('DejaVuSans', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(148, 163, 184);
    doc.text(`CareerAI · Стр. ${i} из ${totalPages}`, pageWidth - 18, pageHeight - 10, {
      align: 'right',
    });
  }
}

export function downloadImprovedResumeTxt(resume: ImprovedResume) {
  const text = formatImprovedResumeAsText(resume);
  triggerTextDownload(text, 'uluchshennoe-rezyume.txt');
}

export function buildCoverLetterTxtFilename(fullName: string): string {
  const cleaned = fullName
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned ? `Письмо_${cleaned}.txt` : 'Письмо.txt';
}

export function downloadCoverLetterTxt(body: string, fullName: string) {
  triggerTextDownload(body, buildCoverLetterTxtFilename(fullName));
}

export async function downloadImprovedResumePdf(
  resume: ImprovedResume,
  styleId: ResumePdfStyleId = 'classic'
) {
  const { blob, filename } = await generateImprovedResumePdfBlob(resume, styleId);
  triggerBlobDownload(blob, filename);
}

export async function downloadImprovedResumeDocx(resume: ImprovedResume) {
  const children: Paragraph[] = [];

  const addSectionHeading = (title: string) => {
    children.push(
      new Paragraph({
        spacing: { before: 240, after: 100 },
        border: {
          bottom: {
            color: 'CBD5E1',
            space: 4,
            style: BorderStyle.SINGLE,
            size: 6,
          },
        },
        children: [
          new TextRun({
            text: title.toUpperCase(),
            bold: true,
            size: 22,
            color: '3730A3',
            font: 'Calibri',
          }),
        ],
      })
    );
  };

  // Шапка
  if (resume.fullName.trim()) {
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: resume.fullName.trim(),
            bold: true,
            size: 36,
            color: '0F172A',
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  if (resume.desiredPosition.trim()) {
    children.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: resume.desiredPosition.trim(),
            bold: true,
            size: 24,
            color: '4338CA',
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  const contactParts = getContactDisplayParts(resume);
  if (contactParts.length > 0) {
    children.push(
      new Paragraph({
        spacing: { after: 180 },
        border: {
          bottom: {
            color: 'E2E8F0',
            space: 6,
            style: BorderStyle.SINGLE,
            size: 6,
          },
        },
        children: [
          new TextRun({
            text: contactParts.join(' · '),
            size: 20,
            color: '475569',
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  // О себе
  if (resume.summary.trim()) {
    addSectionHeading('О себе');
    children.push(
      new Paragraph({
        spacing: { after: 120 },
        children: [
          new TextRun({
            text: resume.summary.trim(),
            size: 21,
            color: '1E293B',
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  // Навыки
  const skills = resume.skills
    .map((g) => ({
      group: g.group.trim(),
      items: g.items.map((item) => item.trim()).filter(Boolean),
    }))
    .filter((g) => g.items.length > 0);

  if (skills.length > 0) {
    addSectionHeading('Навыки');
    for (const group of skills) {
      const runs: TextRun[] = [];
      if (group.group) {
        runs.push(
          new TextRun({
            text: `${group.group}: `,
            bold: true,
            size: 21,
            color: '0F172A',
            font: 'Calibri',
          })
        );
      }
      runs.push(
        new TextRun({
          text: group.items.join(', '),
          size: 21,
          color: '1E293B',
          font: 'Calibri',
        })
      );
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 60 },
          children: runs,
        })
      );
    }
  }

  // Опыт работы
  const experience = resume.experience.filter((e) =>
    Boolean(e.position.trim() || e.company.trim() || e.bullets.some((b) => b.trim()))
  );
  if (experience.length > 0) {
    addSectionHeading('Опыт работы');
    for (const exp of experience) {
      const headline = [exp.position.trim(), exp.company.trim()].filter(Boolean).join(' — ');
      if (headline) {
        children.push(
          new Paragraph({
            spacing: { before: 80, after: 40 },
            children: [
              new TextRun({
                text: headline,
                bold: true,
                size: 22,
                color: '0F172A',
                font: 'Calibri',
              }),
            ],
          })
        );
      }
      const meta = [exp.location.trim(), exp.period.trim()].filter(Boolean).join(' · ');
      if (meta) {
        children.push(
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: meta,
                size: 19,
                color: '64748B',
                font: 'Calibri',
              }),
            ],
          })
        );
      }
      for (const bullet of exp.bullets) {
        if (bullet.trim()) {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              spacing: { after: 50 },
              children: [
                new TextRun({
                  text: bullet.trim(),
                  size: 21,
                  color: '1E293B',
                  font: 'Calibri',
                }),
              ],
            })
          );
        }
      }
    }
  }

  // Образование
  const education = resume.education.filter((ed) =>
    Boolean(ed.institution.trim() || ed.degree.trim() || ed.details.trim())
  );
  if (education.length > 0) {
    addSectionHeading('Образование');
    for (const ed of education) {
      const title = [ed.institution.trim(), ed.degree.trim()].filter(Boolean).join(' — ');
      if (title) {
        children.push(
          new Paragraph({
            spacing: { before: 80, after: 30 },
            children: [
              new TextRun({
                text: title,
                bold: true,
                size: 21,
                color: '0F172A',
                font: 'Calibri',
              }),
            ],
          })
        );
      }
      if (ed.years.trim()) {
        children.push(
          new Paragraph({
            spacing: { after: 30 },
            children: [
              new TextRun({
                text: ed.years.trim(),
                size: 19,
                color: '64748B',
                font: 'Calibri',
              }),
            ],
          })
        );
      }
      if (ed.details.trim()) {
        children.push(
          new Paragraph({
            spacing: { after: 80 },
            children: [
              new TextRun({
                text: ed.details.trim(),
                size: 20,
                color: '334155',
                font: 'Calibri',
              }),
            ],
          })
        );
      }
    }
  }

  // Языки
  const languages = resume.languages.filter((l) => Boolean(l.language.trim()));
  if (languages.length > 0) {
    addSectionHeading('Языки');
    for (const lang of languages) {
      const text = lang.level.trim()
        ? `${lang.language.trim()} — ${lang.level.trim()}`
        : lang.language.trim();
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 50 },
          children: [
            new TextRun({
              text,
              size: 21,
              color: '1E293B',
              font: 'Calibri',
            }),
          ],
        })
      );
    }
  }

  // Дополнительно
  const additional = resume.additional.map((a) => a.trim()).filter(Boolean);
  if (additional.length > 0) {
    addSectionHeading('Дополнительно');
    for (const item of additional) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 50 },
          children: [
            new TextRun({
              text: item,
              size: 21,
              color: '1E293B',
              font: 'Calibri',
            }),
          ],
        })
      );
    }
  }

  if (children.length === 0) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.LEFT,
        children: [new TextRun({ text: 'Резюме', font: 'Calibri', size: 22 })],
      })
    );
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906,
              height: 16838,
            },
            margin: {
              top: 1134,
              right: 1020,
              bottom: 1134,
              left: 1020,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerBlobDownload(blob, 'uluchshennoe-rezyume.docx');
}

export function downloadAnalysisReportTxt(analysis: ResumeAnalysis) {
  const lines: string[] = [];
  lines.push('CAREERAI — ОТЧЁТ АНАЛИЗА РЕЗЮМЕ И ВАКАНСИИ');
  lines.push('===========================================');
  lines.push('');
  lines.push(`Соответствие вакансии: ${analysis.matchScore}%`);
  lines.push(`Вывод: ${analysis.summary}`);
  lines.push('');
  lines.push('1. ДАННЫЕ ИЗ РЕЗЮМЕ');
  lines.push('-------------------');
  lines.push('Образование:');
  analysis.extractedData.education.forEach((item) => lines.push(`  • ${item}`));
  lines.push('');
  lines.push(`Навыки: ${analysis.extractedData.skills.join(', ') || 'Не указаны'}`);
  lines.push('');
  lines.push('Опыт и проекты:');
  analysis.extractedData.experience.forEach((item) => lines.push(`  • ${item}`));
  lines.push('');
  lines.push('2. ЧТО УЖЕ ПОДХОДИТ');
  lines.push('------------------');
  if (analysis.matchingSkills.length === 0) {
    lines.push('  • Прямых совпадений не выявлено.');
  } else {
    analysis.matchingSkills.forEach((item) => {
      lines.push(`  + ${item.skill}`);
      lines.push(`    ${item.explanation}`);
    });
  }
  lines.push('');
  lines.push('3. ЧЕГО НЕ ХВАТАЕТ');
  lines.push('-----------------');
  if (analysis.missingSkills.length === 0) {
    lines.push('  • Критических пробелов не найдено.');
  } else {
    analysis.missingSkills.forEach((item) => {
      lines.push(`  - ${item.skill}`);
      lines.push(`    ${item.explanation}`);
    });
  }
  lines.push('');
  lines.push('4. РЕКОМЕНДАЦИИ ПО УЛУЧШЕНИЮ РЕЗЮМЕ');
  lines.push('-----------------------------------');
  analysis.recommendations.forEach((rec, idx) => {
    lines.push(`${idx + 1}. Раздел: ${rec.section}`);
    lines.push(`   Что не так: ${rec.issue}`);
    lines.push(`   Как исправить: ${rec.fix}`);
    lines.push('');
  });

  const formattedResume = formatImprovedResumeAsText(analysis.improvedResume);
  if (formattedResume) {
    lines.push('5. УЛУЧШЕННОЕ РЕЗЮМЕ');
    lines.push('--------------------');
    lines.push(formattedResume);
  }

  triggerTextDownload(lines.join('\n'), 'otchet-analiza-careerai.txt');
}

export async function downloadAnalysisReportPdf(analysis: ResumeAnalysis) {
  const doc = await createCyrillicPdf();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 18;
  const marginTop = 20;
  const marginBottom = 18;
  const contentWidth = pageWidth - marginX * 2;

  let y = marginTop;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - marginBottom) {
      doc.addPage();
      y = marginTop;
    }
  };

  const drawSectionHeading = (title: string, r = 55, g = 48, b = 163) => {
    y += 3;
    ensureSpace(12);
    doc.setFont('DejaVuSans', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(r, g, b);
    doc.text(title, marginX, y);
    y += 2;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.35);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 5;
  };

  const drawParagraph = (
    text: string,
    fontSize = 10,
    color: [number, number, number] = [30, 41, 59],
    bold = false
  ) => {
    doc.setFont('DejaVuSans', bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const wrapped = doc.splitTextToSize(text, contentWidth) as string[];
    ensureSpace(wrapped.length * (fontSize * 0.48) + 2);
    doc.text(wrapped, marginX, y);
    y += wrapped.length * (fontSize * 0.48) + 2;
  };

  // Заголовок отчёта
  doc.setDrawColor(79, 70, 229);
  doc.setLineWidth(0.9);
  doc.line(marginX, 13, pageWidth - marginX, 13);

  doc.setFont('DejaVuSans', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text('Отчёт анализа резюме — CareerAI', marginX, y);
  y += 8;

  // Блок процента соответствия
  const scoreColor: [number, number, number] =
    analysis.matchScore < 50
      ? [220, 38, 38]
      : analysis.matchScore < 75
        ? [217, 119, 6]
        : [22, 163, 74];

  drawParagraph(`Соответствие вакансии: ${analysis.matchScore}%`, 13, scoreColor, true);
  drawParagraph(analysis.summary, 10, [51, 65, 85], false);

  // Данные из резюме
  drawSectionHeading('1. Данные из резюме');
  drawParagraph('Образование:', 10, [15, 23, 42], true);
  analysis.extractedData.education.forEach((edu) => {
    drawParagraph(`• ${edu}`, 9.5, [51, 65, 85], false);
  });

  if (analysis.extractedData.skills.length > 0) {
    y += 1;
    drawParagraph(`Навыки: ${analysis.extractedData.skills.join(', ')}`, 9.5, [30, 41, 59], false);
  }

  y += 1;
  drawParagraph('Опыт и проекты:', 10, [15, 23, 42], true);
  analysis.extractedData.experience.forEach((exp) => {
    drawParagraph(`• ${exp}`, 9.5, [51, 65, 85], false);
  });

  // Что уже подходит
  drawSectionHeading('2. Что уже подходит', 22, 101, 52);
  if (analysis.matchingSkills.length === 0) {
    drawParagraph('Прямых совпадений не обнаружено.', 9.5, [71, 85, 105]);
  } else {
    analysis.matchingSkills.forEach((item) => {
      drawParagraph(`+ ${item.skill}`, 10, [15, 23, 42], true);
      drawParagraph(item.explanation, 9.5, [51, 65, 85], false);
    });
  }

  // Чего не хватает
  drawSectionHeading('3. Чего не хватает', 180, 83, 9);
  if (analysis.missingSkills.length === 0) {
    drawParagraph('Критических пробелов не найдено.', 9.5, [71, 85, 105]);
  } else {
    analysis.missingSkills.forEach((item) => {
      drawParagraph(`— ${item.skill}`, 10, [15, 23, 42], true);
      drawParagraph(item.explanation, 9.5, [51, 65, 85], false);
    });
  }

  // Рекомендации
  drawSectionHeading('4. Рекомендации по улучшению резюме');
  analysis.recommendations.forEach((rec, idx) => {
    drawParagraph(`${idx + 1}. ${rec.section}`, 10.5, [55, 48, 163], true);
    drawParagraph(`Что не так: ${rec.issue}`, 9.5, [51, 65, 85], false);
    drawParagraph(`Как исправить: ${rec.fix}`, 9.5, [30, 41, 59], false);
    y += 1;
  });

  addPageNumbers(doc);
  doc.save('otchet-analiza-careerai.pdf');
}
