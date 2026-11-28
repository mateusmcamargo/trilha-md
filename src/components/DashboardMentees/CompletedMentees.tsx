'use client';

import { Award, LayoutDashboard } from 'lucide-react';

import Avatar from '#/components/Avatar/Avatar';
import { Button } from '#/components/Button/Button';
import DataList, { type Column } from '#/components/DataList/DataList';
import TruncatedName from '#/components/TruncatedName/TruncatedName';
import { certificatePath } from '#/utils/certificate';
import type { CompletedMentee } from '#/utils/dashboardData';
import { formatDate } from '#/utils/dates';
import { editionQuery } from '#/utils/enrollment';

import styles from './DashboardMentees.module.scss';

const trailName = (mentee: CompletedMentee) => mentee.trailName ?? 'Sem trilha';

const columns: Column<CompletedMentee>[] = [
    {
        key: 'name',
        label: 'Nome',
        shrink: true,
        sortValue: (mentee) => mentee.name,
        render: (mentee) => (
            <div className={styles.person}>
                <Avatar name={mentee.name} url={mentee.avatarUrl} size='sm'/>

                <div className={styles.details}>
                    <h3><TruncatedName fullName={mentee.name}>{mentee.name}</TruncatedName></h3>
                    <span className={styles.info}>{trailName(mentee)}</span>
                    <span className={styles.info}>
                        {mentee.signedAt ? `Assinado em ${formatDate(mentee.signedAt)}` : 'Sem data'}
                    </span>
                </div>
            </div>
        ),
    },
    {
        key: 'actions',
        label: 'Ações',
        width: '1%',
        render: (mentee) => (
            <div className={`${styles.actions} ${styles.stacked}`}>
                <Button
                    href={`/team/dashboard/${mentee.id}${editionQuery(mentee.editionId)}`}
                    variant='outline'
                    icon={LayoutDashboard}
                    depth={4}
                    aria-label={`Abrir ${mentee.name} no painel, trilha ${trailName(mentee)}`}
                />

                {mentee.certificateCode && (
                    <Button
                        href={certificatePath(mentee.certificateCode)}
                        variant='outline'
                        icon={Award}
                        depth={4}
                        aria-label={`Ver certificado de ${mentee.name}, trilha ${trailName(mentee)}`}
                    />
                )}
            </div>
        ),
    },
];

const searchText = (mentee: CompletedMentee) =>
    [mentee.name, mentee.username, trailName(mentee)].join(' ');

export default function CompletedMentees({ mentees }: { mentees: CompletedMentee[] }) {
    return (
        <DataList
            label='Concluíram a trilha'
            searchText={searchText}
            rows={mentees}
            columns={columns}
            getKey={(mentee) => mentee.enrollmentId}
            emptyMessage='Nenhuma mentorada concluiu a trilha ainda.'
        />
    );
}