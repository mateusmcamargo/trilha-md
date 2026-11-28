import {
    CalendarCheck, CalendarClock, CalendarDays, CalendarX, Lock, MapPin, Sparkles,
} from 'lucide-react';

import MaterialList, { type MaterialWithUrl } from '#/components/MaterialList/MaterialList';
import QrScanner from '#/components/QrScanner/QrScanner';
import ReflectionForm from '#/components/ReflectionForm/ReflectionForm';
import type { EventStatus, ReflectionRow } from '#/utils/menteeData';
import type { Tables } from '#/types/database';
import { formatEventTime } from '#/utils/dates';

import styles from './EventDetail.module.scss';

interface EventDetailProps {
    event: Pick<Tables<'activities'>,
        'id' | 'title' | 'description' | 'starts_at' | 'ends_at' | 'location' | 'points'>;
    status: EventStatus;
    // her rating of this event, if she already sent one
    reflection: ReflectionRow | null;
    // only filled after her presence (RLS)
    materials: MaterialWithUrl[];
}

const statusInfo: Record<EventStatus, { icon: typeof CalendarDays; label: string; text: string }> = {
    upcoming: {
        icon: CalendarClock,
        label: 'Em breve',
        text: 'Durante o encontro, valide sua presença lendo o QR Code que a mentora vai mostrar.',
    },
    today: {
        icon: CalendarDays,
        label: 'É hoje!',
        text: 'Durante o encontro, toque em Ler QR Code e aponte a câmera para o QR que a mentora mostrar.',
    },
    attended: {
        icon: CalendarCheck,
        label: 'Presença confirmada',
        text: 'Os materiais do encontro estão liberados para você.',
    },
    missed: {
        icon: CalendarX,
        label: 'Presença não confirmada',
        text: 'Este encontro já passou e a sua presença não foi registrada.',
    },
};

export default function EventDetail({ event, status, reflection, materials }: EventDetailProps) {
    const info = statusInfo[status];
    const StatusIcon = info.icon;

    return (
        <div className={styles.event}>
            <section className={styles.header} aria-labelledby='event-name'>
                <h2 id='event-name'>{event.title}</h2>

                <ul className={styles.facts}>
                    <li>
                        <CalendarDays aria-hidden='true'/>
                        {event.starts_at ? formatEventTime(event.starts_at, event.ends_at) : 'Data a definir'}
                    </li>
                    <li>
                        <MapPin aria-hidden='true'/>
                        {event.location ?? 'Local a definir'}
                    </li>
                    <li className={styles.xp}>
                        <Sparkles aria-hidden='true'/>
                        {event.points} XP pela presença
                    </li>
                </ul>

                <p className={styles.description}>{event.description ?? 'Sem descrição.'}</p>
            </section>

            <section className={`${styles.status} ${styles[status]}`} aria-labelledby='status-title'>
                <h3 id='status-title'><StatusIcon aria-hidden='true'/>{info.label}</h3>
                <p>{info.text}</p>
            </section>

            {status === 'today' && <QrScanner/>}

            {status === 'attended' && (
                <section className={styles.reflection} aria-labelledby='reflection-title'>
                    <h3 id='reflection-title'>Sua avaliação</h3>
                    <ReflectionForm kind='event' activityId={event.id} initial={reflection}/>
                </section>
            )}

            <section className={styles.materials} aria-labelledby='materials-title'>
                <h3 id='materials-title'>Materiais</h3>

                {status !== 'attended' ? (
                    <p className={styles.locked}>
                        <Lock aria-hidden='true'/>
                        Os materiais são liberados depois que você confirma a presença pelo QR Code.
                    </p>
                ) : materials.length ? (
                    <MaterialList materials={materials}/>
                ) : (
                    <p className={styles.locked}>Nenhum material neste encontro.</p>
                )}
            </section>
        </div>
    );
}