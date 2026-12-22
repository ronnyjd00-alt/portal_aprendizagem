import type { PhaseDef, TrackDef } from '../types';
import { MISSIONS } from '../../excel/missions';
import { MISSIONS2 } from '../../excel/missions2';
import { MISSIONS3 } from '../../excel/missions3';

/** Excel no catálogo: cada missão do laboratório existente é uma fase (progresso em portal.excel.mundo1.v1). */
const mk = (list: typeof MISSIONS, prev?: string, worldGate?: string): PhaseDef[] => list.map((m, i) => ({
  id: m.id, title: m.title, goal: m.goal.split('. ')[0].replace(/\.$/, '') + '.', minutes: m.transfer ? 12 : 8, source: 'excel' as const, assessment: !!m.transfer, lesson: [], 
  activities: [{ kind: 'excel' as const, id: m.id + '-a', concept: m.concept, missionId: m.id, prompt: m.goal }],
  recovery: m.id === 'w3-5-papelaria' || m.id === 'w3-6-categorias' ? ['w3-7-academia'] : undefined,
  requires: i === 0 ? (worldGate ? [worldGate] : prev ? [prev] : undefined) : [list[i - 1].id],
}));

export const excelTrack: TrackDef = {
  id: 'excel', title: 'Excel', instructionLang: 'pt',
  description: 'Fórmulas de planilha: somar, tirar média, decidir com SE, copiar fórmulas, contar, buscar valores e lidar com erros.',
  objectives: ['SOMA e MÉDIA', 'SE e porcentagem', 'Referências relativas e absolutas', 'CONT.SE, SOMASE e SOMASES', 'PROCV e SEERRO', 'Divisão por zero e planilha de negócio'],
  estimateNote: 'Tempos são estimativas.',
  engine: { kind: 'excel-sim', simulated: true, note: 'Simulador próprio: aceita SOMA, MÉDIA, SE, CONT.SE, SOMASE, SOMASES, PROCV e SEERRO (nomes em português ou inglês). Outras funções, datas, matrizes e formatação não existem aqui. Não substitui o Excel.' },
  sources: [
    { title: 'Microsoft: função SUM', url: 'https://support.microsoft.com/en-us/office/sum-function-043e1c7d-7726-4e80-8f32-07b23e057f89' },
    { title: 'Microsoft: função IF', url: 'https://support.microsoft.com/en-us/office/if-function-69aed7c9-4e8a-4755-a9bc-aa8bbff73be2' },
    { title: 'Microsoft: função VLOOKUP', url: 'https://support.microsoft.com/en-us/excel/functions/vlookup-function' },
    { title: 'Microsoft: operadores e precedência', url: 'https://support.microsoft.com/en-us/office/calculation-operators-and-precedence-in-excel-48be406d-4975-4d31-b2b8-7af9e0e2878a' },
  ],
  route: '/excel',
  worlds: [
    { id: 'xl-w1', title: 'Mundo 1 · Fórmulas básicas', description: 'SOMA, MÉDIA, SE e referências.', phases: mk(MISSIONS) },
    { id: 'xl-w2', title: 'Mundo 2 · Contar, somar e buscar', description: 'CONT.SE, SOMASE, SOMASES, PROCV, SEERRO.', phases: mk(MISSIONS2, undefined, 'x3-se') },
    { id: 'xl-w3', title: 'Mundo 3 · Contas do dia a dia', description: 'Porcentagem, parênteses, divisão por zero e uma planilha de negócio.', phases: mk(MISSIONS3, undefined, 'x3-se') },
  ],
};
