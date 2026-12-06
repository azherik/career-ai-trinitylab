import { Info, Plus, Trash2 } from 'lucide-react';
import type { ImprovedResume } from '../types/career';
import { getContactDisplayParts } from '../lib/resumeFormat';

interface ImprovedResumePreviewProps {
  resume: ImprovedResume;
  isEditing: boolean;
  hasUnresolvedContactPlaceholders?: boolean;
  onStartEditing: () => void;
  onChange: (updated: ImprovedResume) => void;
}

const INPUT_CLASS =
  'w-full min-w-0 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/15';

export function ImprovedResumePreview({
  resume,
  isEditing,
  hasUnresolvedContactPlaceholders = false,
  onStartEditing,
  onChange,
}: ImprovedResumePreviewProps) {
  const contactParts = getContactDisplayParts(resume);
  const showMissingContactsHint =
    hasUnresolvedContactPlaceholders ||
    (!resume.contacts.email.trim() && !resume.contacts.phone.trim());

  const nonEmptySkills = resume.skills
    .map((g) => ({
      group: g.group.trim(),
      items: g.items.map((item) => item.trim()).filter(Boolean),
    }))
    .filter((g) => g.items.length > 0);

  const nonEmptyExperience = resume.experience.filter((e) =>
    Boolean(e.position.trim() || e.company.trim() || e.bullets.some((b) => b.trim()))
  );

  const nonEmptyEducation = resume.education.filter((ed) =>
    Boolean(ed.institution.trim() || ed.degree.trim() || ed.details.trim())
  );

  const nonEmptyLanguages = resume.languages.filter((l) => Boolean(l.language.trim()));
  const nonEmptyAdditional = resume.additional.map((a) => a.trim()).filter(Boolean);

  const updateContacts = (patch: Partial<ImprovedResume['contacts']>) => {
    onChange({
      ...resume,
      contacts: {
        ...resume.contacts,
        ...patch,
      },
    });
  };

  return (
    <div className="mx-auto w-full max-w-[800px] rounded-xl border border-slate-200 bg-white p-5 shadow-lg shadow-slate-200/70 sm:p-10 md:p-12">
      {!isEditing ? (
        <article className="space-y-6 text-slate-800">
          {/* Шапка резюме */}
          <header className="border-b border-slate-200 pb-5">
            {resume.fullName.trim() ? (
              <h5 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl break-words">
                {resume.fullName.trim()}
              </h5>
            ) : (
              <p className="text-sm font-medium text-slate-400">Имя не указано</p>
            )}

            {resume.desiredPosition.trim() && (
              <p className="mt-1 text-sm font-semibold text-indigo-700 sm:text-base break-words">
                {resume.desiredPosition.trim()}
              </p>
            )}

            {contactParts.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 sm:text-sm">
                {contactParts.map((part, idx) => (
                  <span key={idx} className="inline-flex items-center gap-2.5 break-all">
                    {idx > 0 && (
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                    )}
                    <span>{part}</span>
                  </span>
                ))}
              </div>
            )}

            {showMissingContactsHint && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
                <div className="flex items-center gap-2">
                  <Info className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                  <span>Добавьте контакты вручную</span>
                </div>
                <button
                  type="button"
                  onClick={onStartEditing}
                  className="font-semibold text-indigo-700 hover:text-indigo-800 underline underline-offset-2 cursor-pointer"
                >
                  Редактировать
                </button>
              </div>
            )}
          </header>

          {/* О себе */}
          {resume.summary.trim() && (
            <section className="space-y-2">
              <h6 className="border-b border-slate-100 pb-1.5 text-xs font-bold tracking-wider text-indigo-800 uppercase">
                О себе
              </h6>
              <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                {resume.summary.trim()}
              </p>
            </section>
          )}

          {/* Навыки */}
          {nonEmptySkills.length > 0 && (
            <section className="space-y-2.5">
              <h6 className="border-b border-slate-100 pb-1.5 text-xs font-bold tracking-wider text-indigo-800 uppercase">
                Навыки
              </h6>
              <ul className="space-y-1.5 text-sm leading-relaxed text-slate-700">
                {nonEmptySkills.map((group, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-indigo-500" />
                    <div className="min-w-0">
                      {group.group ? (
                        <>
                          <span className="font-semibold text-slate-900">{group.group}: </span>
                          <span>{group.items.join(', ')}</span>
                        </>
                      ) : (
                        <span>{group.items.join(', ')}</span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Опыт работы */}
          {nonEmptyExperience.length > 0 && (
            <section className="space-y-3.5">
              <h6 className="border-b border-slate-100 pb-1.5 text-xs font-bold tracking-wider text-indigo-800 uppercase">
                Опыт работы
              </h6>
              <div className="space-y-4">
                {nonEmptyExperience.map((exp, idx) => (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900">
                          {exp.position.trim() || 'Должность'}
                          {exp.company.trim() ? ` — ${exp.company.trim()}` : ''}
                        </p>
                      </div>
                      {(exp.location.trim() || exp.period.trim()) && (
                        <p className="text-xs font-medium text-slate-500 shrink-0">
                          {[exp.location.trim(), exp.period.trim()].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </div>
                    {exp.bullets.filter((b) => b.trim()).length > 0 && (
                      <ul className="space-y-1 text-sm leading-relaxed text-slate-700">
                        {exp.bullets
                          .filter((b) => b.trim())
                          .map((bullet, bIdx) => (
                            <li key={bIdx} className="flex items-start gap-2">
                              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                              <span>{bullet.trim()}</span>
                            </li>
                          ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Образование */}
          {nonEmptyEducation.length > 0 && (
            <section className="space-y-3">
              <h6 className="border-b border-slate-100 pb-1.5 text-xs font-bold tracking-wider text-indigo-800 uppercase">
                Образование
              </h6>
              <div className="space-y-3">
                {nonEmptyEducation.map((ed, idx) => (
                  <div key={idx} className="space-y-0.5">
                    <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
                      <p className="text-sm font-bold text-slate-900">
                        {ed.institution.trim()}
                        {ed.degree.trim() ? ` — ${ed.degree.trim()}` : ''}
                      </p>
                      {ed.years.trim() && (
                        <span className="text-xs font-medium text-slate-500 shrink-0">
                          {ed.years.trim()}
                        </span>
                      )}
                    </div>
                    {ed.details.trim() && (
                      <p className="text-sm leading-relaxed text-slate-600">{ed.details.trim()}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Языки */}
          {nonEmptyLanguages.length > 0 && (
            <section className="space-y-2">
              <h6 className="border-b border-slate-100 pb-1.5 text-xs font-bold tracking-wider text-indigo-800 uppercase">
                Языки
              </h6>
              <ul className="space-y-1 text-sm text-slate-700">
                {nonEmptyLanguages.map((lang, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-indigo-500" />
                    <span>
                      <span className="font-semibold text-slate-900">{lang.language.trim()}</span>
                      {lang.level.trim() ? ` — ${lang.level.trim()}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Дополнительно */}
          {nonEmptyAdditional.length > 0 && (
            <section className="space-y-2">
              <h6 className="border-b border-slate-100 pb-1.5 text-xs font-bold tracking-wider text-indigo-800 uppercase">
                Дополнительно
              </h6>
              <ul className="space-y-1.5 text-sm leading-relaxed text-slate-700">
                {nonEmptyAdditional.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>
      ) : (
        <div className="space-y-6">
          {/* Редактирование шапки и контактов */}
          <div className="space-y-3 border-b border-slate-200 pb-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Имя и фамилия
                </label>
                <input
                  type="text"
                  value={resume.fullName}
                  onChange={(e) => onChange({ ...resume, fullName: e.target.value })}
                  placeholder="Иван Иванов"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Желаемая должность
                </label>
                <input
                  type="text"
                  value={resume.desiredPosition}
                  onChange={(e) => onChange({ ...resume, desiredPosition: e.target.value })}
                  placeholder="Например, Junior Python-разработчик"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {showMissingContactsHint && (
              <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
                <Info className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                <span>Добавьте контакты вручную</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Город</label>
                <input
                  type="text"
                  value={resume.contacts.city}
                  onChange={(e) => updateContacts({ city: e.target.value })}
                  placeholder="Алматы"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Переезд / удалёнка
                </label>
                <input
                  type="text"
                  value={resume.contacts.relocationOrRemote}
                  onChange={(e) => updateContacts({ relocationOrRemote: e.target.value })}
                  placeholder="Готов к удалённой работе / гибрид"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Телефон</label>
                <input
                  type="text"
                  value={resume.contacts.phone}
                  onChange={(e) => updateContacts({ phone: e.target.value })}
                  placeholder="+7 (777) 000-00-00"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Email</label>
                <input
                  type="email"
                  value={resume.contacts.email}
                  onChange={(e) => updateContacts({ email: e.target.value })}
                  placeholder="name@example.com"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600">Ссылки / портфолио</span>
                <button
                  type="button"
                  onClick={() => updateContacts({ links: [...resume.contacts.links, ''] })}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-800 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Добавить ссылку</span>
                </button>
              </div>
              {resume.contacts.links.map((link, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={link}
                    onChange={(e) => {
                      const next = [...resume.contacts.links];
                      next[idx] = e.target.value;
                      updateContacts({ links: next });
                    }}
                    placeholder="https://github.com/username или Telegram"
                    className={INPUT_CLASS}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      updateContacts({
                        links: resume.contacts.links.filter((_, i) => i !== idx),
                      });
                    }}
                    aria-label="Удалить ссылку"
                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Редактирование О себе */}
          <div className="space-y-2">
            <label className="block text-xs font-bold tracking-wider text-indigo-800 uppercase">
              О себе
            </label>
            <textarea
              value={resume.summary}
              onChange={(e) => onChange({ ...resume, summary: e.target.value })}
              rows={3}
              placeholder="Кратко о вашем профиле, ключевых навыках и цели..."
              className={INPUT_CLASS}
            />
          </div>

          {/* Редактирование Навыки */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold tracking-wider text-indigo-800 uppercase">
                Навыки
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...resume,
                    skills: [...resume.skills, { group: '', items: [''] }],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-800 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Добавить группу</span>
              </button>
            </div>

            {resume.skills.map((group, gIdx) => (
              <div
                key={gIdx}
                className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/50 p-3.5"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={group.group}
                    onChange={(e) => {
                      const next = [...resume.skills];
                      next[gIdx] = { ...group, group: e.target.value };
                      onChange({ ...resume, skills: next });
                    }}
                    placeholder="Название группы (например, Инструменты)"
                    className={INPUT_CLASS}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...resume,
                        skills: resume.skills.filter((_, i) => i !== gIdx),
                      })
                    }
                    aria-label="Удалить группу навыков"
                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-1.5 pl-1">
                  {group.items.map((item, iIdx) => (
                    <div key={iIdx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={item}
                        onChange={(e) => {
                          const nextItems = [...group.items];
                          nextItems[iIdx] = e.target.value;
                          const next = [...resume.skills];
                          next[gIdx] = { ...group, items: nextItems };
                          onChange({ ...resume, skills: next });
                        }}
                        placeholder="Навык"
                        className={INPUT_CLASS}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const nextItems = group.items.filter((_, i) => i !== iIdx);
                          const next = [...resume.skills];
                          next[gIdx] = { ...group, items: nextItems };
                          onChange({ ...resume, skills: next });
                        }}
                        aria-label="Удалить навык"
                        className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...resume.skills];
                      next[gIdx] = { ...group, items: [...group.items, ''] };
                      onChange({ ...resume, skills: next });
                    }}
                    className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-indigo-700 hover:text-indigo-800 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Добавить навык</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Редактирование Опыт работы */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold tracking-wider text-indigo-800 uppercase">
                Опыт работы
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...resume,
                    experience: [
                      ...resume.experience,
                      { position: '', company: '', location: '', period: '', bullets: [''] },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-800 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Добавить место работы / практику</span>
              </button>
            </div>

            {resume.experience.map((exp, eIdx) => (
              <div
                key={eIdx}
                className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/50 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-500">Запись #{eIdx + 1}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...resume,
                        experience: resume.experience.filter((_, i) => i !== eIdx),
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Удалить</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={exp.position}
                    onChange={(e) => {
                      const next = [...resume.experience];
                      next[eIdx] = { ...exp, position: e.target.value };
                      onChange({ ...resume, experience: next });
                    }}
                    placeholder="Должность"
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    value={exp.company}
                    onChange={(e) => {
                      const next = [...resume.experience];
                      next[eIdx] = { ...exp, company: e.target.value };
                      onChange({ ...resume, experience: next });
                    }}
                    placeholder="Компания / организация"
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    value={exp.location}
                    onChange={(e) => {
                      const next = [...resume.experience];
                      next[eIdx] = { ...exp, location: e.target.value };
                      onChange({ ...resume, experience: next });
                    }}
                    placeholder="Город"
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    value={exp.period}
                    onChange={(e) => {
                      const next = [...resume.experience];
                      next[eIdx] = { ...exp, period: e.target.value };
                      onChange({ ...resume, experience: next });
                    }}
                    placeholder="Период (например, июнь 2025 — август 2025)"
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-600">
                    Достижения и задачи (действие + результат)
                  </span>
                  {exp.bullets.map((bullet, bIdx) => (
                    <div key={bIdx} className="flex items-start gap-2">
                      <textarea
                        value={bullet}
                        rows={2}
                        onChange={(e) => {
                          const nextBullets = [...exp.bullets];
                          nextBullets[bIdx] = e.target.value;
                          const next = [...resume.experience];
                          next[eIdx] = { ...exp, bullets: nextBullets };
                          onChange({ ...resume, experience: next });
                        }}
                        placeholder="Разработал / провёл / оптимизировал..."
                        className={INPUT_CLASS}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const nextBullets = exp.bullets.filter((_, i) => i !== bIdx);
                          const next = [...resume.experience];
                          next[eIdx] = { ...exp, bullets: nextBullets };
                          onChange({ ...resume, experience: next });
                        }}
                        aria-label="Удалить пункт опыта"
                        className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...resume.experience];
                      next[eIdx] = { ...exp, bullets: [...exp.bullets, ''] };
                      onChange({ ...resume, experience: next });
                    }}
                    className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-indigo-700 hover:text-indigo-800 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Добавить пункт</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Редактирование Образование */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold tracking-wider text-indigo-800 uppercase">
                Образование
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...resume,
                    education: [
                      ...resume.education,
                      { institution: '', degree: '', years: '', details: '' },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-800 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Добавить образование</span>
              </button>
            </div>

            {resume.education.map((ed, idx) => (
              <div
                key={idx}
                className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/50 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-500">Запись #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...resume,
                        education: resume.education.filter((_, i) => i !== idx),
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Удалить</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={ed.institution}
                    onChange={(e) => {
                      const next = [...resume.education];
                      next[idx] = { ...ed, institution: e.target.value };
                      onChange({ ...resume, education: next });
                    }}
                    placeholder="Учебное заведение"
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    value={ed.degree}
                    onChange={(e) => {
                      const next = [...resume.education];
                      next[idx] = { ...ed, degree: e.target.value };
                      onChange({ ...resume, education: next });
                    }}
                    placeholder="Специальность / степень"
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    value={ed.years}
                    onChange={(e) => {
                      const next = [...resume.education];
                      next[idx] = { ...ed, years: e.target.value };
                      onChange({ ...resume, education: next });
                    }}
                    placeholder="Годы (например, 2022–2026)"
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    value={ed.details}
                    onChange={(e) => {
                      const next = [...resume.education];
                      next[idx] = { ...ed, details: e.target.value };
                      onChange({ ...resume, education: next });
                    }}
                    placeholder="Детали (факультет, дипломная тема)"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Редактирование Языки */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold tracking-wider text-indigo-800 uppercase">
                Языки
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...resume,
                    languages: [...resume.languages, { language: '', level: '' }],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-800 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Добавить язык</span>
              </button>
            </div>

            {resume.languages.map((lang, idx) => (
              <div key={idx} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  type="text"
                  value={lang.language}
                  onChange={(e) => {
                    const next = [...resume.languages];
                    next[idx] = { ...lang, language: e.target.value };
                    onChange({ ...resume, languages: next });
                  }}
                  placeholder="Язык (например, Английский)"
                  className={INPUT_CLASS}
                />
                <input
                  type="text"
                  value={lang.level}
                  onChange={(e) => {
                    const next = [...resume.languages];
                    next[idx] = { ...lang, level: e.target.value };
                    onChange({ ...resume, languages: next });
                  }}
                  placeholder="Уровень (например, B1)"
                  className={INPUT_CLASS}
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...resume,
                      languages: resume.languages.filter((_, i) => i !== idx),
                    })
                  }
                  aria-label="Удалить язык"
                  className="self-end rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 sm:self-auto cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Редактирование Дополнительно */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold tracking-wider text-indigo-800 uppercase">
                Дополнительно (проекты, сертификаты, награды)
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...resume,
                    additional: [...resume.additional, ''],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-800 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Добавить пункт</span>
              </button>
            </div>

            {resume.additional.map((item, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <textarea
                  value={item}
                  rows={2}
                  onChange={(e) => {
                    const next = [...resume.additional];
                    next[idx] = e.target.value;
                    onChange({ ...resume, additional: next });
                  }}
                  placeholder="Учебный проект, сертификат, конкурс или достижение..."
                  className={INPUT_CLASS}
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...resume,
                      additional: resume.additional.filter((_, i) => i !== idx),
                    })
                  }
                  aria-label="Удалить пункт"
                  className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
