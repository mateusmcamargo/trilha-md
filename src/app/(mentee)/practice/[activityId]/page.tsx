import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { X } from 'lucide-react';

import PageHeader from '#/components/Header/PageHeader';
import ActivityPlayer from '#/components/minigames/ActivityPlayer/ActivityPlayer';
import { getActivityItems, getPracticeData } from '#/utils/practiceData';
import { isSkeletonPreview } from '#/utils/skeletonPreview';

import PracticeActivityLoading from './loading';

export const metadata: Metadata = {
    title: 'Praticar',
};

export default async function PracticeActivityPage({ params }: { params: Promise<{ activityId: string }> }) {
    // demo mode with the data turned off
    if (await isSkeletonPreview()) return <PracticeActivityLoading/>;

    const { activityId } = await params;

    // only activities she already finished can be practiced
    const { activities } = await getPracticeData();
    const activity = activities.find((row) => row.id === activityId);
    if (!activity) redirect('/practice');

    const { items, solutions } = await getActivityItems(activityId);

    return (
        <>
            <PageHeader title={activity.title} action={{ href: '/practice', label: 'Sair da prática', icon: X }}/>

            <main className='main-subpage' aria-label={`Prática da atividade ${activity.title}`}>
                <ActivityPlayer
                    key={activityId}
                    practice
                    points={0}
                    items={items}
                    solutions={solutions}
                    backHref='/practice'
                />
            </main>
        </>
    );
}