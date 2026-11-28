import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { X } from 'lucide-react';

import PageHeader from '#/components/Header/PageHeader';
import ActivityPlayer from '#/components/minigames/ActivityPlayer/ActivityPlayer';
import { getPracticeData, getPracticeItems } from '#/utils/practiceData';
import { isSkeletonPreview } from '#/utils/skeletonPreview';

import ReviewLoading from './loading';

export const metadata: Metadata = {
    title: 'Revisar erros',
};

// items of one review session
const REVIEW_SIZE = 10;

export default async function ReviewPage() {
    // demo mode with the data turned off
    if (await isSkeletonPreview()) return <ReviewLoading/>;

    const { reviewItemIds } = await getPracticeData();
    const ids = reviewItemIds.slice(0, REVIEW_SIZE);
    if (!ids.length) redirect('/practice');

    const { items, solutions } = await getPracticeItems(ids);
    // deleted or unknown item types: nothing to play
    if (!items.length) redirect('/practice');

    return (
        <>
            <PageHeader title='Revisar erros' action={{ href: '/practice', label: 'Sair da prática', icon: X }}/>

            <main className='main-subpage' aria-label='Revisão de erros'>
                {/* another list of items restarts the player */}
                <ActivityPlayer
                    key={ids.join()}
                    practice
                    points={0}
                    items={items}
                    solutions={solutions}
                    backHref='/practice'
                    doneTitle='Revisão concluída!'
                />
            </main>
        </>
    );
}