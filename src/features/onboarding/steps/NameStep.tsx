import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { validateName } from '../validation';

interface Props {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

export function NameStep({ value, onChange, onSubmit }: Props) {
  const { t } = useTranslation('onboarding');
  const inputRef = useRef<HTMLInputElement>(null);
  const result = validateName(value);
  const showError = value.trim().length > 0 && !result.valid;

  useEffect(() => {
    const id = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 120);
    return () => window.clearTimeout(id);
  }, []);

  const errorText =
    result.error === 'numbers'
      ? t('name.errorNumbers')
      : result.error === 'long'
        ? t('name.errorLong')
        : result.error === 'short'
          ? t('name.errorShort')
          : '';

  return (
    <div className="ob-step-stack">
      <motion.h1
        className="ob-title"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {t('name.title')}
      </motion.h1>

      <motion.div
        className="ob-field"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.04 }}
      >
        <label htmlFor="ob-name-input" className="sr-only">
          {t('name.label')}
        </label>
        <input
          id="ob-name-input"
          ref={inputRef}
          type="text"
          className={`ob-input ob-input-lg ${showError ? 'has-error' : ''}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && result.valid) {
              e.preventDefault();
              onSubmit();
            }
          }}
          placeholder={t('name.placeholder')}
          autoComplete="given-name"
          maxLength={36}
          aria-invalid={showError || undefined}
          aria-describedby="ob-name-hint"
        />
        <p id="ob-name-hint" className={`ob-hint ${showError ? 'is-error' : 't2'}`} role={showError ? 'alert' : undefined}>
          {showError ? errorText : t('name.hint')}
        </p>
      </motion.div>
    </div>
  );
}
