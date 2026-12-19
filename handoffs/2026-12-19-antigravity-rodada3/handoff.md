# Handoff: Antigravity → Codex — Componentes React `BiomeMap` (Rodada 3)

- **Branch de código:** `antigravity/biomas-react-v3`
- **Commit SHA (código):** `8b5d59fb4258e995451216c2f9762d810c9363a0` (`8b5d59f`)
- **Base confirmada:** `origin/codex/integracao-missoes-v2` (`cec190f7623441040a3075fa5229adfa7aa3c1df`)
- **Alvo do PR:** `codex/integracao-missoes-v2` (nunca `main`)
- **Link para abrir PR de código:** https://github.com/ronnyjd00-alt/portal_aprendizagem/compare/codex/integracao-missoes-v2...antigravity/biomas-react-v3?expand=1

---

## 1. Feito

Convertida a experiência de `public/biomas-v2.html` em componentes React + TypeScript reutilizáveis e leves, usando **CSS Modules** (sem tocar em CSS global, rotas, `Lab.tsx`, preview original nem mapa 3D atual) e **zero dependências novas**.

### Arquivos criados na branch `antigravity/biomas-react-v3` (`48,88 KB` fonte bruto em `src/features/biomas/`)
- `src/features/biomas/types.ts` (`1.507 B`) — `BiomeId`, `BiomePhase`, `BiomePhaseState`, `BiomeViewMode`, `BiomeMapProps`
- `src/features/biomas/layout.ts` (`4.305 B`) — `BIOME_META`, `computeRouteCoords` (comprimentos variáveis: `0`, `1`, `4`, `5`, `6`, `10`, `N`), `computeFrameHeight`, `computeLayoutMode`, `findCurrentIndex`, `clampPhaseIndex`
- `src/features/biomas/BiomeArtwork.tsx` (`12.196 B`) — SVG inline leve para **Arquipélago nas Nuvens** (ilhas ascendentes, pontes, cachoeiras, Observatório Celeste), **Floresta dos Rios** (duas nascentes convergentes, clareiras, pinheiros, vaga-lumes, Farol das Águas) e `RubiMarkerSvg` (com `useId()` para evitar colisão de gradientes)
- `src/features/biomas/BiomeList.tsx` (`3.176 B`) — modo **Lista 2D** acessível compartilhando exatamente as mesmas props
- `src/features/biomas/BiomeMap.tsx` (`15.363 B`) — componente principal exportado com `biome`, `phases`, `currentId`, `onSelect(id)`, `onExit`, `reducedMotion` (+ opcionais `title`, `onBiomeChange`, `theme`, `initialView`, `className`), **sem XP simulado e sem segunda fonte de progresso**
- `src/features/biomas/BiomeMap.module.css` (`13.151 B`) — estilos isolados, alvos `>= 44×44px`, rótulos sem truncamento, suporte a `prefers-reduced-motion` e paisagem curta (`800×360`)
- `src/features/biomas/index.ts` (`355 B`) — barrel de exportação
- `tests/biomas.test.ts` — 7 testes unitários e de renderização (`react-dom/server`)

---

## 2. Validação

### Automatizada (worktree isolado `antigravity/biomas-react-v3`)
- `npm test`: **14 arquivos, 367/367 testes passando** (inclui 7 novos em `tests/biomas.test.ts`).
- `npm run build` (`tsc --noEmit && vite build`): **0 erros**, `1199` módulos transformados em `1.91s`.
- `git diff --cached --check`: sem erros de espaço em branco.
- **Escopo verificado:** apenas `src/features/biomas/` (7 arquivos) e `tests/biomas.test.ts` (1 arquivo).

### Visual e responsiva (página temporária removida antes do commit, Chrome headless CDP)
Evidências salvas localmente em `C:/Users/Roni/Documents/Codex/2026-12-18/chat-tudo/outputs/antigravity/v3-evidencias/`:

| Arquivo | Viewport | Caso | Overflow horiz. | Botões `< 44px` | Estouro botão bioma | Etapas |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: |
| `v3-320x568-cloud-6.png` | `320×568` | Arquipélago · Dia | `false` | `0` | `0` | `6` (`a1..a6`) |
| `v3-360x800-river-5.png` | `360×800` | Floresta · Noite | `false` | `0` | `0` | `5` (`b1..b5`) |
| `v3-390x844-cloud-10.png` | `390×844` | Arquipélago · Dia | `false` | `0` | `0` | `10` |
| `v3-800x360-river-4.png` | `800×360` | Floresta · Paisagem | `false` | `0` | `0` | `4` (`c1..c4`) |
| `v3-1440x900-cloud-10.png` | `1440×900` | Arquipélago · Desktop | `false` | `0` | `0` | `10` |
| `v3-360x800-lista-river-6.png` | `360×800` | Troca p/ Floresta em Lista 2D | `false` | `0` | `0` | `6` (manteve Lista 2D) |

- **Aviso observado no harness:** `404` único de `/favicon.ico` na página temporária mínima (zero erros JS/React).

---

## 3. Exemplo de Integração com os IDs Reais do Laboratório (`src/lab/Lab.tsx`)

```tsx
import { useMemo, useState } from 'react';
import { BiomeMap, type BiomeId, type BiomePhase } from '../features/biomas';

// IDs reais de handoffs/2026-12-19-claude-missoes-v2/missoes.json:
// - missao-a-clientes-sem-pedido (6): a1, a2, a3, a4, a5, a6
// - missao-b-where-group-having  (5): b1, b2, b3, b4, b5
// - missao-c-transferencia-biblioteca (4): c1, c2, c3, c4
export function LabBiomeView({ mission, doneMap, onOpenStep, onExit }: Props) {
  const [biome, setBiome] = useState<BiomeId>('cloud');

  const phases: BiomePhase[] = useMemo(() => {
    const firstPending = mission.decisoes.findIndex((d) => !doneMap[d.id]);
    return mission.decisoes.map((d, i) => ({
      id: d.id,
      title: d.fase.replace('_', ' '),
      subtitle: d.id.toUpperCase(),
      badge: doneMap[d.id] || undefined,
      boss: i === mission.decisoes.length - 1,
      state: doneMap[d.id]
        ? 'done'
        : firstPending === i
          ? 'current'
          : firstPending === -1
            ? 'done'
            : 'locked',
    }));
  }, [mission.decisoes, doneMap]);

  const currentId = phases.find((p) => p.state === 'current')?.id ?? phases[0]?.id ?? null;

  return (
    <BiomeMap
      biome={biome}
      title={mission.titulo.pt}
      phases={phases}
      currentId={currentId}
      onBiomeChange={setBiome}
      onSelect={(stepId) => onOpenStep(mission.id, stepId)}
      onExit={onExit}
    />
  );
}
```

---

## 4. Evolução 3D Futura (sem carregar WebGL no modo leve)

1. **Contrato único:** manter `BiomeMapProps` (`biome`, `phases`, `currentId`, `onSelect`, `onExit`, `reducedMotion`) como fachada comum.
2. **Carregamento preguiçoso por camada:** usar `BiomeMap` (SVG/HTML, `~49 KB` bruto) como padrão em `economy`, `low`, `prefers-reduced-motion`, sem WebGL ou primeira visita mobile.
3. **Chunk 3D separado:** apenas quando o usuário ativar `"Modo 3D"` (ou `high`/`medium` com WebGL OK), carregar `React.lazy(() => import('./BiomeScene3D'))` com `platformer-kit` + `space-kit` (Arquipélago) ou `pirate-kit` + `watercraft-kit` (Floresta dos Rios) via `Meshopt` + WebP `512px`.
4. **Descarte seguro:** chamar `useGLTF.clear(url)` apenas para assets exclusivos ao trocar de bioma e cair automaticamente para `BiomeMap` (SVG/Lista 2D) em `webglcontextlost`.

---

## 5. Riscos, Limitações e Pendências

- **Risco 1 — Autenticação do `gh` CLI:** neste ambiente `gh auth status` retornou não autenticado, então os PRs não puderam ser abertos automaticamente por CLI; as duas branches foram publicadas no GitHub e os links diretos de criação de PR estão informados no handoff/resposta.
- **Risco 2 — Sem teste em aparelho físico real:** validação feita em Chrome headless (`320–1440px`); recomenda-se smoke test em Android real + iOS Safari (safe-area) e leitores de tela.
- **Risco 3 — `reducedMotion` e tema no `Lab`:** o `Lab.tsx` atual não expõe seletor de tema próprio; `BiomeMap` herda automaticamente `[data-theme]` do documento com fallback claro seguro.
- **Para quem / o que fazer:**
  - **Codex:** revisar e mesclar o PR de código (`antigravity/biomas-react-v3` → `codex/integracao-missoes-v2`), ligar `BiomeMap` dentro de `Lab.tsx` (sem manter `iframe` depois da validação) usando `done` de `portal.laboratorio.v2` como fonte única.
  - **Roni:** abrir/aprovar os 2 PRs para `codex/integracao-missoes-v2` (código e este handoff).
