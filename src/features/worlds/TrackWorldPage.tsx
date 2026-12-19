import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { buildCatalog } from '../learn/catalog';
import { saveLastChoice } from '../journey/recommend';
import { isWorldTrackId, type WorldTrackId, type WorldPhaseState } from './contract';
import { WorldView } from './WorldView';

const states = { available:'available', current:'current', completed:'done', locked:'locked', in_development:'planned' } as const satisfies Record<string, WorldPhaseState>;

export function TrackWorldPage({ forcedTrack }: { forcedTrack?: WorldTrackId }) {
  const params = useParams();
  const [query, setQuery] = useSearchParams();
  const navigate = useNavigate();
  const id = forcedTrack ?? params.trackId;
  const track = buildCatalog().find(t => t.id === id);
  if (!isWorldTrackId(id) || !track) return <Navigate to="/aprender" replace />;
  const titles = new Map(track.worlds.flatMap(w => w.phases.map(p => [p.id, p.title] as const)));
  const index = Number(query.get('mundo')) - 1;
  const world = track.worlds[index] ?? track.worlds.find(w => w.status === 'current') ?? track.worlds[0];
  const number = track.worlds.indexOf(world) + 1;
  const map = '/trilha/sql/mapa?mundo=' + number;
  return <WorldView key={world.id} trackId={id} worldId={world.id} title={world.title}
    subtitle={track.description}
    phases={world.phases.map(p => ({
      id: p.id,
      title: p.title,
      description: p.status === 'locked' && p.lockedBy?.length
        ? `${p.goal} Pré-requisito: ${p.lockedBy.map(key => titles.get(key) ?? 'fase anterior').join(', ')}.`
        : p.goal,
      state: states[p.status],
      boss: p.assessment,
      badge: p.review ? 'Revisão' : p.level === 'assisted' ? 'Com apoio' : p.level === 'independent' ? 'Sozinho' : undefined,
    }))}
    currentPhaseId={world.phases.find(p => p.status === 'current' || p.status === 'available')?.id ?? null}
    onOpenPhase={phaseId => {
      const phase = world.phases.find(p => p.id === phaseId);
      if (!phase || phase.status === 'locked' || phase.status === 'in_development') return;
      saveLastChoice({ trackId: track.id, worldId: world.id, phaseId: phase.id });
      navigate(phase.open);
    }}
    onExit={() => navigate('/aprender')}
    map3dHref={id === 'sql' && number <= 2 ? map : undefined}
    labHref={id === 'sql' ? '/laboratorio' : id === 'excel' ? '/excel' : undefined}
    worldSwitcher={track.worlds.length > 1 ? track.worlds.map((w,i) => ({
      id:w.id, label:'Mundo ' + (i+1), active:w.id === world.id, onSelect:() => setQuery({mundo:String(i+1)})
    })) : undefined} />;
}
export default TrackWorldPage;