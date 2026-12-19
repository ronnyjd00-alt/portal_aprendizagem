import { useNavigate, useParams } from 'react-router-dom';
import { LearnPlayer } from './LearnPlayer';

/** Rota /aprender/:phaseId — abre uma fase pelo id estável. Voltar leva ao hub (o mapa pode trocar o destino). */
export function LearnPlayerRoute() {
  const { phaseId = '' } = useParams();
  const navigate = useNavigate();
  return <LearnPlayer key={phaseId} phaseId={phaseId} onExit={() => navigate('/aprender')} />;
}
