import { X } from 'lucide-react';

import PageHeaderSkeleton from '#/components/Header/PageHeaderSkeleton';
import ActivityPlayerSkeleton from '#/components/minigames/ActivityPlayer/ActivityPlayerSkeleton';

// shown at once on navigation, while the review loads
export default function ReviewLoading() {
    return (
        <>
            <PageHeaderSkeleton title='Revisar erros' action={{ href: '/practice', label: 'Sair da prática', icon: X }}/>

            <main className='main-subpage' aria-label='Revisão de erros' aria-busy='true'>
                <p role='status' className='sr-only'>Carregando a revisão...</p>

                <ActivityPlayerSkeleton/>
            </main>
        </>
    );
}