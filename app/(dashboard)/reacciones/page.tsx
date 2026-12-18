'use client';

import { EmptyState } from '@/components/common/EmptyState';
import { SectionCard } from '@/components/common/SectionCard';
import { StatsCard } from '@/components/dashboard/StatsCard';
import { Header } from '@/components/layout/Header';
import type { ReactionStats } from '@/lib/api/admin';
import { useReactionStats } from '@/lib/hooks/useReactionStats';
import { reactionEmoji, reactionLabel, reactionOrder } from '@/lib/reactions';
import { cn } from '@/lib/utils/cn';
import { formatDate } from '@/lib/utils/dates';
import { Heart, MessageSquare, RefreshCw, Smile, Users } from 'lucide-react';
import { useMemo, useState } from 'react';

const PERIODS = [
  { days: 7, label: '7 días' },
  { days: 30, label: '30 días' },
  { days: 90, label: '90 días' },
  { days: 0, label: 'Todo' },
] as const;

const AR_TIMEZONE = 'America/Argentina/Buenos_Aires';

/** El error de la Edge Function llega como JSON crudo: mostrar sólo su mensaje. */
function readableError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string } };
    return parsed?.error?.message ?? raw;
  } catch {
    return raw;
  }
}

/** Hoy en Argentina, como YYYY-MM-DD. */
function todayInArgentina(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: AR_TIMEZONE }).format(new Date());
}

function addDays(day: string, amount: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

/** Un valor por día del período, con cero en los días sin reacciones. */
function fillDays(stats: ReactionStats, days: number): Array<{ day: string; total: number }> {
  const today = todayInArgentina();
  const totals = new Map(stats.by_day.map((row) => [row.day, row.total]));
  const first = days > 0 ? addDays(today, -(days - 1)) : (stats.by_day[0]?.day ?? today);
  const result: Array<{ day: string; total: number }> = [];
  for (let day = first; day <= today && result.length < 3660; day = addDays(day, 1)) {
    result.push({ day, total: totals.get(day) ?? 0 });
  }
  return result;
}

function shortDay(day: string): string {
  return formatDate(`${day}T12:00:00`, 'dd/MM');
}

function percent(part: number, whole: number): string {
  if (!whole) return '—';
  return `${Math.round((part / whole) * 100)}%`;
}

export default function ReaccionesPage() {
  const [days, setDays] = useState<number>(30);
  const { data: stats, isLoading, isFetching, error, refetch } = useReactionStats(days);

  const daily = useMemo(() => (stats ? fillDays(stats, days) : []), [stats, days]);
  const dailyMax = Math.max(1, ...daily.map((row) => row.total));
  const reactionMax = Math.max(1, ...(stats?.by_reaction.map((row) => row.total) ?? []));
  const favorite = stats?.by_reaction
    .slice()
    .sort((a, b) => b.total - a.total || reactionOrder(a.reaction) - reactionOrder(b.reaction))[0];
  const isEmpty = !!stats && stats.total === 0;

  return (
    <>
      <Header
        title="Reacciones"
        subtitle="Cómo reacciona la gente a las respuestas del muro flash"
        breadcrumbs={[{ label: 'Inicio', href: '/' }, { label: 'Reacciones' }]}
      />

      <div className="p-4 sm:p-6 lg:p-8 space-y-6 lg:space-y-8 max-w-[2000px] mx-auto">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Período">
            {PERIODS.map((period) => (
              <button
                key={period.days}
                type="button"
                onClick={() => setDays(period.days)}
                aria-pressed={days === period.days}
                className={cn(
                  'px-3 py-1.5 rounded-lg border text-sm transition',
                  days === period.days
                    ? 'bg-purple-500/20 border-purple-400/60 text-white'
                    : 'bg-slate-800/50 border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800',
                )}
              >
                {period.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 bg-slate-800/50 hover:bg-slate-800 border border-slate-700 rounded-lg text-slate-300 hover:text-white transition disabled:opacity-50"
          >
            <RefreshCw className={cn('w-4 h-4', isFetching && 'animate-spin')} />
            <span className="text-sm">Actualizar</span>
          </button>
        </div>

        {error ? (
          <SectionCard>
            <EmptyState icon={Smile} title="No se pudo cargar el resumen" description={readableError(error)} />
          </SectionCard>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
              <StatsCard
                title="Reacciones"
                value={isLoading ? '...' : String(stats?.total ?? 0)}
                icon={<Heart className="w-6 h-6 text-pink-400" />}
                isLoading={isLoading}
              />
              <StatsCard
                title="Personas"
                value={isLoading ? '...' : String(stats?.people ?? 0)}
                subtitle="Clientas distintas que reaccionaron"
                icon={<Users className="w-6 h-6 text-purple-400" />}
                isLoading={isLoading}
              />
              <StatsCard
                title="Con reacción"
                value={isLoading ? '...' : percent(stats?.answers_published_reacted ?? 0, stats?.answers_published ?? 0)}
                subtitle={
                  stats
                    ? `${stats.answers_published_reacted} de ${stats.answers_published} respuestas publicadas en el período`
                    : undefined
                }
                icon={<MessageSquare className="w-6 h-6 text-amber-400" />}
                isLoading={isLoading}
              />
              <StatsCard
                title="Emoji más usado"
                value={isLoading ? '...' : favorite ? `${reactionEmoji(favorite.reaction)} ${favorite.total}` : '—'}
                subtitle={favorite ? reactionLabel(favorite.reaction) : undefined}
                icon={<Smile className="w-6 h-6 text-green-400" />}
                isLoading={isLoading}
              />
            </div>

            {isEmpty ? (
              <SectionCard>
                <EmptyState
                  icon={Smile}
                  title="Todavía no hay reacciones en este período"
                  description="Aparecen cuando una clienta con cuenta reacciona a una respuesta del muro flash, desde la app o desde la web."
                />
              </SectionCard>
            ) : stats ? (
              <>
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  <SectionCard>
                    <h2 className="text-lg font-semibold text-white mb-4">Por emoji</h2>
                    <ul className="space-y-3">
                      {stats.by_reaction.map((row) => (
                        <li key={row.reaction} className="flex items-center gap-3">
                          <span className="text-2xl w-8 text-center" aria-hidden>
                            {reactionEmoji(row.reaction)}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between text-sm mb-1">
                              <span className="text-slate-300">{reactionLabel(row.reaction)}</span>
                              <span className="text-white font-semibold tabular-nums">{row.total}</span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-purple-500 to-pink-400"
                                style={{ width: `${(row.total / reactionMax) * 100}%` }}
                              />
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </SectionCard>

                  <SectionCard>
                    <h2 className="text-lg font-semibold text-white mb-1">Por día</h2>
                    <p className="text-xs text-slate-500 mb-4">Hora de Argentina</p>
                    <div className="flex items-end gap-[2px] h-40" role="img" aria-label="Reacciones por día">
                      {daily.map((row) => (
                        <div
                          key={row.day}
                          title={`${formatDate(`${row.day}T12:00:00`)}: ${row.total}`}
                          className="flex-1 min-w-[2px] rounded-t bg-purple-500/80 hover:bg-pink-400 transition-colors"
                          style={{ height: `${row.total === 0 ? 1 : Math.max(4, (row.total / dailyMax) * 100)}%`, opacity: row.total === 0 ? 0.25 : 1 }}
                        />
                      ))}
                    </div>
                    {daily.length > 0 ? (
                      <div className="flex justify-between text-xs text-slate-500 mt-2 tabular-nums">
                        <span>{shortDay(daily[0].day)}</span>
                        <span>{shortDay(daily[daily.length - 1].day)}</span>
                      </div>
                    ) : null}
                  </SectionCard>
                </div>

                <SectionCard padding="none">
                  <div className="p-6 pb-3">
                    <h2 className="text-lg font-semibold text-white">Por tarotista</h2>
                    <p className="text-xs text-slate-500 mt-1">Reacciones que recibieron sus respuestas en el período</p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-slate-400 border-b border-slate-800">
                          <th className="px-6 py-3 font-medium">Tarotista</th>
                          <th className="px-6 py-3 font-medium text-right">Reacciones</th>
                          <th className="px-6 py-3 font-medium text-right">Respuestas con reacción</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.by_reader.map((row) => (
                          <tr key={row.reader_id ?? 'sin-tarotista'} className="border-b border-slate-800/60 last:border-0">
                            <td className="px-6 py-3 text-white">{row.display_name ?? 'Tarotista eliminada'}</td>
                            <td className="px-6 py-3 text-right text-white font-semibold tabular-nums">{row.total}</td>
                            <td className="px-6 py-3 text-right text-slate-300 tabular-nums">{row.answers}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </SectionCard>

                <SectionCard>
                  <h2 className="text-lg font-semibold text-white mb-4">Respuestas con más reacciones</h2>
                  <ol className="space-y-4">
                    {stats.top_answers.map((row, index) => (
                      <li key={row.answer_id} className="flex gap-4 p-4 rounded-lg bg-slate-800/30 border border-slate-800">
                        <span className="text-slate-500 font-semibold tabular-nums w-5 shrink-0">{index + 1}</span>
                        <div className="flex-1 min-w-0 space-y-2">
                          <p className="text-slate-200 text-sm break-words">
                            {row.question?.trim() ? (
                              // La función SQL corta el texto en 160 caracteres.
                              `“${row.question}${row.question.length >= 160 ? '…' : ''}”`
                            ) : (
                              <span className="italic text-slate-500">Pregunta sin texto</span>
                            )}
                          </p>
                          <p className="text-xs text-slate-400">
                            Respondió {row.reader_name ?? 'una tarotista eliminada'} · {formatDate(row.answered_at)}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {Object.entries(row.by_reaction)
                              .sort((a, b) => b[1] - a[1] || reactionOrder(a[0]) - reactionOrder(b[0]))
                              .map(([reaction, total]) => (
                                <span
                                  key={reaction}
                                  title={reactionLabel(reaction)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-900/60 border border-slate-700 text-xs text-slate-200 tabular-nums"
                                >
                                  <span aria-hidden>{reactionEmoji(reaction)}</span>
                                  {total}
                                </span>
                              ))}
                          </div>
                        </div>
                        <span className="text-white font-semibold tabular-nums shrink-0">{row.total}</span>
                      </li>
                    ))}
                  </ol>
                </SectionCard>
              </>
            ) : null}
          </>
        )}
      </div>
    </>
  );
}
