import type { Metadata } from 'next';
import Link from 'next/link';

import {
    Award, CalendarDays, CheckLine, Flame, Route, ScrollText, Sparkles, Star, Target, UserRoundCheck,
} from 'lucide-react';

import AttendanceChart from '#/components/AttendanceChart/AttendanceChart';
import { Button } from '#/components/Button/Button';
import ContributionCalendar from '#/components/ContributionCalendar/ContributionCalendar';
import StatsHeader from '#/components/Header/StatsHeader';
import StatCard from '#/components/StatCard/StatCard';
import XpChart from '#/components/XpChart/XpChart';
import XpDailyChart from '#/components/XpDailyChart/XpDailyChart';
import { certificatePath } from '#/utils/certificate';
import { todayInSaoPaulo } from '#/utils/dates';
import { editionQuery } from '#/utils/enrollment';
import { getMyProgress } from '#/utils/progressData';
import { isSkeletonPreview } from '#/utils/skeletonPreview';

import ProgressLoading from './loading';

import styles from './page.module.scss';

export const metadata: Metadata = {
    title: 'Progresso',
};

const statusLabel: Record<string, string> = {
    presente: 'Presente',
    falta: 'Falta',
    justificada: 'Justificada',
};

const dayCount = (count: number) => `${count} ${count === 1 ? 'dia' : 'dias'}`;

const attemptCount = (count: number) =>
    count ? `${count} ${count === 1 ? 'tentativa' : 'tentativas'}` : 'Nenhuma tentativa';

const formatDate = (date: string) =>
    new Date(`${date}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

interface ProgressPageProps {
    // opens one specific trail; without it, the active one
    searchParams: Promise<{ edition?: string | string[] }>;
}

export default async function ProgressPage({ searchParams }: ProgressPageProps) {
    // demo mode with the data turned off
    if (await isSkeletonPreview()) return <ProgressLoading/>;

    const { edition } = await searchParams;
    const data = await getMyProgress(typeof edition === 'string' ? edition : undefined);

    if (!data) {
        return (
            <>
                <StatsHeader/>

                <main className='main-tabs' aria-label='Meu progresso'>
                    <h1 className='sr-only'>Progresso</h1>

                    <div className={styles.noTrail}>
                        <p>Seu progresso aparece aqui quando você entrar em uma trilha.</p>
                        <Button href='/trail' variant='brand' icon={Route} fullWidth>Ir para a trilha</Button>
                    </div>
                </main>
            </>
        );
    }

    const { attendance, reflections } = data;
    const activeTrail = data.trails.find((trail) => trail.editionId === data.editionId)?.status === 'active';

    return (
        <>
            <StatsHeader/>

            <main className='main-tabs' aria-label='Meu progresso'>
                <h1 className='sr-only'>Progresso</h1>

                {data.trails.length > 1 && (
                    <nav className={styles.trails} aria-label='Escolher trilha'>
                        {data.trails.map((trail) => (
                            <Link
                                key={trail.editionId}
                                href={`/progress${editionQuery(trail.editionId)}`}
                                aria-current={trail.editionId === data.editionId ? 'page' : undefined}
                            >
                                {trail.name}
                            </Link>
                        ))}
                    </nav>
                )}

                <section className={styles.section} aria-labelledby='summary-title'>
                    <h2 id='summary-title'><ScrollText aria-hidden='true'/>Resumo</h2>

                    <div className={styles.squares}>
                        <StatCard square tone='xp' icon={Sparkles} label='XP total' value={data.xpAllTrails}/>
                        <StatCard square tone='xp' icon={Sparkles} label='XP da trilha' value={data.xpTrail}/>
                        <StatCard
                            square
                            tone='streak'
                            icon={Flame}
                            label='Dias de ofensiva'
                            value={data.streak ? dayCount(data.streak) : 'Sem ofensiva'}
                        />
                        <StatCard
                            square
                            tone='streak'
                            icon={Flame}
                            label='Recorde de ofensiva'
                            value={data.streakRecord ? dayCount(data.streakRecord) : 'Sem recorde'}
                        />
                        <StatCard
                            square
                            icon={UserRoundCheck}
                            label='Presença'
                            value={attendance.rate === null ? 'Sem registros' : `${attendance.rate}%`}
                        />
                        <StatCard
                            square
                            tone='gold'
                            icon={Route}
                            label='Atividades dominadas'
                            value={data.masteredRate === null ? 'Sem atividades' : `${data.masteredRate}%`}
                        />
                        <StatCard
                            square
                            tone='danger'
                            icon={Target}
                            label='Acertos'
                            value={data.accuracy === null ? 'Sem respostas' : `${data.accuracy}%`}
                        />
                        <StatCard
                            square
                            icon={Star}
                            label='Média das avaliações'
                            value={reflections.average === null
                                ? 'Sem avaliações'
                                : `${reflections.average.toLocaleString('pt-BR')} de 5`}
                        />
                    </div>
                </section>

                <section className={styles.section} aria-labelledby='xp-title'>
                    <h2 id='xp-title'><Sparkles aria-hidden='true'/>XP ao longo da trilha</h2>

                    {data.xpSeries.length ? (
                        <>
                            <h3>Acumulado</h3>
                            <XpChart data={data.xpSeries}/>

                            <h3>Por dia</h3>
                            <XpDailyChart data={data.xpDaily}/>
                        </>
                    ) : (
                        <p className={styles.empty}>Você ainda não ganhou XP nesta trilha.</p>
                    )}
                </section>

                <section className={styles.section} aria-labelledby='calendar-title'>
                    <h2 id='calendar-title'><CalendarDays aria-hidden='true'/>Dias com atividade</h2>

                    <ContributionCalendar days={data.days} today={todayInSaoPaulo()}/>
                </section>

                <section className={styles.section} aria-labelledby='attendance-title'>
                    <h2 id='attendance-title'>
                        <CheckLine className={styles.check} aria-hidden='true'/>Presença nos encontros
                    </h2>

                    {attendance.registered ? (
                        <>
                            <AttendanceChart
                                present={attendance.present}
                                absent={attendance.absent}
                                justified={attendance.justified}
                                rate={attendance.rate!}
                            />

                            <ul className={styles.recent} aria-label='Últimos encontros'>
                                {data.recent.map((item) => (
                                    <li key={`${item.date}-${item.title}`}>
                                        <span>{item.title}</span>
                                        <span>{formatDate(item.date)} · {statusLabel[item.status] ?? item.status}</span>
                                    </li>
                                ))}
                            </ul>
                        </>
                    ) : (
                        <p className={styles.empty}>Nenhum encontro registrado ainda.</p>
                    )}
                </section>

                <section className={styles.section} aria-labelledby='activities-title'>
                    <h2 id='activities-title'><Route aria-hidden='true'/>Suas atividades</h2>

                    {data.activities.length ? (
                        <ul className={styles.activities}>
                            {data.activities.map((activity) => {
                                const done = activity.status === 'completed' || activity.status === 'gold';

                                return (
                                    <li key={activity.id}>
                                        <h3>{activity.title}</h3>

                                        {activity.status === 'gold' && (
                                            <span className={styles.gold}>
                                                <Star aria-hidden='true'/>Dominada
                                            </span>
                                        )}

                                        <p>
                                            {activity.best
                                                ? `Melhor resultado: ${activity.best.correct} de ${activity.best.total}`
                                                    + ` · ${activity.xp} XP`
                                                : 'Ainda não feita'}
                                        </p>
                                        <p>{attemptCount(activity.attempts)}</p>

                                        {done ? (
                                            <Link
                                                href={`/practice/${activity.id}`}
                                                aria-label={`Praticar ${activity.title}`}
                                            >
                                                Praticar
                                            </Link>
                                        ) : activity.status === 'locked' ? (
                                            <p>Bloqueada</p>
                                        ) : activeTrail && (
                                            // the activity page only opens activities of the active trail
                                            <Link
                                                href={`/trail/${activity.id}`}
                                                aria-label={`Fazer atividade: ${activity.title}`}
                                            >
                                                Fazer atividade
                                            </Link>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    ) : (
                        <p className={styles.empty}>Esta trilha ainda não tem atividades.</p>
                    )}
                </section>

                <section className={styles.section} aria-labelledby='certificate-title'>
                    <h2 id='certificate-title'><Award aria-hidden='true'/>Certificado</h2>

                    {data.certificateCode ? (
                        <Button href={certificatePath(data.certificateCode)} variant='brand' icon={Award} fullWidth>
                            Ver certificado
                        </Button>
                    ) : (
                        <p className={styles.empty}>
                            {data.certificate
                                ? 'Aguardando a assinatura da sua mentora'
                                : 'Conclua a trilha e escreva sua reflexão para pedir o certificado.'}
                        </p>
                    )}
                </section>
            </main>
        </>
    );
}