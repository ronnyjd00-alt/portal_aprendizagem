import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button, Sheet } from '../../../shared/ui';
import { signInWithEmail, signInWithGoogle } from '../../../shared/auth';
import type { AgeRange } from '../../../shared/profile';
import { GoogleIcon, MailIcon } from '../icons';
import { isValidEmail, loadGuardianEmail, saveGuardianEmail } from '../validation';

export type AuthProviderChoice = 'google' | 'email' | 'guest';

interface Props {
  open: boolean;
  mode: 'finish' | 'login';
  ageRange?: AgeRange;
  onClose: () => void;
  onComplete: (provider: AuthProviderChoice) => void;
}

export function AuthSheet({ open, mode, ageRange, onClose, onComplete }: Props) {
  const { t } = useTranslation('onboarding');
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState(false);
  const [guardianEmail, setGuardianEmail] = useState(() => loadGuardianEmail());
  const [guardianError, setGuardianError] = useState(false);
  const [loading, setLoading] = useState<AuthProviderChoice | null>(null);

  const isTeen = mode === 'finish' && ageRange === '13-17';

  useEffect(() => {
    if (!open) {
      setLoading(null);
      setEmailError(false);
      setGuardianError(false);
    }
  }, [open]);

  const validateGuardian = (): boolean => {
    if (!isTeen || !guardianEmail.trim()) {
      setGuardianError(false);
      return true;
    }
    const ok = isValidEmail(guardianEmail);
    setGuardianError(!ok);
    if (ok) saveGuardianEmail(guardianEmail);
    return ok;
  };

  const handleGoogle = async () => {
    if (!validateGuardian()) return;
    setLoading('google');
    try {
      await signInWithGoogle();
      onComplete('google');
    } finally {
      setLoading(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateGuardian()) return;
    if (!isValidEmail(email)) {
      setEmailError(true);
      return;
    }
    setEmailError(false);
    setLoading('email');
    try {
      await signInWithEmail(email.trim());
      onComplete('email');
    } finally {
      setLoading(null);
    }
  };

  const handleGuest = () => {
    if (!validateGuardian()) return;
    onComplete('guest');
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={mode === 'login' ? t('auth.loginTitle') : t('auth.title')}
    >
      <div className="ob-auth-stack">
        {mode === 'login' && <p className="t2 ob-sheet-sub">{t('auth.loginSub')}</p>}

        {isTeen && (
          <div className="ob-field ob-guardian-box">
            <label htmlFor="ob-guardian-email" className="ob-label">
              {t('auth.guardianLabel')}
            </label>
            <input
              id="ob-guardian-email"
              type="email"
              className={`ob-input ${guardianError ? 'has-error' : ''}`}
              value={guardianEmail}
              onChange={(e) => {
                setGuardianEmail(e.target.value);
                if (guardianError) setGuardianError(false);
              }}
              placeholder={t('auth.guardianPlaceholder')}
              autoComplete="email"
              aria-invalid={guardianError || undefined}
            />
            <p className={`ob-hint ${guardianError ? 'is-error' : 't2'}`}>
              {guardianError ? t('auth.guardianInvalid') : t('auth.guardianHint')}
            </p>
          </div>
        )}

        <Button
          block
          icon={<GoogleIcon />}
          loading={loading === 'google'}
          disabled={loading !== null && loading !== 'google'}
          onClick={handleGoogle}
        >
          {t('auth.google')}
        </Button>

        {!showEmailForm ? (
          <Button
            block
            variant="secondary"
            icon={<MailIcon />}
            disabled={loading !== null}
            onClick={() => setShowEmailForm(true)}
          >
            {t('auth.emailToggle')}
          </Button>
        ) : (
          <form className="ob-email-form" onSubmit={handleEmailSubmit} noValidate>
            <label htmlFor="ob-auth-email" className="ob-label">
              {t('auth.emailLabel')}
            </label>
            <input
              id="ob-auth-email"
              type="email"
              className={`ob-input ${emailError ? 'has-error' : ''}`}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError(false);
              }}
              placeholder={t('auth.emailPlaceholder')}
              autoComplete="email"
              autoFocus
              aria-invalid={emailError || undefined}
            />
            {emailError && (
              <p className="ob-hint is-error" role="alert">
                {t('auth.emailInvalid')}
              </p>
            )}
            <Button
              block
              type="submit"
              variant="secondary"
              loading={loading === 'email'}
              disabled={loading !== null && loading !== 'email'}
            >
              {t('auth.emailSend')}
            </Button>
          </form>
        )}

        {mode === 'finish' && (
          <Button
            block
            variant="ghost"
            disabled={loading !== null}
            onClick={handleGuest}
          >
            {t('auth.later')}
          </Button>
        )}

        <p className="t2 ob-legal">
          {t('auth.legalPrefix')}
          <Link to="/termos" className="ob-legal-link" onClick={onClose}>
            {t('auth.terms')}
          </Link>
          {t('auth.legalAnd')}
          <Link to="/privacidade" className="ob-legal-link" onClick={onClose}>
            {t('auth.privacy')}
          </Link>
          {t('auth.legalSuffix')}
        </p>
      </div>
    </Sheet>
  );
}
