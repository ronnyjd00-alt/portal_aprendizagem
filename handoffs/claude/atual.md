Branch claude/transferencia-aplicada-v3 (base main dee944e). Remota da branch; NÃO mesclada nem publicada.
Código: 73f5373. npm test 618/618 (38 arquivos), build ok, bundle 163,5 KB gzip. Teste manual Playwright 360 px sob base /portal_aprendizagem/ com #/ (SQL, Python, conversa, Excel por missão + refresh): sem erro de console.
Concluído:
- SQL sq-9 (liga: prever INNER JOIN, consultar, depurar NULL no WHERE) e sq-10 (locadora: contagem, ordem, empate). 3 bases independentes (homônimos, duplicata, NULL, fronteiras, zero resultado). Aceita NOT EXISTS/IN/LEFT JOIN equivalentes.
- Excel w3-5..w3-7 (papelaria com fórmula defeituosa copiada visível, categorias + decisão, transferência academia com taxa em outra célula). Mission ganhou campos opcionais broken e decision.
- Python py-13 (passo a passo REAL via runPython trace) e Power BI bi-9 (números calculados dos dados; filtro muda denominador).
- Inglês/espanhol en-9/10, es-9/10: conversas ramificadas (dialogue) e escrita por intenção (write); ñ e negação tratados.
- Retenção: PhaseDef.recovery (variante real recupera "com apoio"; mesmo enunciado não promove), runId idempotente, skill/review, reviewSuggestions (opcional, não bloqueia).
Rotas: /aprender/<id>; Excel /excel?missao=<id>. buildCatalog só aditivo (PhaseView.recoveredBy).
Limites: dados reservados dos casos SQL ficam no bundle (não é segredo no cliente); guardSql recusa RECURSIVE/PRAGMA/ATTACH/ZEROBLOB porque sql.js não interrompe; avaliador de escrita é por padrões e pode recusar fraseados raros; sem áudio/pronúncia; Python é simulador restrito; Power BI é simulação.
Fontes consultadas: sqlite.org/lang_select; support.microsoft.com IF e precedência; learn.microsoft.com explore-fundamentals-data-visualization; docs.python.org tutorial controlflow; coe.int CEFR global scale (A1); cvc.cervantes.es plan_curricular índice; learnenglish.britishcouncil.org A1. Não consultadas: demais URLs do catálogo.
Próximo: Codex integrar /aprender e progressSummary; Antigravity estilizar player (classes ln-*); mensagens genéricas do motor em EN/ES não feitas.
