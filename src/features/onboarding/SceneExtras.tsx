import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import type { DailyMinutes, Goal, TrackId } from '../../shared/profile';

interface Props {
  interests: TrackId[];
  goal?: Goal;
  dailyMinutes: DailyMinutes;
  step: number;
}

/**
 * Extras vivos desenhados em SVG por cima da <LivingScene>.
 * A cena reage às escolhas do usuário (SQL → placa "Café dos Dados", idiomas → balão subindo, etc.).
 * Todas as cores usam tokens CSS para funcionar automaticamente em Noite e Dia.
 */
export function SceneExtras({ interests, goal, dailyMinutes, step }: Props) {
  const { t } = useTranslation('onboarding');
  const hasSql = interests.includes('sql');
  const hasPython = interests.includes('python');
  const hasExcel = interests.includes('excel');
  const hasPowerBi = interests.includes('powerbi');
  const hasLanguage =
    interests.includes('english') ||
    interests.includes('spanish') ||
    interests.includes('portuguese') ||
    goal === 'travel';
  const showLanterns = step >= 6 && dailyMinutes >= 10;

  return (
    <div className="ob-scene-extras" aria-hidden="true">
      {/* Balão de viagem subindo ao fundo quando escolhe idioma ou meta de viagem */}
      <AnimatePresence>
        {hasLanguage && (
          <motion.svg
            key="balloon"
            className="ob-extra ob-extra-balloon"
            viewBox="0 0 120 160"
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <g className="ob-float-slow">
              <ellipse cx="60" cy="54" rx="34" ry="40" fill="var(--streak)" />
              <path d="M60 14 C44 26 44 82 60 94 C76 82 76 26 60 14 Z" fill="var(--primary)" opacity="0.9" />
              <path d="M30 48 Q60 58 90 48" stroke="var(--bg-0)" strokeWidth="2.5" fill="none" opacity="0.35" />
              <line x1="48" y1="92" x2="51" y2="112" stroke="var(--text-2)" strokeWidth="2" />
              <line x1="72" y1="92" x2="69" y2="112" stroke="var(--text-2)" strokeWidth="2" />
              <rect x="48" y="112" width="24" height="16" rx="4" fill="var(--house)" stroke="var(--border)" strokeWidth="1.5" />
              <rect x="52" y="116" width="16" height="4" rx="2" fill="var(--window)" opacity="0.8" />
            </g>
          </motion.svg>
        )}
      </AnimatePresence>

      {/* Torre de painéis (Power BI) no horizonte */}
      <AnimatePresence>
        {hasPowerBi && (
          <motion.svg
            key="powerbi"
            className="ob-extra ob-extra-powerbi"
            viewBox="0 0 110 90"
            initial={{ opacity: 0, y: 14, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <rect x="14" y="14" width="82" height="54" rx="10" fill="var(--bg-1)" stroke="var(--xp)" strokeWidth="2.5" />
            <rect x="28" y="42" width="10" height="16" rx="2" fill="var(--accent)" />
            <rect x="44" y="32" width="10" height="26" rx="2" fill="var(--primary)" />
            <rect x="60" y="24" width="10" height="34" rx="2" fill="var(--xp)" />
            <rect x="76" y="36" width="8" height="22" rx="2" fill="var(--success)" />
            <line x1="55" y1="68" x2="55" y2="86" stroke="var(--tree)" strokeWidth="4" strokeLinecap="round" />
          </motion.svg>
        )}
      </AnimatePresence>

      {/* Placa "Café dos Dados" no vilarejo quando escolhe SQL */}
      <AnimatePresence>
        {hasSql && (
          <motion.svg
            key="sql-sign"
            className="ob-extra ob-extra-sql"
            viewBox="0 0 210 100"
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* postes de madeira */}
            <rect x="34" y="54" width="7" height="42" rx="2" fill="var(--tree)" />
            <rect x="168" y="54" width="7" height="42" rx="2" fill="var(--tree)" />
            {/* placa luminosa */}
            <rect x="14" y="14" width="182" height="46" rx="12" fill="var(--bg-1)" stroke="var(--accent)" strokeWidth="2.8" />
            {/* xícara / ícone de café */}
            <rect x="28" y="28" width="18" height="16" rx="4" fill="var(--primary)" />
            <path d="M46 31 h4 a3 3 0 0 1 0 8 h-4" fill="none" stroke="var(--primary)" strokeWidth="2.4" />
            <path d="M33 24 q2 -4 0 -6 M40 24 q2 -4 0 -6" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" fill="none" />
            <text
              x="58"
              y="42"
              fill="var(--text)"
              fontSize="14.5"
              fontWeight="700"
              fontFamily="var(--font-title)"
            >
              {t('scene.sqlSign')}
            </text>
          </motion.svg>
        )}
      </AnimatePresence>

      {/* Flâmula de planilhas (Excel) */}
      <AnimatePresence>
        {hasExcel && (
          <motion.svg
            key="excel-flag"
            className="ob-extra ob-extra-excel"
            viewBox="0 0 100 90"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <line x1="20" y1="12" x2="20" y2="86" stroke="var(--tree)" strokeWidth="4" strokeLinecap="round" />
            <rect x="24" y="16" width="60" height="42" rx="8" fill="var(--bg-1)" stroke="var(--success)" strokeWidth="2.4" />
            <g stroke="var(--success)" strokeWidth="1.6" opacity="0.85">
              <line x1="24" y1="30" x2="84" y2="30" />
              <line x1="24" y1="44" x2="84" y2="44" />
              <line x1="44" y1="16" x2="44" y2="58" />
              <line x1="64" y1="16" x2="64" y2="58" />
            </g>
          </motion.svg>
        )}
      </AnimatePresence>

      {/* Lanterna de código (Python) */}
      <AnimatePresence>
        {hasPython && (
          <motion.svg
            key="python-lantern"
            className="ob-extra ob-extra-python"
            viewBox="0 0 110 92"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <rect x="16" y="16" width="78" height="48" rx="12" fill="var(--bg-1)" stroke="var(--primary)" strokeWidth="2.5" />
            <text
              x="55"
              y="46"
              textAnchor="middle"
              fill="var(--primary)"
              fontSize="20"
              fontWeight="700"
              fontFamily="var(--font-code)"
            >
              {'</>'}
            </text>
            <line x1="55" y1="64" x2="55" y2="88" stroke="var(--tree)" strokeWidth="4" strokeLinecap="round" />
          </motion.svg>
        )}
      </AnimatePresence>

      {/* Lanternas no caminho quando a meta diária está definida */}
      <AnimatePresence>
        {showLanterns && (
          <motion.svg
            key="lanterns"
            className="ob-extra ob-extra-lanterns"
            viewBox="0 0 300 60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            {[42, 120, 196, 260].map((cx, i) => (
              <g key={cx}>
                <circle cx={cx} cy={30 + (i % 2) * 8} r="12" fill="var(--primary)" opacity="0.2" />
                <circle cx={cx} cy={30 + (i % 2) * 8} r="4.5" fill="var(--primary)" />
              </g>
            ))}
          </motion.svg>
        )}
      </AnimatePresence>
    </div>
  );
}
