import { motion } from 'framer-motion'
import {
  AlertTriangle,
  Binary,
  CheckCircle2,
  Cpu,
  GitBranch,
  Search,
  X,
} from 'lucide-react'
import type {
  ClassicXRayTrace,
  DetectiveAnswerChoice,
  DetectiveXRayTrace,
} from '../types/game'
import { playClick } from '../utils/sound'
import { useEscapeKey } from '../utils/useEscapeKey'

interface XRayModalProps {
  mode: 'classic' | 'detective'
  itemName: string
  classicTrace?: ClassicXRayTrace | null
  detectiveTrace?: DetectiveXRayTrace | null
  onClose: () => void
}

const ANSWER_META: Record<
  DetectiveAnswerChoice,
  { label: string; badgeClass: string }
> = {
  yes: {
    label: 'Да',
    badgeClass:
      'border-[#047857]/40 bg-[#ECFDF5] text-[#047857] dark:border-emerald-500/40 dark:bg-[#182B27] dark:text-emerald-300',
  },
  no: {
    label: 'Нет',
    badgeClass:
      'border-[#BE123C]/40 bg-[#FFF1F2] text-[#BE123C] dark:border-rose-500/40 dark:bg-[#3A2229] dark:text-rose-200',
  },
  unknown: {
    label: 'Не знаю',
    badgeClass:
      'border-[#B45309]/40 bg-[#FEF3C7] text-[#92400E] dark:border-amber-500/40 dark:bg-[#3A3122] dark:text-amber-300',
  },
}

export function XRayModal({
  mode,
  itemName,
  classicTrace,
  detectiveTrace,
  onClose,
}: XRayModalProps) {
  useEscapeKey(onClose)
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E2430]/55 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 8 }}
        transition={{ duration: 0.2 }}
        onClick={(event) => event.stopPropagation()}
        className="tactile-card flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#1E2430]/15 bg-[#FFF8EE] px-6 py-4 dark:border-[#353A4E] dark:bg-[#1C1F2B]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#1E2430] bg-[#0EA5E9] text-white shadow-[0_2px_0_rgba(30,36,48,0.2)]">
              {mode === 'classic' ? (
                <Binary className="h-5 w-5" />
              ) : (
                <GitBranch className="h-5 w-5" />
              )}
            </div>
            <div>
              <span className="font-heading block text-xs font-extrabold tracking-wider text-[#0369A1] uppercase dark:text-sky-300">
                Разбор алгоритма дедукции
              </span>
              <h3 className="font-heading text-lg font-extrabold text-[#1E2430] sm:text-xl dark:text-[#F8F5EE]">
                Как Шерлок вычислил «{itemName}»
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playClick()
              onClose()
            }}
            aria-label="Закрыть X-Ray разбор"
            className="tactile-btn-base tactile-btn-neutral flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto p-6">
          {mode === 'classic' && classicTrace && (
            <>
              <div className="rounded-2xl border-2 border-[#1E2430]/12 bg-[#FFF8EE] p-4 dark:border-[#353A4E] dark:bg-[#1C1F2B]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-heading text-xs font-extrabold tracking-wider text-[#5A6275] uppercase dark:text-[#A6ADC2]">
                    5 двоичных битов (веса 16 · 8 · 4 · 2 · 1)
                  </span>
                  <span className="font-heading rounded-lg border-2 border-[#0369A1]/40 bg-[#E0F2FE] px-2.5 py-0.5 text-xs font-extrabold text-[#0369A1] dark:border-sky-500/40 dark:bg-[#1B2B3A] dark:text-sky-300">
                    Код: {classicTrace.binary_representation}₂
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-5 gap-2 sm:gap-3">
                  {classicTrace.cards.map((card, idx) => (
                    <motion.div
                      key={card.card_index}
                      initial={{ opacity: 0, y: 10, scale: 0.92 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ delay: idx * 0.08, duration: 0.24 }}
                      className={`flex flex-col items-center rounded-2xl border-2 p-2.5 text-center sm:p-3 ${
                        card.answer
                          ? 'border-[#047857] bg-[#10B981] text-white shadow-[0_4px_0_#047857]'
                          : 'border-[#1E2430]/15 bg-white text-[#5A6275] dark:border-[#353A4E] dark:bg-[#232634] dark:text-[#A6ADC2]'
                      }`}
                    >
                      <span className="font-heading text-xs font-extrabold tracking-wide uppercase opacity-90">
                        Карта #{card.card_index}
                      </span>
                      <span className="font-heading mt-1 text-2xl font-extrabold sm:text-3xl">
                        {card.answer ? '1' : '0'}
                      </span>
                      <span
                        className={`font-heading mt-1 rounded-md px-1.5 py-0.5 text-xs font-extrabold ${
                          card.answer
                            ? 'bg-white/20 text-white'
                            : 'bg-[#FFF8EE] text-[#5A6275] dark:bg-[#181A22] dark:text-[#A6ADC2]'
                        }`}
                      >
                        вес {card.weight}
                      </span>
                      <span className="mt-1 text-xs font-bold">
                        {card.answer ? `+${card.contributed_value}` : '+0'}
                      </span>
                    </motion.div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border-2 border-[#B45309]/40 bg-[#FEF3C7] p-4 text-center dark:border-[#F59E0B]/40 dark:bg-[#2F291E]">
                <span className="font-heading block text-xs font-extrabold tracking-wider text-[#B45309] uppercase dark:text-[#FBBF24]">
                  Итоговое двоичное уравнение
                </span>
                <p className="font-heading mt-1.5 text-xl font-extrabold tracking-wide text-[#1E2430] sm:text-2xl dark:text-[#F8F5EE]">
                  {classicTrace.formula}
                </p>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border-2 border-[#1E2430]/12 bg-[#FFFDF9] p-4 dark:border-[#353A4E] dark:bg-[#232634]">
                <Cpu className="mt-0.5 h-5 w-5 shrink-0 text-[#FF6B4A]" />
                <p className="text-sm leading-relaxed font-medium text-[#5A6275] dark:text-[#A6ADC2]">
                  Каждая карточка соответствует одному биту числа от 1 до 31 в двоичной системе.
                  Отвечая «Да» или «Нет», вы задали 5-битный код{' '}
                  <strong className="text-[#1E2430] dark:text-[#F8F5EE]">
                    {classicTrace.binary_representation}₂
                  </strong>
                  , который однозначно указывает на объект №
                  <strong className="text-[#1E2430] dark:text-[#F8F5EE]">
                    {classicTrace.target_id}
                  </strong>
                  .
                </p>
              </div>
            </>
          )}

          {mode === 'detective' && detectiveTrace && (
            <>
              <div className="flex items-center justify-between rounded-2xl border-2 border-[#1E2430]/15 bg-[#FFF8EE] px-4 py-3 dark:border-[#353A4E] dark:bg-[#1C1F2B]">
                <div className="flex items-center gap-2.5">
                  <Search className="h-4 w-4 text-[#0369A1] dark:text-sky-300" />
                  <span className="font-heading text-sm font-extrabold text-[#1E2430] dark:text-[#F8F5EE]">
                    Старт расследования
                  </span>
                </div>
                <span className="font-heading rounded-lg border-2 border-[#1E2430]/20 bg-white px-2.5 py-0.5 text-xs font-extrabold text-[#1E2430] dark:border-[#3E445B] dark:bg-[#232634] dark:text-[#F8F5EE]">
                  {detectiveTrace.initial_count} подозреваемых в базе
                </span>
              </div>

              <div className="space-y-3">
                {detectiveTrace.steps.map((step, idx) => {
                  const meta = ANSWER_META[step.answer]
                  const widthPercent = Math.max(
                    4,
                    Math.round((step.candidates_after / detectiveTrace.initial_count) * 100),
                  )
                  return (
                    <motion.div
                      key={step.step_number}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05, duration: 0.2 }}
                      className="rounded-2xl border-2 border-[#1E2430]/15 bg-[#FFFDF9] p-4 dark:border-[#353A4E] dark:bg-[#232634]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <span className="font-heading text-[11px] font-extrabold tracking-wider text-[#5A6275] uppercase dark:text-[#A6ADC2]">
                            Вопрос #{step.step_number}
                          </span>
                          <p className="mt-0.5 text-sm font-bold text-[#1E2430] dark:text-[#F8F5EE]">
                            {step.question_text}
                          </p>
                        </div>
                        <span
                          className={`font-heading shrink-0 rounded-lg border-2 px-2.5 py-0.5 text-xs font-extrabold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>

                      <div className="mt-3">
                        <div className="h-2.5 w-full overflow-hidden rounded-md border border-[#1E2430]/20 bg-[#EFE6D5] dark:border-[#353A4E] dark:bg-[#181A22]">
                          <div
                            className="h-full bg-[#0EA5E9] transition-all"
                            style={{ width: `${widthPercent}%` }}
                          />
                        </div>

                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                          <span className="text-[#1E2430] dark:text-[#F8F5EE]">
                            Кандидаты:{' '}
                            <strong className="font-heading">
                              {step.candidates_before} → {step.candidates_after}
                            </strong>{' '}
                            <span className="text-[#5A6275] dark:text-[#A6ADC2]">
                              (
                              {step.eliminated_count > 0
                                ? `отсеяно −${step.eliminated_count}`
                                : 'без отсева'}
                              )
                            </span>
                          </span>

                          <span className="font-heading rounded-md border border-[#1E2430]/15 bg-[#FFF8EE] px-2 py-0.5 text-[11px] font-bold text-[#0369A1] dark:border-[#353A4E] dark:bg-[#1C1F2B] dark:text-sky-300">
                            Инф. выигрыш: {step.information_gain.toFixed(2)} бит
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  )
                })}
              </div>

              {detectiveTrace.rejected_guesses.length > 0 && (
                <div className="flex items-start gap-2.5 rounded-2xl border-2 border-[#B45309]/40 bg-[#FEF3C7]/70 p-3.5 dark:border-[#F59E0B]/40 dark:bg-[#3A3122]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309] dark:text-[#FBBF24]" />
                  <p className="text-xs leading-relaxed font-semibold text-[#92400E] dark:text-[#FEF3C7]">
                    Отклонённые версии по ходу расследования:{' '}
                    <strong>{detectiveTrace.rejected_guesses.join(', ')}</strong>.
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between rounded-2xl border-2 border-[#047857] bg-[#ECFDF5] px-4 py-3 text-[#047857] dark:border-emerald-500/60 dark:bg-[#182B27] dark:text-emerald-300">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 shrink-0" />
                  <span className="font-heading text-sm font-extrabold">
                    1 / {detectiveTrace.initial_count} — Точное совпадение: «{itemName}»!
                  </span>
                </div>
                <span className="font-heading text-xs font-extrabold">
                  Вопросов: {detectiveTrace.total_questions}
                </span>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}
