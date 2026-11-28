import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';

import { ArrowLeft } from 'lucide-react';

import { Button } from '#/components/Button/Button';
import Certificate from '#/components/Certificate/Certificate';
import PrintButton from '#/components/Certificate/PrintButton';
import { certificatePath } from '#/utils/certificate';
import { mockCertificate } from '#/utils/mockData';
import { isMockMode } from '#/utils/mockMode';
import { createClient } from '#/utils/supabase/server';

import styles from './page.module.scss';

export const metadata: Metadata = {
    title: 'Certificado',
    // full name of a mentee who may be underage: kept out of search engines
    robots: { index: false, follow: false },
};

// public: only signed certificates come back
async function loadCertificate(code: string) {
    if (isMockMode) return { certificate: mockCertificate, loggedIn: true };

    const supabase = await createClient();

    const [{ data, error }, { data: { user } }] = await Promise.all([
        supabase.rpc('get_certificate', { p_code: code }),
        supabase.auth.getUser(),
    ]);

    if (error) throw new Error(error.message);

    return { certificate: data[0], loggedIn: !!user };
}

export default async function CertificatePage({ params }: { params: Promise<{ code: string }> }) {
    const { code } = await params;
    const { certificate, loggedIn } = await loadCertificate(code);

    if (!certificate) notFound();

    const request = await headers();
    const url = `${request.get('x-forwarded-proto') ?? 'http'}://${request.get('host')}`
        + certificatePath(certificate.certificate_code);

    return (
        <main className={`main-fullscreen ${styles.page}`} aria-label='Certificado'>
            <Certificate certificate={certificate} url={url}/>

            <div className={styles.actions}>
                <PrintButton/>

                {loggedIn && (
                    <Button href='/trail' icon={ArrowLeft} fullWidth>
                        Voltar
                    </Button>
                )}
            </div>
        </main>
    );
}