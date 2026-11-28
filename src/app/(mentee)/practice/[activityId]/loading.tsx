import { X } from 'lucide-react';

import PageHeaderSkeleton from '#/components/Header/PageHeaderSkeleton';
import ActivityPlayerSkeleton from '#/components/minigames/ActivityPlayer/ActivityPlayerSkeleton';

// shown at once on navigation, while the activity loads
export default function PracticeActivityLoading() {
    return (
        <>
            <PageHeaderSkeleton action={{ href: '/practice', label: 'Sair da prática', icon: X }}/>

            <main className='main-subpage' aria-label='Prática' aria-busy='true'>
                <p role='status' className='sr-only'>Carregando a atividade...</p>

                <ActivityPlayerSkeleton/>
            </main>
        </>
    );
}