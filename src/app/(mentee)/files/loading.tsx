import StatsHeaderSkeleton from '#/components/Header/StatsHeaderSkeleton';
import Skeleton from '#/components/Skeleton/Skeleton';

import styles from './page.module.scss';

// shown at once on navigation, while getFilesData loads
export default function FilesLoading() {
    return (
        <>
            <StatsHeaderSkeleton/>

            <main className='main-tabs' aria-label='Materiais dos encontros' aria-busy='true'>
                <p role='status' className='sr-only'>Carregando os materiais...</p>

                <section className={styles.trail} aria-hidden='true'>
                    <Skeleton width='16rem' height='2.4rem'/>

                    <ul className={styles.events}>
                        {[0, 1, 2].map((index) => (
                            <li key={index} className={styles.event}>
                                <Skeleton width='75%' height='1.8rem'/>
                                <Skeleton width='45%' height='1.4rem'/>
                                <Skeleton height='5rem' radius='1.2rem'/>
                            </li>
                        ))}
                    </ul>
                </section>
            </main>
        </>
    );
}