import type { Metadata } from 'next';
import Link from 'next/link';

import { Lock, Route } from 'lucide-react';

import { Button } from '#/components/Button/Button';
import StatsHeader from '#/components/Header/StatsHeader';
import MaterialList from '#/components/MaterialList/MaterialList';
import settingsStyles from '#/components/Settings/Settings.module.scss';
import { formatLongDate } from '#/utils/dates';
import { getFilesData, type FilesTrail } from '#/utils/filesData';
import { isSkeletonPreview } from '#/utils/skeletonPreview';

import FilesLoading from './loading';

import styles from './page.module.scss';

export const metadata: Metadata = {
    title: 'Materiais',
};

function EventBlock({ event, current }: { event: FilesTrail['events'][number]; current: boolean }) {
    const href = `/trail/${event.id}`;

    return (
        <li className={styles.event}>
            {/* the event page only accepts events of the current trail */}
            <h3>{current ? <Link href={href}>{event.title}</Link> : event.title}</h3>
            <p className={styles.date}>{formatLongDate(event.startsAt)}</p>

            {event.status === 'attended' ? (
                event.materials.length
                    ? <MaterialList materials={event.materials}/>
                    : <p>Nenhum material neste encontro.</p>
            ) : event.status === 'missed' ? (
                <p>Você não esteve neste encontro.</p>
            ) : (
                <>
                    <p className={styles.locked}>
                        <Lock aria-hidden='true'/>
                        Libera quando você confirmar a presença pelo QR Code.
                    </p>

                    {current && (
                        <Button href={href} fullWidth aria-label={`Ver encontro ${event.title}`}>
                            Ver encontro
                        </Button>
                    )}
                </>
            )}
        </li>
    );
}

export default async function FilesPage() {
    // demo mode with the data turned off
    if (await isSkeletonPreview()) return <FilesLoading/>;

    const trails = await getFilesData();

    return (
        <>
            <StatsHeader/>

            <main className='main-tabs' aria-label='Materiais dos encontros'>
                <h1 className='sr-only'>Materiais</h1>

                {!trails.length && (
                    <div className={styles.empty}>
                        <p>Entre em uma trilha para ver os materiais dos encontros.</p>
                        <Button href='/trail' variant='brand' icon={Route} fullWidth>Ir para a trilha</Button>
                    </div>
                )}

                {trails.map((trail) => (
                    <section
                        key={trail.editionId}
                        className={styles.trail}
                        aria-labelledby={`trail-${trail.editionId}`}
                    >
                        <div className={styles.title}>
                            <h2 id={`trail-${trail.editionId}`}>{trail.name}</h2>

                            {!trail.current && (
                                <span className={`${settingsStyles.tag} ${settingsStyles.muted}`}>
                                    Trilha concluída
                                </span>
                            )}
                        </div>

                        {trail.events.length ? (
                            <ul className={styles.events}>
                                {trail.events.map((event) => (
                                    <EventBlock key={event.id} event={event} current={trail.current}/>
                                ))}
                            </ul>
                        ) : (
                            <p className={styles.none}>
                                {trail.current
                                    ? 'Sua trilha ainda não tem encontros.'
                                    : 'Você não confirmou presença em nenhum encontro desta trilha.'}
                            </p>
                        )}
                    </section>
                ))}
            </main>
        </>
    );
}