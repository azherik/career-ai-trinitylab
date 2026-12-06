import {
  AlertCircle,
  Briefcase,
  Check,
  Copy,
  Download,
  GraduationCap,
  Loader2,
  Mail,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { downloadCoverLetterTxt } from '../lib/exportDocuments';
import { GeminiApiError, generateCoverLetter } from '../lib/gemini';
import { useRetryNotice } from '../lib/useRetryNotice';
import type {
  AiRequestMeta,
  CoverLetterResult,
  CoverLetterStyle,
  ResumeAnalysis,
} from '../types/career';
import { BlockFeedback } from './BlockFeedback';

interface CoverLetterSectionProps {
  analysis: ResumeAnalysis;
  resumeText: string;
  vacancyText: string;
  onAiMeta?: (meta: AiRequestMeta) => void;
}

interface CoverLetterStyleCard {
  id: CoverLetterStyle;
  title: string;
  volumeHint: string;
  description: string;
  icon: typeof Briefcase;
}

const STYLE_OPTIONS: CoverLetterStyleCard[] = [
  {
    id: 'business',
    title: 'Деловой',
    volumeHint: '180–250 слов',
    description:
      'Классическая структура: интерес к роли, 2–3 сильных факта, польза для задач вакансии и подпись без штампов.',
    icon: Briefcase,
  },
  {
    id: 'student',
    title: 'Для студента / стажировки',
    volumeHint: '150–220 слов',
    description:
      'Акцент на учебные проекты, практику, мотивацию и честную готовность освоить недостающие навыки без извинений.',
    icon: GraduationCap,
  },
  {
    id: 'hh_short',
    title: 'Кратко для отклика на hh.kz',
    volumeHint: '60–100 слов',
    description:
      '3–5 коротких предложений для формы отклика: кто вы, главное совпадение, один сильный факт и готовность к беседе.',
    icon: Zap,
  },
];

async function copyTextWithFallback(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  }
}

function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

export function CoverLetterSection({
  analysis,
  resumeText,
  vacancyText,
  onAiMeta,
}: CoverLetterSectionProps) {
  const [selectedStyle, setSelectedStyle] = useState<CoverLetterStyle>('business');
  const [result, setResult] = useState<CoverLetterResult | null>(null);
  const [editedBody, setEditedBody] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedSubject, setCopiedSubject] = useState(false);
  const [copiedBody, setCopiedBody] = useState(false);

  const isRetrying = useRetryNotice(isLoading);

  const handleGenerate = async () => {
    if (isLoading) return;
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const generated = await generateCoverLetter({
        style: selectedStyle,
        analysis,
        improvedResume: analysis.improvedResume,
        vacancyText,
        resumeText,
      });
      setResult(generated);
      setEditedBody(generated.body);
      setCopiedSubject(false);
      setCopiedBody(false);
      if (generated._meta && onAiMeta) {
        onAiMeta(generated._meta);
      }
    } catch (err) {
      if (err instanceof GeminiApiError || err instanceof Error) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Не удалось составить сопроводительное письмо. Попробуйте ещё раз.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopySubject = async () => {
    if (!result?.subject) return;
    await copyTextWithFallback(result.subject);
    setCopiedSubject(true);
    setTimeout(() => setCopiedSubject(false), 2000);
  };

  const handleCopyBody = async () => {
    if (!editedBody.trim()) return;
    await copyTextWithFallback(editedBody);
    setCopiedBody(true);
    setTimeout(() => setCopiedBody(false), 2000);
  };

  const wordCount = countWords(editedBody);
  const activeStyleTitle =
    STYLE_OPTIONS.find((opt) => opt.id === (result?.style ?? selectedStyle))?.title ?? '';

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-lg font-bold text-slate-900">Сопроводительное письмо</h3>
        <p className="mt-0.5 text-sm text-slate-600">
          Персональное письмо к отклику на основе анализа соответствия, улучшенного резюме и текста
          вакансии.
        </p>
      </div>

      {/* Выбор стиля и кнопка генерации */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              1. Выберите стиль письма
            </p>
            <div className="mt-2.5 grid grid-cols-1 gap-3 md:grid-cols-3">
              {STYLE_OPTIONS.map((option) => {
                const Icon = option.icon;
                const isSelected = selectedStyle === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setSelectedStyle(option.id)}
                    aria-pressed={isSelected}
                    className={`flex flex-col items-start rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/60 ring-1 ring-indigo-600'
                        : 'border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isSelected ? 'text-indigo-600' : 'text-slate-500'
                          }`}
                          aria-hidden="true"
                        />
                        <span
                          className={`text-sm font-bold leading-snug ${
                            isSelected ? 'text-indigo-950' : 'text-slate-900'
                          }`}
                        >
                          {option.title}
                        </span>
                      </div>
                      <span
                        className={`h-4 w-4 shrink-0 rounded-full border flex items-center justify-center ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-600'
                            : 'border-slate-300 bg-white'
                        }`}
                        aria-hidden="true"
                      >
                        {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                      </span>
                    </div>

                    <p className="mt-1 font-mono text-[11px] font-semibold text-indigo-600">
                      {option.volumeHint}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {option.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col items-start justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
            <p className="text-xs leading-relaxed text-slate-500">
              Учитываются ваши текущие правки в резюме выше. Можно сменить стиль и составить
              письмо заново.
            </p>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Mail className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {isLoading
                  ? isRetrying
                    ? 'Сервис занят, повторяю попытку...'
                    : 'Составляю письмо...'
                  : result && result.style === selectedStyle
                    ? 'Составить заново'
                    : 'Составить письмо'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {result && (
        <div className="space-y-4">
          {/* 1. Тема отклика */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-500">Тема отклика</p>
                <p className="mt-1 text-sm font-bold text-slate-900 break-words">
                  {result.subject}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopySubject}
                className="inline-flex items-center justify-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 sm:self-auto cursor-pointer"
              >
                {copiedSubject ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    <span className="text-emerald-700">Скопировано</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                    <span>Скопировать тему</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 2. Ключевые акценты */}
          <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-4 sm:p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Sparkles className="h-4 w-4 text-indigo-600 shrink-0" aria-hidden="true" />
              <span>Ключевые акценты</span>
            </div>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-800">
              {result.keyPoints.map((point, index) => (
                <li key={index} className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 3. Редактируемый текст письма */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
            <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-base font-bold text-slate-900">Текст письма</h4>
                  {activeStyleTitle && (
                    <span className="text-xs font-medium text-slate-500">
                      · {activeStyleTitle}
                    </span>
                  )}
                  <span className="font-mono text-xs tabular-nums text-slate-400">
                    ({wordCount} сл.)
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Текст можно отредактировать прямо здесь перед копированием или скачиванием.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyBody}
                  disabled={!editedBody.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedBody ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      <span className="text-emerald-700">Скопировано</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                      <span>Скопировать письмо</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    downloadCoverLetterTxt(editedBody, analysis.improvedResume.fullName)
                  }
                  disabled={!editedBody.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Скачать (TXT)</span>
                </button>
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="cover-letter-body" className="sr-only">
                Редактируемый текст сопроводительного письма
              </label>
              <textarea
                id="cover-letter-body"
                value={editedBody}
                onChange={(e) => setEditedBody(e.target.value)}
                rows={11}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 p-3.5 text-sm leading-relaxed text-slate-800 focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/15 transition-colors resize-y"
              />
            </div>
          </div>

          <BlockFeedback blockId="coverLetter" blockLabel="Сопроводительное письмо" />
        </div>
      )}
    </div>
  );
}
