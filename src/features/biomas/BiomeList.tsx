import { RubiMarkerSvg } from './BiomeArtwork';
import { BIOMAS_COPY } from './i18n';
import type { BiomeId, BiomeLocale, BiomePhase, BiomePhaseState } from './types';
import styles from './BiomeMap.module.css';

interface BiomeListProps {
  biome: BiomeId;
  phases: readonly BiomePhase[];
  currentId: string | null;
  locale?: BiomeLocale;
  cardRefs?: React.MutableRefObject<(HTMLButtonElement | null)[]>;
  onSelect: (phase: BiomePhase, index: number) => void;
}

function resolveState(phase: BiomePhase, currentId: string | null): BiomePhaseState {
  if (phase.state === 'locked') return 'locked';
  if (phase.id === currentId || phase.state === 'current') return 'current';
  return phase.state;
}

export function BiomeList({ biome, phases, currentId, locale = 'pt', cardRefs, onSelect }: BiomeListProps) {
  const copy = BIOMAS_COPY[locale];
  const meta = copy.biomes[biome];

  return (
    <section className={styles.listView} aria-label={`${meta.title} — ${copy.listSuffix}`}>
      <div className={styles.listInner}>
        <div className={styles.listHead}>
          <RubiMarkerSvg size={50} />
          <div>
            <h2>
              {meta.title} — {copy.listSuffix}
            </h2>
            <p>{copy.listIntro}</p>
          </div>
        </div>

        {phases.length === 0 ? (
          <div className={styles.emptyState}>{copy.emptyList}</div>
        ) : (
          phases.map((phase, idx) => {
            const effectiveState = resolveState(phase, currentId);
            const discClass =
              effectiveState === 'done'
                ? styles.stateDone
                : effectiveState === 'current'
                  ? styles.stateCurrent
                  : effectiveState === 'available'
                    ? styles.stateAvailable
                    : styles.stateLocked;
            const cardClass =
              effectiveState === 'done'
                ? styles.cardDone
                : effectiveState === 'current'
                  ? styles.cardCurrent
                  : effectiveState === 'available'
                    ? styles.cardAvailable
                    : styles.cardLocked;
            const statusText = copy.states[effectiveState];
            const ctaLabel =
              effectiveState === 'done'
                ? copy.reviewBtn
                : effectiveState === 'locked'
                  ? copy.lockedBtn
                  : copy.openBtn;

            return (
              <div key={phase.id} className={`${styles.card} ${cardClass}`}>
                <span className={`${styles.disc} ${discClass}`} aria-hidden="true">
                  {effectiveState === 'done'
                    ? '★'
                    : effectiveState === 'locked'
                      ? '🔒'
                      : idx + 1}
                </span>
                <div className={styles.cardInfo}>
                  <strong>
                    {phase.boss ? '🏁 ' : ''}
                    {idx + 1}. {phase.title}
                  </strong>
                  {phase.subtitle && <small>{phase.subtitle}</small>}
                  <div className={styles.cardTags}>
                    <span className={styles.tagState}>{statusText}</span>
                    {phase.badge && <span className={styles.tagState}>{phase.badge}</span>}
                    {phase.reviewSuggested && <span className={styles.chipReview}>{copy.reviewBadge}</span>}
                  </div>
                </div>
                <button
                  ref={(el) => {
                    if (cardRefs) cardRefs.current[idx] = el;
                  }}
                  type="button"
                  className={`${styles.btn} ${effectiveState === 'current' ? styles.btnPrimary : ''}`}
                  disabled={effectiveState === 'locked'}
                  aria-current={effectiveState === 'current' ? 'step' : undefined}
                  aria-label={copy.stepAria(idx + 1, phase.title, statusText, Boolean(phase.reviewSuggested))}
                  onClick={() => onSelect(phase, idx)}
                >
                  {ctaLabel}
                </button>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
