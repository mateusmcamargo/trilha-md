'use client';

import { Printer } from 'lucide-react';

import { Button } from '#/components/Button/Button';

// the browser's print dialog also saves as PDF
export default function PrintButton() {
    return (
        <Button variant='brand' icon={Printer} fullWidth onClick={() => window.print()}>
            Salvar em PDF
        </Button>
    );
}