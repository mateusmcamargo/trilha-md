import type { Metadata } from 'next';

import { Award, Flame, Settings, Sparkles, UserRoundCheck, UsersRound } from 'lucide-react';

import CompletedMentees from '#/components/DashboardMentees/CompletedMentees';
import DashboardMentees from '#/components/DashboardMentees/DashboardMentees';
import PageHeader from '#/components/Header/PageHeader';
import StatCard from '#/components/StatCard/StatCard';
import { getCompletedMentees, getDashboardOverview } from '#/utils/dashboardData';
import { isSkeletonPreview } from '#/utils/skeletonPreview';

import DashboardLoading from './loading';

import styles from './page.module.scss';

export const metadata: Metadata = {
    title: 'Painel',
};

export default async function DashboardPage() {
    // demo mode with the data turned off
    if (await isSkeletonPreview()) return <DashboardLoading/>;

    const [{ mentees, xpTotal, averageRate, withoutStreak, toSign }, completed] = await Promise.all([
        getDashboardOverview(),
        getCompletedMentees(),
    ]);

    return (
        <>
            <PageHeader
                title='Painel'
                action={{ href: '/team/settings', label: 'Configurações', icon: Settings }}
            />

            <main className='main-tabs' aria-label='Painel da mentora'>
                <section className={styles.section} aria-labelledby='summary-title'>
                    <h2 id='summary-title'>Resumo</h2>

                    <div className={styles.cards}>
                        <StatCard icon={UsersRound} label='Mentoradas' value={mentees.length}/>
                        <StatCard icon={Sparkles} label='XP somado' value={xpTotal}/>
                        <StatCard
                            icon={UserRoundCheck}
                            label='Presença média'
                            value={averageRate === null ? 'Sem registros' : `${averageRate}%`}
                        />
                        <StatCard icon={Flame} label='Sem ofensiva' value={withoutStreak}/>
                        <StatCard icon={Award} label='Certificados para assinar' value={toSign || 'Nenhum'}/>
                    </div>
                </section>

                <section className={styles.section} aria-labelledby='mentees-title'>
                    <h2 id='mentees-title'>Suas mentoradas</h2>

                    <DashboardMentees mentees={mentees}/>
                </section>

                <section className={styles.section} aria-labelledby='completed-title'>
                    <h2 id='completed-title'>Concluíram a trilha</h2>

                    <CompletedMentees mentees={completed}/>
                </section>
            </main>
        </>
    );
}