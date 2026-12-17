import { trackById, type TrackId } from '../../shared/profile';

export function TrackIcon({ id, size = 44 }: { id: TrackId; size?: number }) {
  const t = trackById(id);
  return (
    <span
      className="track-icon"
      style={{ width: size, height: size, color: t.color, background: `color-mix(in srgb, ${t.color} 16%, transparent)`, fontSize: size * 0.36 }}
      aria-hidden
    >
      {t.code}
    </span>
  );
}
