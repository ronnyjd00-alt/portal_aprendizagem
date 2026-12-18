# Desempenho e Orçamento de Qualidade — Portal de Aprendizagem

Este documento registra as medições **antes e depois** das otimizações de desempenho (Mapa 3D + site inteiro) na branch `antigravity/desempenho` e define as regras permanentes para próximos mundos e recursos.

---

## 1. Resumo Antes × Depois

| Métrica | Antes (`main` / `mapa-licoes-novas`) | Depois (`antigravity/desempenho`) | Meta |
|---|---:|---:|---:|
| Chunk inicial JS (`dist/assets/index-*.js`) | **813,3 KB** raw (**256,5 KB gzip**) | **485,3 KB** raw (**160,1 KB gzip**) | `<= 200 KB gzip` |
| `sql.js` no carregamento inicial | Carregado no bundle inicial | Carregamento sob demanda ao abrir lição (`19,55 KB gzip` + WASM `340,69 KB gzip`) | Lazy |
| Conteúdo `w1` (21 lições pt/en/es) no chunk inicial | Embutido em `index-*.js` | Separado em chunk lazy `w1-*.js` (`94,21 KB gzip`) | Lazy |
| Modelos GLB do Mundo 1 (`public/models/*.glb`) | `2,07 MB` (37 GLBs meshopt + WebP) | `2,07 MB` (reutilizados em todos os níveis) | `<= 3 MB` |
| `pointLight` dinâmicas no cenário (Noite) | **13** (`PhaseMarker` + 7 lanternas + 5 marcos) | **2** (fase ativa + portão do Castelo; lanternas/fogueira/café/ponte com `AdditiveGlow`) | `<= 4` |
| Loop de renderização 3D | Contínuo (`always`, 60 fps mesmo parado ou em aba oculta) | Sob demanda (`frameloop="demand"`), pausa total com aba oculta e taxa adaptada (`60/30/20 fps` ou `0` em redução de movimento) | GPU ociosa quando parado |
| Adaptação automática | Nenhuma | `detectInitialQuality()` + `PerformanceMonitor` + seletor no Perfil | `>= 30 fps` em fracos / `60 fps` em médios |

---

## 2. Os 4 Níveis de Qualidade (`src/features/map3d/quality.ts`)

| Nível | DPR máx. | Sombras dinâmicas | Antialias | Vegetação visível | Ambiente animado | Draw calls (medido) | Triângulos (medido) |
|---|---:|---|---|---:|---:|---:|---:|
| **Alta (`high`)** | `1.5` | Direcional `1024×1024` | Sim | `100%` | `60 fps` | `152` | `366k` |
| **Média (`medium`)** | `1.25` | Direcional `512×512` | Não | `60%` | `30 fps` | `152` | `285k` |
| **Baixa (`low`)** | `1.0` | Sombras falsas em 1 `InstancedMesh` (`BakedTreeShadows`) | Não | `35%` | `20 fps` (sem partículas) | `148` | `231k` |
| **Economia (`economy`)** | `1.0` | Lista 2D em cards sobre imagem estática `/models/valley-economy.webp` (`121 KB`) | N/A | `0%` (sem WebGL) | `0` | `0` | `0` |

Capturas dos 4 níveis salvas em `docs/capturas/desempenho/`:
- `qualidade-alta.png`
- `qualidade-media.png`
- `qualidade-baixa.png`
- `qualidade-economia.png`

---

## 3. Otimizações de Rede, Cache e Entrega

- **Rotas sob demanda (`React.lazy`)**: `Home`, `TracksPage`, `PracticePage`, `TrackPage`, `ProfilePage`, `LegalPage`, `Onboarding`, `SqlMap3DPage` e `DevUi` carregados sob demanda em `src/App.tsx`.
- **SQLite sob demanda**: `src/engine/sql.ts` importa `sql.js` e `sql-wasm-browser.wasm` dinamicamente apenas quando o aluno abre uma lição/revisão.
- **Cabeçalhos de cache (`public/_headers`)**: cache imutável de 1 ano (`Cache-Control: public, max-age=31536000, immutable`) para `/assets/*`, `/models/*` e `/mascot/*`.
- **Trava automática de bundle (`scripts/check-bundle.mjs` / `npm run check:bundle`)**: falha o CI/build caso o chunk inicial `index-*.js` ultrapasse **200 KB gzip**.

---

## 4. Regras Obrigatórias para o Futuro

1. **Orçamento por cena 3D**: `<= 150` draw calls, `<= 400 mil` triângulos visíveis, `<= 4` luzes dinâmicas (`pointLight`), texturas `<= 1024 px` em WebP e mapa de sombra `<= 1024`.
2. **Nada de `pointLight` nova sem aprovação**: brilhos decorativos (lanternas, tochas, cristais, janelas) devem usar material emissivo ou halo aditivo (`AdditiveGlow`).
3. **Cada mundo novo entra como chunk lazy**: proibido importar JSONs pesados ou novos mundos no ponto de entrada (`src/App.tsx` ou `index-*.js`); valide sempre com `npm run build && npm run check:bundle`.
4. **Respeito ao nível de qualidade e acessibilidade**: toda animação contínua deve respeitar `preset.envFps`, pausar com aba oculta e parar quando `prefers-reduced-motion` estiver ativo; objetos repetidos devem usar `InstancedMesh` (`PropGroup`).
