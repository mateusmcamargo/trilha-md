import type { Metadata } from 'next';
import Link from 'next/link';

import { ChevronRight, Dumbbell, RotateCcw, Route, Star } from 'lucide-react';

import { Button } from '#/components/Button/Button';
import StatsHeader from '#/components/Header/StatsHeader';
import { getPracticeData, type PracticeActivity } from '#/utils/practiceData';
import { isSkeletonPreview } from '#/utils/skeletonPreview';

import PracticeLoading from './loading';

import styles from './page.module.scss';

export const metadata: Metadata = {
    title: 'Praticar',
};

export default async function PracticePage() {
    // demo mode with the data turned off
    if (await isSkeletonPreview()) return <PracticeLoading/>;

    const { activities, reviewItemIds } = await getPracticeData();
    const reviewCount = reviewItemIds.length;

    // already sorted by trail
    const trails = new Map<string, PracticeActivity[]>();
    activities.forEach((activity) => {
        trails.set(activity.editionId, [...(trails.get(activity.editionId) ?? []), activity]);
    });

    return (
        <>
            <StatsHeader/>

            <main className='main-tabs' aria-label='Prática'>
                <h1 className='sr-only'>Praticar</h1>

                <p className={styles.intro}>Refaça o que já aprendeu, sem perder nem ganhar XP.</p>

                <section className={styles.section} aria-labelledby='review-title'>
                    <h2 id='review-title'><RotateCcw aria-hidden='true'/>Revisar erros</h2>

                    {reviewCount ? (
                        <>
                            <p>{reviewCount} {reviewCount === 1 ? 'item' : 'itens'} para revisar</p>
                            <Button href='/practice/review' variant='brand' icon={RotateCcw} fullWidth>
                                Revisar
                            </Button>
                        </>
                    ) : (
                        <p>Nenhum erro para revisar. Mandou bem!</p>
                    )}
                </section>

                <section className={styles.section} aria-labelledby='activities-title'>
                    <h2 id='activities-title'><Dumbbell aria-hidden='true'/>Praticar uma atividade</h2>

                    {activities.length ? (
                        [...trails].map(([editionId, list]) => (
                            <div key={editionId} className={styles.trail}>
                                <h3>{list[0].trailName}</h3>

                                <ul>
                                    {list.map((activity) => (
                                        <li key={activity.id}>
                                            <Link href={`/practice/${activity.id}`}>
                                                <span className={styles.text}>
                                                    <strong>{activity.title}</strong>
                                                    <span>
                                                        Melhor resultado: {activity.best.correct} de {activity.best.total}
                                                    </span>

                                                    {activity.mastered && (
                                                        <span className={styles.gold}>
                                                            <Star aria-hidden='true'/>Dominada
                                                        </span>
                                                    )}
                                                </span>

                                                <ChevronRight aria-hidden='true'/>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))
                    ) : (
                        <>
                            <p>Conclua uma atividade da trilha para praticar aqui.</p>
                            <Button href='/trail' variant='brand' icon={Route} fullWidth>Ir para a trilha</Button>
                        </>
                    )}
                </section>
            </main>
        </>
    );
}