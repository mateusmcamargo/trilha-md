'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { Signature } from 'lucide-react';

import { certificateErrorMessage } from '#/utils/certificate';
import { getSupabase } from '#/utils/supabase/getSupabase';

import FormError from '../FormError/FormError';
import { ConfirmDialog } from '../Modal/ConfirmDialog';
import { Button } from './Button';

interface SignCertificateButtonProps {
    certificateId: string;
    menteeName: string;
}

export function SignCertificateButton({ certificateId, menteeName }: SignCertificateButtonProps) {
    const router   = useRouter();
    const supabase = getSupabase();

    const [open,    setOpen]    = useState<boolean>(false);
    const [error,   setError]   = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(false);

    async function handleSign() {
        setError(null);

        if (!supabase) {
            setOpen(false);
            return setError('Indisponível no modo demonstração.');
        }

        setLoading(true);

        const { error: signError } = await supabase.rpc('sign_certificate', { p_certificate_id: certificateId });

        setLoading(false);
        setOpen(false);

        if (signError) return setError(certificateErrorMessage(signError.code));

        // refetches: the status turns into "Assinado" and the link to the certificate shows up
        router.refresh();
    }

    return (
        <>
            {error && <FormError>{error}</FormError>}

            <Button
                variant='brand'
                icon={Signature}
                fullWidth
                aria-haspopup='dialog'
                aria-label={`Assinar certificado de ${menteeName}`}
                onClick={() => setOpen(true)}
            >
                Assinar certificado
            </Button>

            <ConfirmDialog
                open={open}
                onClose={() => setOpen(false)}
                onConfirm={handleSign}
                title={`Assinar o certificado da ${menteeName.trim().split(/\s+/)[0]}?`}
                description='A trilha dela será encerrada e o certificado ficará disponível.'
                confirmLabel='Sim, assinar'
                loadingLabel='Assinando...'
                icon={Signature}
                loading={loading}
            />
        </>
    );
}