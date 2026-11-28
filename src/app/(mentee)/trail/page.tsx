import type { Metadata } from 'next';
import Link from 'next/link';

import { Award, MessageSquareQuote } from 'lucide-react';

import { Button } from '#/components/Button/Button';
import { RequestCertificateButton } from '#/components/Button/RequestCertificateButton';
import StatsHeader from '#/components/Header/StatsHeader';
import { JoinEditionForm } from '#/components/JoinEditionForm/JoinEditionForm';
import Trail from '#/components/Trail/Trail';
import TrailCard from '#/components/Trail/TrailCard';
import { certificatePath } from '#/utils/certificate';
import { getMenteeData } from '#/utils/menteeData';
import { isSkeletonPreview } from '#/utils/skeletonPreview';

import TrailLoading from './loading';

import styles from './page.module.scss';

export const metadata: Metadata = {
    title: 'Trilha',
};

export default async function TrailPage() {
    // demo mode with the data turned off
    if (await isSkeletonPreview()) return <TrailLoading/>;

    const {
        trail, trailItems, trailProgress, trailCompleted, trailReflection, certificate, lastCompleted, people,
    } = await getMenteeData();

    const mentorName = people.mentors[0]?.name.trim().split(/\s+/)[0];

        if (!trail) {
            return (
                <>
                    <StatsHeader/>

                    <main
                        className={`main-tabs ${styles.trail}`}
                        aria-label='Atividades da minha trilha'
                    >
                        {lastCompleted && (
                            <section className={styles.completed} aria-labelledby='completed-title'>
                                <h2 id='completed-title'>Você concluiu a trilha {lastCompleted.name}!</h2>

                                <Button
                                    href={certificatePath(lastCompleted.certificateCode)}
                                    variant='brand'
                                    icon={Award}
                                    fullWidth
                                >
                                    Ver certificado
                                </Button>
                            </section>
                        )}

                        <JoinEditionForm/>
                    </main>
                </>
            );
        }

    return (
        <>
            <StatsHeader/>

            <main
                className={`main-tabs ${styles.trail}`}
                aria-label='Atividades da minha trilha'
            >

                <TrailCard name={trail.name} subtitle={trail.subtitle} progress={trailProgress}/>

                {trailCompleted && (
                    <section className={styles.completed} aria-labelledby='completed-title'>
                        <h2 id='completed-title'>Você concluiu a trilha!</h2>

                        <Button href='/trail/reflection' variant='brand' icon={MessageSquareQuote} fullWidth>
                            {trailReflection ? 'Ver sua reflexão' : 'Conte como foi'}
                        </Button>

                        {/* certificate: reflection, then mentor, then request and signature */}
                        {!trailReflection ? (
                            <p>Escreva sua reflexão para pedir o certificado.</p>
                        ) : people.mentorChoices ? (
                            <p>
                                Escolha uma mentora no seu <Link href='/profile'>perfil</Link> para pedir
                                o certificado.
                            </p>
                        ) : certificate ? (
                            <p>
                                Certificado pedido. Falta a assinatura da {mentorName ?? 'sua mentora'}.
                            </p>
                        ) : (
                            <RequestCertificateButton/>
                        )}
                    </section>
                )}

                <section className={styles.trailPath}>
                    <Trail items={trailItems}/>
                </section>
            </main>
        </>
    );
}