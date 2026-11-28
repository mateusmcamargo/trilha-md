import { ExternalLink, FileText, Link2, Type } from 'lucide-react';

import type { Tables } from '#/types/database';

import styles from './MaterialList.module.scss';

// signedUrl: only PDFs, null when the link could not be signed (and in demo mode)
export type MaterialWithUrl = Tables<'activity_materials'> & { signedUrl: string | null };

const materialIcons = { pdf: FileText, link: Link2, texto: Type };

// never empty: the page says when there is no material
export default function MaterialList({ materials }: { materials: MaterialWithUrl[] }) {
    return (
        <ul className={styles.list}>
            {materials.map((material) => {
                const Icon = materialIcons[material.kind as keyof typeof materialIcons] ?? FileText;

                if (material.kind === 'texto') {
                    return (
                        <li key={material.id} className={styles.text}>
                            <h4><Icon aria-hidden='true'/>{material.title}</h4>
                            {(material.body ?? '').split(/\n{2,}/).map((paragraph, index) => (
                                <p key={index}>{paragraph}</p>
                            ))}
                        </li>
                    );
                }

                const href = material.kind === 'pdf' ? material.signedUrl : material.url;
                return (
                    <li key={material.id}>
                        {href ? (
                            <a href={href} target='_blank' rel='noopener noreferrer' className={styles.link}>
                                <Icon aria-hidden='true'/>
                                <span>{material.title}</span>
                                <ExternalLink aria-hidden='true'/>
                                <span className='sr-only'>(abre em nova aba)</span>
                            </a>
                        ) : (
                            <p className={styles.link}>
                                <Icon aria-hidden='true'/>
                                <span>{material.title}</span>
                                <span className={styles.unavailable}>Indisponível</span>
                            </p>
                        )}
                    </li>
                );
            })}
        </ul>
    );
}