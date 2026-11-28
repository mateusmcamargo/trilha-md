import { useId } from 'react';

import { RATINGS } from './ratings';

import styles from './RatingInput.module.scss';

interface RatingInputProps {
    legend: string;
    value: number | null;
    onChange: (value: number) => void;
    disabled?: boolean;
    'aria-invalid'?: boolean;
    'aria-describedby'?: string;
}

export default function RatingInput({ legend, value, onChange, disabled, ...aria }: RatingInputProps) {
    const name = useId();
    const legendId = useId();

    return (
        <fieldset
            className={styles.rating}
            role='radiogroup'
            aria-labelledby={legendId}
            aria-required='true'
            disabled={disabled}
            {...aria}
        >
            <legend id={legendId}>
                {legend}<span className={styles.required} aria-hidden='true'>*</span>
            </legend>

            <div className={styles.options}>
                {RATINGS.map(({ value: option, label, icon: Icon }) => (
                    <label key={option} className={styles.option} title={label}>
                        <input
                            type='radio'
                            name={name}
                            value={option}
                            checked={value === option}
                            onChange={() => onChange(option)}
                        />
                        <span>
                            <Icon aria-hidden='true'/>
                            <span className='sr-only'>{label}</span>
                        </span>
                    </label>
                ))}
            </div>
        </fieldset>
    );
}