# Handoff: Claude → Antigravity/Codex: catálogo pedagógico

Branch: `claude/catalogo-pedagogico-v1` (base main a73892d + Excel Mundo 2). Não mesclei nada.

## Feito (81 fases)
| Trilha | Fases | Como abrir | Motor |
|---|---|---|---|
| SQL | 21 antigas + 8 do "caminho curto" (sq-1..sq-8) | antigas `/trilha/sql/mapa`; novas `/aprender/sq-N` | SQLite real (sql.js), 3 bases |
| Excel | 16 (x1-x5, w2-1..7, w3-1..4) | `/excel` | simulador próprio (sem eval) |
| Python | 12 (py-1..12) | `/aprender/py-N` | simulador restrito, NÃO é Python real |
| Power BI | 8 (bi-1..8) | `/aprender/bi-N` | simulação conceitual, sem DAX |
| Inglês | 8 (en-1..8) | `/aprender/en-N` | estático; áudio pendente |
| Espanhol | 8 (es-1..8) | `/aprender/es-N` | estático; áudio pendente |
Hub simples: `/aprender`. Última fase de cada trilha nova = avaliação em situação diferente, com relatório do que revisar.

## Contrato para o mapa
`buildCatalog(state?, external?) → TrackView[]` (src/features/learn/catalog.ts, tipos em types.ts). Trilha → mundos → fases com `id` estável, `status` (available|current|completed|locked|in_development), `level` (completed|assisted|independent|transfer), `minutes` (estimativa), `assessment`, `lockedBy`, `review` (sugestão, nunca bloqueia) e `open` (rota). Uma fase `current` por trilha. `findPhase(id)` abre por id; `<LearnPlayer phaseId onExit onDone/>` joga; voltar ao mundo = `onExit`/rota `/aprender`. Fase `inDevelopment: true` aparece como tal e o player recusa abrir. Excel e SQL antigo continuam gravando no progresso deles (lidos só para leitura). Progresso novo: `portal.learn.v1` (v1; JSON inválido/versão desconhecida → vazio; campos ruins descartados; armazenamento indisponível → aviso, sem quebrar). Nada de resposta digitada é gravada.
Pendente de integração visual (Antigravity): mapa 3D usar `buildCatalog`; `open` de Excel/SQL antigo aponta só para a rota da trilha (sem deep link por missão). Codex: `progressSummary.ts` ainda lista só 5 ids de Excel; ligar `/aprender` à navegação (App.tsx só ganhou 2 rotas).

## Correção e pedagogia
Jornada por fase: explicação → previsão/tentativa → atividade → erro com causa → caso diferente. SQL/Excel/Python validam com dados escondidos (aceita equivalentes, recusa resposta memorizada, valor fixo, ordem de inserção). Dica nunca revela a resposta (testado). Resposta repetida errada não conta como novo erro nem promove; acerto após dica/erro = "com apoio". Falha técnica (sql.js não carrega) não conta como erro. "Dominado" = 2 acertos sozinhos e nenhum erro → oferece pular para a última atividade (só conclui ao acertá-la).

## Limites (importante)
- Python: simulador restrito, sem import, class, dict, tuple, fatiamento, try; limites de passos/saída/recursão; mostrado na UI. Não alegar Python real.
- Excel: só SOMA, MÉDIA, SE, CONT.SE, SOMASE, SOMASES, PROCV, SEERRO; sem datas/matrizes. Separador `;` ⇒ regras pt-BR.
- Power BI: sem DAX nem Desktop. Inglês/espanhol: introdutório, sem promessa de fluência/certificação; áudio pendente.
- Cargas de tempo são estimativas, não medidas com alunos.

## Fontes
Verificadas (acessadas em 19/12): sqlite.org lang_select; support.microsoft.com IF e precedência de operadores; learn.microsoft.com explore-fundamentals-data-visualization; learnenglish.britishcouncil.org A1; docs.python.org tutorial controlflow. NÃO conseguidas verificar (rede): SQLite aggfunc/with, PostgreSQL queries-table-expressions, Microsoft SUM/VLOOKUP, demais módulos Learn, Cervantes plano curricular (URLs vieram de buscas ou de memória). Conteúdo é original; nenhuma cópia de terceiros.

## Testes
`npx vitest run`: 553 passando (31 arquivos). `tsc` limpo, build ok, bundle inicial 163,3 KB gzip (limite 200). Novos: learn-python (24), learn-content, learn-sql (5, sql.js real, 3 bases, equivalentes, errados, ordem invertida), learn-catalog (estados, migração/dados inválidos, storage quebrado), learn-quality (dicas, posição da certa, 5 personas: iniciante, usa dicas, erra-e-aprende, avançado, quem volta), learn-player (render de todas as fases), excel-mundo3. Manual (Playwright, 360 px): hub, sq-1 certo/errado/certo, py-1 com aviso de simulação, sem overflow e sem erros de console. Não testei toque/arrastar real em celular nem leitor de tela.

## Riscos
Trilhas de idioma/Power BI são curtas (8 fases) e sem revisão por professor; avaliar com pessoas. Fontes não verificadas acima. Visual do player/hub é funcional, não final.
