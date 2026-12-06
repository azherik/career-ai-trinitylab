import {
  Activity,
  AlertCircle,
  AlertTriangle,
  BookOpen,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  FileDown,
  FileText,
  GraduationCap,
  Loader2,
  Pencil,
  Wrench,
} from 'lucide-react';
import { useState } from 'react';
import {
  downloadAnalysisReportPdf,
  downloadAnalysisReportTxt,
  downloadImprovedResumeDocx,
  downloadImprovedResumePdf,
  downloadImprovedResumeTxt,
} from '../lib/exportDocuments';
import { KNOWLEDGE_BASE_CRITERIA } from '../lib/knowledgeBase';
import { formatImprovedResumeAsText } from '../lib/resumeFormat';
import { RESUME_PDF_STYLES, type ResumePdfStyleId } from '../lib/resumePdf';
import type { AiRequestMeta, ImprovedResume, ResumeAnalysis } from '../types/career';
import { BlockFeedback } from './BlockFeedback';
import { CoverLetterSection } from './CoverLetterSection';
import { DevelopmentPlanSection } from './DevelopmentPlanSection';
import { ImprovedResumePreview } from './ImprovedResumePreview';
import { MatchGauge } from './MatchGauge';

interface StepTwoResultsProps {
  analysis: ResumeAnalysis;
  resumeText: string;
  vacancyText: string;
  isTestMode: boolean;
  aiMetrics: AiRequestMeta[];
  onAiMeta: (meta: AiRequestMeta) => void;
  onUpdateImprovedResume: (updated: ImprovedResume) => void;
}

export function StepTwoResults({
  analysis,
  resumeText,
  vacancyText,
  isTestMode,
  aiMetrics,
  onAiMeta,
  onUpdateImprovedResume,
}: StepTwoResultsProps) {
  const [copied, setCopied] = useState(false);
  const [isEditingResume, setIsEditingResume] = useState(false);
  const [pdfStyle, setPdfStyle] = useState<ResumePdfStyleId>('classic');
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [isExportingResumePdf, setIsExportingResumePdf] = useState(false);
  const [isExportingResumeDocx, setIsExportingResumeDocx] = useState(false);
  const [isExportingReportPdf, setIsExportingReportPdf] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const handleCopyResume = async () => {
    const plainText = formatImprovedResumeAsText(analysis.improvedResume);
    try {
      await navigator.clipboard.writeText(plainText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback copy method if Clipboard API is restricted
      const textarea = document.createElement('textarea');
      textarea.value = plainText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadResumePdf = async () => {
    setExportError(null);
    setIsExportingResumePdf(true);
    try {
      await downloadImprovedResumePdf(analysis.improvedResume, pdfStyle);
    } catch (error) {
      setExportError(
        error instanceof Error ? error.message : 'Не удалось сформировать PDF-файл резюме.'
      );
    } finally {
      setIsExportingResumePdf(false);
    }
  };

  const handleDownloadResumeDocx = async () => {
    setExportError(null);
    setIsExportingResumeDocx(true);
    try {
      await downloadImprovedResumeDocx(analysis.improvedResume);
    } catch (error) {
      setExportError(
        error instanceof Error ? error.message : 'Не удалось сформировать DOCX-файл резюме.'
      );
    } finally {
      setIsExportingResumeDocx(false);
    }
  };

  const handleDownloadReportPdf = async () => {
    setExportError(null);
    setIsExportingReportPdf(true);
    try {
      await downloadAnalysisReportPdf(analysis);
    } catch (error) {
      setExportError(
        error instanceof Error ? error.message : 'Не удалось сформировать PDF-отчёт анализа.'
      );
    } finally {
      setIsExportingReportPdf(false);
    }
  };

  return (
    <section id="step-2" className="scroll-mt-20 space-y-8 border-t border-slate-200 pt-12">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-wide text-indigo-600">
            Шаг 2 из 3
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Результаты анализа
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadReportPdf}
            disabled={isExportingReportPdf}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isExportingReportPdf ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" aria-hidden="true" />
            ) : (
              <FileDown className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            )}
            <span>Скачать отчёт анализа (PDF)</span>
          </button>

          <button
            type="button"
            onClick={() => downloadAnalysisReportTxt(analysis)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
            <span>Скачать отчёт анализа (TXT)</span>
          </button>
        </div>
      </div>

      {exportError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
          <span>{exportError}</span>
        </div>
      )}

      {/* 1. Круговой индикатор соответствия */}
      <MatchGauge score={analysis.matchScore} summary={analysis.summary} />

      {/* 2. Данные из резюме */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="text-lg font-bold text-slate-900">Данные из резюме</h3>
        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <GraduationCap className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              <span>Образование</span>
            </div>
            <ul className="space-y-1.5 text-sm leading-relaxed text-slate-700">
              {analysis.extractedData.education.map((edu, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                  <span>{edu}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Wrench className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              <span>Навыки</span>
            </div>
            {analysis.extractedData.skills.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {analysis.extractedData.skills.map((skill, index) => (
                  <span
                    key={index}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Ключевые навыки не выделены.</p>
            )}
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Briefcase className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              <span>Опыт и проекты</span>
            </div>
            <ul className="space-y-1.5 text-sm leading-relaxed text-slate-700">
              {analysis.extractedData.experience.map((exp, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                  <span>{exp}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* 3. Анализ навыков (две колонки) */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900">Анализ навыков</h3>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Что уже подходит */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              <span>Что уже подходит</span>
            </div>
            <div className="space-y-3">
              {analysis.matchingSkills.length > 0 ? (
                analysis.matchingSkills.map((item, index) => (
                  <div
                    key={index}
                    className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4"
                  >
                    <p className="text-sm font-semibold text-emerald-950">{item.skill}</p>
                    <p className="mt-1 text-sm leading-relaxed text-emerald-900/90">
                      {item.explanation}
                    </p>
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                  Прямых совпадений не обнаружено.
                </div>
              )}
            </div>
          </div>

          {/* Чего не хватает */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-amber-800">
              <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
              <span>Чего не хватает</span>
            </div>
            <div className="space-y-3">
              {analysis.missingSkills.length > 0 ? (
                analysis.missingSkills.map((item, index) => (
                  <div
                    key={index}
                    className="rounded-xl border border-amber-200 bg-amber-50/70 p-4"
                  >
                    <p className="text-sm font-semibold text-amber-950">{item.skill}</p>
                    <p className="mt-1 text-sm leading-relaxed text-amber-900/90">
                      {item.explanation}
                    </p>
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-sm text-emerald-800">
                  Критичных пробелов не найдено — резюме закрывает основные требования!
                </div>
              )}
            </div>
          </div>
        </div>

        <BlockFeedback blockId="skillsAnalysis" blockLabel="Анализ навыков" />
      </div>

      {/* 4. Улучшение резюме */}
      <div className="space-y-5">
        <h3 className="text-lg font-bold text-slate-900">Улучшение резюме</h3>

        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {analysis.recommendations.map((rec, index) => (
            <div key={index} className="p-5">
              <p className="text-sm font-bold text-indigo-700">{rec.section}</p>
              <div className="mt-2.5 grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold text-slate-500">Что не так</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-800">{rec.issue}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Как исправить</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-800">{rec.fix}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Готовое улучшенное резюме в формате листа A4 */}
        <div className="rounded-xl border border-slate-200 bg-slate-100/70 p-4 sm:p-6">
          <div className="mb-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h4 className="text-base font-bold text-slate-900">
                Готовое улучшенное резюме
              </h4>
              <p className="mt-0.5 text-xs text-slate-600">
                Адаптировано под выбранную вакансию. Нажмите «Редактировать», чтобы уточнить
                детали перед скачиванием
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsEditingResume((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isEditingResume
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'border border-slate-200 bg-white text-slate-800 hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700'
                }`}
              >
                {isEditingResume ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Готово</span>
                  </>
                ) : (
                  <>
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Редактировать</span>
                  </>
                )}
              </button>

              <div className="inline-flex items-center gap-1.5">
                <div className="relative">
                  <label htmlFor="resume-pdf-style" className="sr-only">
                    Стиль PDF
                  </label>
                  <select
                    id="resume-pdf-style"
                    value={pdfStyle}
                    onChange={(e) => setPdfStyle(e.target.value as ResumePdfStyleId)}
                    disabled={isExportingResumePdf}
                    aria-label="Стиль оформления PDF"
                    className="appearance-none rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-7 text-xs font-semibold text-slate-700 hover:border-indigo-200 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {RESUME_PDF_STYLES.map((style) => (
                      <option key={style.id} value={style.id}>
                        {style.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500"
                    aria-hidden="true"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleDownloadResumePdf}
                  disabled={isExportingResumePdf}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isExportingResumePdf ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>Скачать (PDF)</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleDownloadResumeDocx}
                disabled={isExportingResumeDocx}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isExportingResumeDocx ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" aria-hidden="true" />
                ) : (
                  <FileText className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                )}
                <span>Скачать (DOCX)</span>
              </button>

              <button
                type="button"
                onClick={() => downloadImprovedResumeTxt(analysis.improvedResume)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                <span>Скачать (TXT)</span>
              </button>

              <button
                type="button"
                onClick={handleCopyResume}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    <span className="text-emerald-700">Скопировано</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                    <span>Скопировать</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <ImprovedResumePreview
            resume={analysis.improvedResume}
            isEditing={isEditingResume}
            hasUnresolvedContactPlaceholders={analysis.hasUnresolvedContactPlaceholders}
            onStartEditing={() => setIsEditingResume(true)}
            onChange={onUpdateImprovedResume}
          />
        </div>

        <BlockFeedback blockId="resumeImprovement" blockLabel="Улучшение резюме" />
      </div>

      {/* 5. Сопроводительное письмо */}
      <CoverLetterSection
        analysis={analysis}
        resumeText={resumeText}
        vacancyText={vacancyText}
        onAiMeta={onAiMeta}
      />

      {/* 6. План развития на 4 недели */}
      <DevelopmentPlanSection
        missingSkills={analysis.missingSkills}
        resumeText={resumeText}
        vacancyText={vacancyText}
        onAiMeta={onAiMeta}
      />

      {isTestMode && aiMetrics.length > 0 && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Activity className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            <span>Режим тестирования: телеметрия запросов к ИИ</span>
          </div>

          <div className="mt-3 divide-y divide-indigo-100 rounded-lg border border-indigo-100 bg-white">
            {aiMetrics.map((metric, idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between gap-2 px-4 py-3 text-xs sm:flex-row sm:items-center"
              >
                <span className="font-semibold text-slate-800">{metric.label}</span>
                <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums text-slate-600">
                  <span>Время ответа: {metric.durationSeconds.toFixed(2)} сек</span>
                  {metric.usage && typeof metric.usage.totalTokens === 'number' ? (
                    <span>
                      Токены: {metric.usage.totalTokens}
                      {typeof metric.usage.promptTokens === 'number' &&
                      typeof metric.usage.candidatesTokens === 'number'
                        ? ` (вход: ${metric.usage.promptTokens}, выход: ${metric.usage.candidatesTokens})`
                        : ''}
                    </span>
                  ) : (
                    <span>Токены не переданы API</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Сворачиваемый блок: На каких правилах работает ИИ */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <button
          type="button"
          onClick={() => setIsRulesOpen((prev) => !prev)}
          aria-expanded={isRulesOpen}
          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-slate-50/70 transition-colors rounded-xl cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
            <span className="text-sm font-bold text-slate-900">
              На каких правилах работает ИИ
            </span>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 ${
              isRulesOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {isRulesOpen && (
          <div className="border-t border-slate-200 px-5 py-5">
            <ul className="space-y-3.5">
              {KNOWLEDGE_BASE_CRITERIA.map((item) => (
                <li key={item.number} className="flex items-start gap-3">
                  <span className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-indigo-600 shrink-0">
                    {item.number}.
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
