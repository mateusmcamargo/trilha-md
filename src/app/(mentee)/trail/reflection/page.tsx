import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { ArrowLeft, Route, Sparkles } from 'lucide-react';

import PageHeader from '#/components/Header/PageHeader';
import { ratingText } from '#/components/RatingInput/ratings';
import ReflectionForm from '#/components/ReflectionForm/ReflectionForm';
import StatCard from '#/components/StatCard/StatCard';
import { formatDate } from '#/utils/dates';
import { getMenteeData } from '#/utils/menteeData';
import { isSkeletonPreview } from '#/utils/skeletonPreview';

import TrailReflectionLoading from './loading';

import styles from './page.module.scss';

export const metadata: Metadata = {
    title: 'Reflexão da trilha',
};

export default async function TrailReflectionPage() {
    // demo mode with the data turned off
    if (await isSkeletonPreview()) return <TrailReflectionLoading/>;

    const { trail, trailItems, trailCompleted, trailReflection, eventReflections, stats } = await getMenteeData();

    // like a locked node: only after the whole trail
    if (!trail || !trailCompleted) redirect('/trail');

    // reminds her of what she did before writing
    const attended = trailItems
        .flatMap((item) => item.branches)
        .filter((branch) => branch.status === 'attended')
        .map((branch) => ({
            ...branch,
            rating: eventReflections.find((row) => row.activity_id === branch.id)?.rating,
        }));

    return (
        <>
            <PageHeader title='Reflexão' action={{ href: '/trail', label: 'Voltar à trilha', icon: ArrowLeft }}/>

            <main className='main-subpage' aria-label='Reflexão da trilha'>
                <section className={styles.section} aria-labelledby='summary-title'>
                    <h2 id='summary-title'>O que você fez</h2>

                    <div className={styles.cards}>
                        <StatCard icon={Route} label='Trilha' value={trail.name}/>
                        <StatCard tone='xp' icon={Sparkles} label='XP da trilha' value={stats.xp}/>
                    </div>

                    <h3>Encontros em que você esteve</h3>

                    {attended.some((event) => event.rating) ? (
                        <ul className={styles.events}>
                            {attended.map((event) => (
                                <li key={event.id}>
                                    <span>{event.title}</span>
                                    <span>
                                        {formatDate(event.startsAt)}
                                        {' · '}{event.rating ? ratingText(event.rating) : 'Sem avaliação'}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className={styles.empty}>Nenhum encontro avaliado.</p>
                    )}
                </section>

                <section className={styles.section} aria-labelledby='reflection-title'>
                    <h2 id='reflection-title'>Sua reflexão</h2>

                    <ReflectionForm kind='trail' initial={trailReflection}/>
                </section>
            </main>
        </>
    );
}