import { ArrowLeft } from 'lucide-react';

import PageHeaderSkeleton from '#/components/Header/PageHeaderSkeleton';
import Skeleton from '#/components/Skeleton/Skeleton';
import StatCardSkeleton from '#/components/StatCard/StatCardSkeleton';

import styles from './page.module.scss';

// shown at once on navigation, while getMenteeData loads
export default function TrailReflectionLoading() {
    return (
        <>
            <PageHeaderSkeleton action={{ href: '/trail', label: 'Voltar à trilha', icon: ArrowLeft }}/>

            <main className='main-subpage' aria-label='Reflexão da trilha' aria-busy='true'>
                <p role='status' className='sr-only'>Carregando a reflexão...</p>

                <section className={styles.section} aria-hidden='true'>
                    <h2>O que você fez</h2>

                    <div className={styles.cards}>
                        <StatCardSkeleton/>
                        <StatCardSkeleton/>
                    </div>

                    <Skeleton height='10rem' radius='1rem'/>
                </section>

                <section className={styles.section} aria-hidden='true'>
                    <h2>Sua reflexão</h2>

                    <Skeleton height='8rem' radius='1rem'/>
                    <Skeleton height='14rem' radius='1rem'/>
                    <Skeleton height='4.4rem' radius='1rem'/>
                </section>
            </main>
        </>
    );
}