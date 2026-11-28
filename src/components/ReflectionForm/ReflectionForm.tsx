'use client';

import { useId, useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

import { Pencil } from 'lucide-react';

import { Button } from '#/components/Button/Button';
import { SaveButton } from '#/components/Button/SaveButton';
import FormError from '#/components/FormError/FormError';
import RatingInput from '#/components/RatingInput/RatingInput';
import { ratingText } from '#/components/RatingInput/ratings';
import settingsStyles from '#/components/Settings/Settings.module.scss';
import { Textarea } from '#/components/Textarea/Textarea';
import { reflectionErrorMessage } from '#/utils/reflection';
import { getSupabase } from '#/utils/supabase/getSupabase';

import styles from './ReflectionForm.module.scss';

const MAX_CONTENT = 2000;

interface Reflection {
    rating: number;
    content: string | null;
}

type ReflectionFormProps = { initial?: Reflection | null } & (
    | { kind: 'event'; activityId: string }
    | { kind: 'trail'; activityId?: undefined }
);

const texts = {
    event: {
        rating:  'Como foi o encontro?',
        content: 'Quer contar o que você aprendeu ou o que mais gostou?',
        help:    'Esse campo é opcional.',
    },
    trail: {
        rating:  'Como foi a trilha para você?',
        content: 'O que você aprendeu e o que levaria para a próxima trilha?',
        help:    'Para começar: algo que você não sabia antes, o momento de que mais gostou, uma dificuldade que superou.',
    },
};

// shows the saved reflection, or the form to write or edit it
export default function ReflectionForm({ kind, activityId, initial }: ReflectionFormProps) {
    const router   = useRouter();
    const supabase = getSupabase();
    const ids = { content: useId(), help: useId(), error: useId() };

    const [editing, setEditing] = useState(false);
    const [rating,  setRating]  = useState<number | null>(null);
    const [content, setContent] = useState('');
    const [error,   setError]   = useState<string | null>(null);
    // the field the error is about, so only it is marked as invalid
    const [errorField, setErrorField] = useState<'rating' | 'content' | null>(null);
    const [loading, setLoading] = useState(false);
    const [saved,   setSaved]   = useState(false);
    const [refreshing, startTransition] = useTransition();

    const text = texts[kind];

    function fail(field: typeof errorField, message: string) {
        setErrorField(field);
        setError(message);
    }

    function startEditing() {
        setRating(initial?.rating ?? null);
        setContent(initial?.content ?? '');
        setError(null);
        setErrorField(null);
        setSaved(false);
        setEditing(true);
    }

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();
        setError(null);
        setErrorField(null);

        const cleanContent = content.trim();

        if (rating === null) return fail('rating', 'ERRO: Escolha uma nota.');
        if (kind === 'trail' && !cleanContent) return fail('content', 'ERRO: Conte como foi a trilha para você.');

        if (!supabase) return fail(null, 'Indisponível no modo demonstração.');

        setLoading(true);

        const { error: saveError } = kind === 'event'
            ? await supabase.rpc('save_event_reflection', {
                p_activity_id: activityId,
                p_rating:      rating,
                p_content:     cleanContent,
            })
            : await supabase.rpc('save_trail_reflection', { p_rating: rating, p_content: cleanContent });

        setLoading(false);

        if (saveError) return fail(null, `ERRO: ${reflectionErrorMessage(saveError.code)}`);

        setSaved(true);
        // the saved reflection shows up together with the refetched data
        startTransition(() => {
            router.refresh();
            setEditing(false);
        });
    }

    const invalid = (field: typeof errorField) => (errorField === field ? true : undefined);
    const describedBy = (field: typeof errorField, ...others: string[]) =>
        [...others, errorField === field ? ids.error : null].filter(Boolean).join(' ') || undefined;

    return (
        <div className={styles.reflection}>
            <p role='status' className='sr-only'>{saved ? 'Avaliação salva.' : ''}</p>

            {initial && !editing ? (
                <>
                    <div className={styles.saved}>
                        <p className={styles.rating}>{ratingText(initial.rating)}</p>
                        <p className={styles.content}>{initial.content ?? 'Sem comentário.'}</p>
                    </div>

                    <Button variant='outline' icon={Pencil} fullWidth onClick={startEditing}>
                        Editar
                    </Button>
                </>
            ) : (
                <form className={settingsStyles.form} onSubmit={handleSubmit} noValidate>
                    <RatingInput
                        legend={text.rating}
                        value={rating}
                        onChange={setRating}
                        disabled={loading || refreshing}
                        aria-invalid={invalid('rating')}
                        aria-describedby={describedBy('rating')}
                    />

                    <div className={settingsStyles.field}>
                        <label htmlFor={ids.content}>
                            {text.content}
                            {kind === 'trail' && (
                                <span className={settingsStyles.required} aria-hidden='true'>*</span>
                            )}
                        </label>
                        <p id={ids.help} className={settingsStyles.help}>{text.help}</p>
                        <Textarea
                            id={ids.content}
                            className={settingsStyles.textarea}
                            required={kind === 'trail'}
                            maxLength={MAX_CONTENT}
                            placeholder='Escreva com as suas palavras'
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            aria-invalid={invalid('content')}
                            aria-describedby={describedBy('content', ids.help)}
                        />
                    </div>

                    {error && <FormError id={ids.error}>{error}</FormError>}

                    <SaveButton loading={loading || refreshing}/>

                    {editing && (
                        <Button variant='outline' fullWidth disabled={loading} onClick={() => setEditing(false)}>
                            Cancelar
                        </Button>
                    )}
                </form>
            )}
        </div>
    );
}