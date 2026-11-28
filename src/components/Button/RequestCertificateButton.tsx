'use client';

import { useId, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Award } from 'lucide-react';

import { certificateErrorMessage } from '#/utils/certificate';
import { getSupabase } from '#/utils/supabase/getSupabase';

import FormError from '../FormError/FormError';
import { Button } from './Button';

export function RequestCertificateButton() {
    const router   = useRouter();
    const supabase = getSupabase();
    const errorId  = useId();

    const [error,   setError]   = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(false);

    async function handleRequest() {
        setError(null);

        if (!supabase) return setError('Indisponível no modo demonstração.');

        setLoading(true);

        const { error: requestError } = await supabase.rpc('request_certificate');

        setLoading(false);

        if (requestError) return setError(certificateErrorMessage(requestError.code));

        // refetches: the button gives way to "Falta a assinatura"
        router.refresh();
    }

    return (
        <>
            <Button
                variant='brand'
                icon={Award}
                fullWidth
                disabled={loading}
                aria-busy={loading}
                aria-describedby={error ? errorId : undefined}
                onClick={handleRequest}
            >
                {loading ? 'Pedindo...' : 'Pedir certificado'}
            </Button>

            {error && <FormError id={errorId}>{error}</FormError>}
        </>
    );
}