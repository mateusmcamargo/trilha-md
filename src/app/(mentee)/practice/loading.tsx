import { Dumbbell, RotateCcw } from 'lucide-react';

import StatsHeaderSkeleton from '#/components/Header/StatsHeaderSkeleton';
import Skeleton from '#/components/Skeleton/Skeleton';

import styles from './page.module.scss';

// shown at once on navigation, while getPracticeData loads
export default function PracticeLoading() {
    return (
        <>
            <StatsHeaderSkeleton/>

            <main className='main-tabs' aria-label='Prática' aria-busy='true'>
                <p role='status' className='sr-only'>Carregando a prática...</p>

                <p className={styles.intro}>Refaça o que já aprendeu, sem perder nem ganhar XP.</p>

                <section className={styles.section} aria-hidden='true'>
                    <h2><RotateCcw aria-hidden='true'/>Revisar erros</h2>
                    <Skeleton width='18rem' height='1.6rem'/>
                    <Skeleton height='4.4rem' radius='1rem'/>
                </section>

                <section className={styles.section} aria-hidden='true'>
                    <h2><Dumbbell aria-hidden='true'/>Praticar uma atividade</h2>
                    {[0, 1, 2, 3].map((index) => <Skeleton key={index} height='6.4rem' radius='1rem'/>)}
                </section>
            </main>
        </>
    );
}