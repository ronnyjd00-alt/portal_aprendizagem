# Handoff — Excel Mundo Visual (`antigravity/excel-mundo-visual`)

- **Base:** `origin/main` @ `a73892d`
- **Branch:** `antigravity/excel-mundo-visual`
- **Escopo alterado:** `src/features/biomas/{types.ts,i18n.ts,layout.ts,BiomeArtwork.tsx}`, `src/features/excel/map/{excelMapAdapter.ts,ExcelWorldMap.tsx,index.ts}`, `tests/excel-map.test.ts`, `tests/biomas.test.ts` (2 asserções de altura `portrait` atualizadas) e este handoff + capturas.
- **Preservados intactos:** motor de fórmulas (`engine.ts`), `missions.ts`, `progress.ts`, `ExcelLab.tsx`, laboratório SQL, `src/App.tsx` e `package.json` (zero novas dependências).

## O que foi entregue
- **Novo bioma `city` (`Distrito das Planilhas` / `Spreadsheet District` / `Distrito de las Hojas`)** em SVG inline leve dentro de `src/features/biomas/`:
  - Skyline urbano com fachadas em grade de planilha, tons esmeralda de Excel (temas Dia e Noite), quiosque/loja na largada e **Torre das Planilhas** na etapa final (`boss`).
  - Topologia própria em desktop, retrato e paisagem curta, sem alterar `ALL_BIOMES` (`cloud`, `river`, `observatory`) do laboratório SQL.
- **Adaptador read-only e componente `<ExcelWorldMap />` (`src/features/excel/map/`):**
  - Conecta as **5 missões reais** de `MISSIONS` seguindo a regra exata de `ExcelLab.tsx`: missão `i` abre se `i === 0` ou `i - 1` concluída.
  - Mostra **fase atual** (`current`), **concluídas** (`done` com badge `Sozinho`, `Com apoio` ou `Em outro assunto`) e **bloqueadas** (`locked`).
  - Relê `EXCEL_KEY` (`portal.excel.mundo1.v1`) automaticamente em `focus`, `visibilitychange`, `storage` e `popstate` e dispara aviso breve de conquista quando o total concluído aumenta.
  - Suporta **quantidade variável de missões** (`missions` prop opcional, testado com `0, 3, 5, 7, 10`).
  - Inclui **Lista 2D acessível** integrada sem WebGL.

## Integração da rota de Excel (para o Codex)
`src/App.tsx` não foi alterado conforme escopo. Para ativar o mapa em `/trilha/excel/mapa` (e/ou ao abrir `/excel`):

```tsx
const ExcelWorldMap = lazy(() =>
  import('./features/excel/map').then((m) => ({ default: m.ExcelWorldMap })),
);

// Exemplo de rota:
<Route
  path="/trilha/excel/mapa"
  element={
    <ExcelWorldMap
      onSelectMission={(missionId) => navigate(`/excel?missao=${encodeURIComponent(missionId)}`)}
      onExit={() => navigate('/inicio')}
    />
  }
/>
```

## Capturas (celular e desktop)
- `capturas/excel-mapa-320x568-dia.png` (`320×568` Dia, mapa)
- `capturas/excel-mapa-390x844-dia.png` (`390×844` Dia, mapa com progresso `2/5`)
- `capturas/excel-lista-390x844-dia.png` (`390×844` Dia, Lista 2D acessível com `3/5` e badges)
- `capturas/excel-mapa-1440x900-noite.png` (`1440×900` Noite, skyline completo e Torre das Planilhas)

## Testes e limitações
- `npx vitest run tests/excel-map.test.ts tests/biomas.test.ts tests/biomas-adapter.test.ts`: **19/19 PASS**
- `npx tsc --noEmit`: **PASS**
- **Chrome headless (emulação, não aparelho físico):** `320×568`, `390×844` (mapa e lista) e `1440×900` (noite) com `0` erros de console/JS, `0` overflow X, `0` botões `< 44×44 px`, `0` `<canvas>`, navegação por teclado validada (`ArrowUp` / seleção de `x3-se`) e atualização automática de `2/5` → `3/5` após `focus`.
- **Limitações:**
  1. `ExcelLab.tsx` ainda não lê `?missao=<id>` automaticamente (o Codex pode ligar esse query param ao integrar a rota `/trilha/excel/mapa`).
  2. Em `320×568`, o título do cabeçalho `Excel · Distrito das Planil...` trunca com reticências por falta de largura; o nome completo aparece na etapa/lista.
  3. Validação executada em emulação Chrome headless, não em aparelho físico Android/iOS.
