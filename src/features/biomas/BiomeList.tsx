import { RubiMarkerSvg } from './BiomeArtwork';
import { BIOME_META } from './layout';
import type { BiomeId, BiomePhase } from './types';
import styles from './BiomeMap.module.css';

interface BiomeListProps {
  biome: BiomeId;
  phases: readonly BiomePhase[];
  currentId: string | null;
  onSelect: (phase: BiomePhase, index: number) => void;
}

export function BiomeList({ biome, phases, currentId, onSelect }: BiomeListProps) {
  const meta = BIOME_META[biome];

  return (
    <section className={styles.listView} aria-label={`Lista 2D acessível de ${meta.title}`}>
      <div className={styles.listInner}>
        <div className={styles.listHead}>
          <RubiMarkerSvg size={52} />
          <div>
            <h2>{meta.title} — Lista 2D</h2>
            <p>Mesma progressão do mapa, sem depender de WebGL ou arrastar.</p>
          </div>
        </div>

        {phases.length === 0 ? (
          <div className={styles.emptyState}>Nenhuma etapa disponível neste bioma.</div>
        ) : (
          phases.map((phase, idx) => {
            const isCurrent = phase.id === currentId || phase.state === 'current';
            const effectiveState = isCurrent && phase.state !== 'locked' ? 'current' : phase.state;
            const discClass =
              effectiveState === 'done'
                ? styles.stateDone
                : effectiveState === 'current'
                  ? styles.stateCurrent
                  : styles.stateLocked;
            const cardClass =
              effectiveState === 'done'
                ? styles.cardDone
                : effectiveState === 'current'
                  ? styles.cardCurrent
                  : styles.cardLocked;

            return (
              <div key={phase.id} className={`${styles.card} ${cardClass}`}>
                <span className={`${styles.disc} ${discClass}`} aria-hidden="true">
                  {effectiveState === 'done' ? '★' : effectiveState === 'locked' ? '🔒' : idx + 1}
                </span>
                <div className={styles.cardInfo}>
                  <strong>
                    {phase.boss ? '🏁 ' : ''}
                    {idx + 1}. {phase.title}
                  </strong>
                  {(phase.subtitle || phase.badge) && (
                    <small>
                      {phase.subtitle}
                      {phase.subtitle && phase.badge ? ' · ' : ''}
                      {phase.badge}
                    </small>
                  )}
                </div>
                <button
                  type="button"
                  className={`${styles.btn} ${effectiveState === 'current' ? styles.btnPrimary : ''}`}
                  disabled={effectiveState === 'locked'}
                  aria-label={`${effectiveState === 'done' ? 'Rever' : effectiveState === 'current' ? 'Abrir' : 'Bloqueada'} etapa ${idx + 1}: ${phase.title}`}
                  onClick={() => onSelect(phase, idx)}
                >
                  {effectiveState === 'done' ? 'Rever' : effectiveState === 'current' ? 'Abrir' : 'Bloq.'}
                </button>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
