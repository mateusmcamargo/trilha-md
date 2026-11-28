import type { Database } from '#/types/database';
import { formatLongDate } from '#/utils/dates';

import styles from './Certificate.module.scss';

interface CertificateProps {
    certificate: Database['public']['Functions']['get_certificate']['Returns'][number];
    // address of this page, so a printed copy can be checked
    url: string;
}

export default function Certificate({ certificate, url }: CertificateProps) {
    const signedAt = formatLongDate(certificate.signed_at);

    return (
        <article className={styles.certificate} aria-labelledby='certificate-title'>
            <p className={styles.project}>Meninas Digitais UTFPR-CP</p>

            <h1 id='certificate-title'>Certificado</h1>

            <p className={styles.statement}>
                Certificamos que <strong className={styles.name}>{certificate.mentee_name}</strong>
                {' '}concluiu a trilha <strong>{certificate.edition_name}</strong>
                {certificate.edition_subtitle && ` (${certificate.edition_subtitle})`}.
            </p>

            <p>De {formatLongDate(certificate.enrolled_at)} a {signedAt}.</p>

            <p className={styles.signature}>
                Assinado digitalmente por <strong>{certificate.mentor_name}</strong> em {signedAt}
            </p>

            <footer>
                <p>Código de verificação: <strong>{certificate.certificate_code}</strong></p>
                <p>{url}</p>
            </footer>
        </article>
    );
}