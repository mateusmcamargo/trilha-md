import { Award, CalendarDays, CheckLine, Route, ScrollText, Sparkles } from 'lucide-react';

import StatsHeaderSkeleton from '#/components/Header/StatsHeaderSkeleton';
import Skeleton from '#/components/Skeleton/Skeleton';
import StatCardSkeleton from '#/components/StatCard/StatCardSkeleton';

import styles from './page.module.scss';

// shown at once on navigation, while getMyProgress loads
export default function ProgressLoading() {
    return (
        <>
            <StatsHeaderSkeleton/>

            <main className='main-tabs' aria-label='Meu progresso' aria-busy='true'>
                <p role='status' className='sr-only'>Carregando o progresso...</p>

                <section className={styles.section} aria-hidden='true'>
                    <h2><ScrollText aria-hidden='true'/>Resumo</h2>

                    <div className={styles.squares}>
                        {[0, 1, 2, 3, 4, 5, 6, 7].map((index) => <StatCardSkeleton key={index} square/>)}
                    </div>
                </section>

                <section className={styles.section} aria-hidden='true'>
                    <h2><Sparkles aria-hidden='true'/>XP ao longo da trilha</h2>
                    <Skeleton height='22rem' radius='1rem'/>
                    <Skeleton height='22rem' radius='1rem'/>
                </section>

                <section className={styles.section} aria-hidden='true'>
                    <h2><CalendarDays aria-hidden='true'/>Dias com atividade</h2>
                    <Skeleton height='14rem' radius='1rem'/>
                </section>

                <section className={styles.section} aria-hidden='true'>
                    <h2><CheckLine className={styles.check} aria-hidden='true'/>Presença nos encontros</h2>
                    <Skeleton height='14rem' radius='1rem'/>
                </section>

                <section className={styles.section} aria-hidden='true'>
                    <h2><Route aria-hidden='true'/>Suas atividades</h2>
                    <Skeleton height='14rem' radius='1rem'/>
                </section>

                <section className={styles.section} aria-hidden='true'>
                    <h2><Award aria-hidden='true'/>Certificado</h2>
                    <Skeleton height='4.4rem' radius='1rem'/>
                </section>
            </main>
        </>
    );
}