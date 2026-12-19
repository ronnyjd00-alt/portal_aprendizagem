# Handoff Claude V4: Excel jogável
Branch: claude/excel-interativo-v4 · código: 75389a0 (handoff vem depois, em commit próprio) · base: 0cf7b9d.
Estado: IMPLEMENTADO na branch; NÃO integrado na main; NÃO publicado.

## Feito
- Bloco 1, x1-total: toque primeiro/último, função SOMA/MÉDIA, barra de composição, Desfazer, Limpar seleção, Calcular; resultado aparece em B7; fatos lidos da planilha (linha fora, texto, vazio, circular). Cálculo válido que responde outra pergunta é distinguido de fórmula inválida.
- Bloco 2 (src/features/excel/play/): range (x1, x2), SE com previsão e > vs >= (x3), copiar para baixo com trava $ por referência (x4), CONT.SE/SOMASE com critério e linhas marcadas (w2-1, w2-3), fórmula livre com inserção de referência (demais). Tudo gera texto de fórmula e passa por checkFormula, igual à digitação. Copiar só mostra efeito; só Conferir/Calcular registra.
- Bloco 3: decision.required (campo novo, aditivo). w3-6 exige a decisão certa para concluir (quem já passou não é rebaixado; para eles é opcional). w3-5 ganhou decisão OPCIONAL. w3-7 não tem decisão. Alterar a fórmula invalida decisão pendente; onComplete sai 1 vez por missão (ExcelLab.fired). w3-5 mostra ✗ na grade e o quadro "Fórmula atual" com o valor esperado.
- Bloco 4: dica por diagnose existente; exemplo resolvido agora é botão "com ajuda" (conta como dica); variação opcional em x1 e x2 (outra coluna, base independente, sem efeito no progresso).
- Bloco 5: menu de mundos/missões recolhido; 1º gesto visível a 360x800; sem arrastar (só toque/teclado); setas na grade; reduced-motion respeitado; ✗/▶/◀/✓ além da cor.

## Validação
Testes: 640/640 (39 arquivos), tsc limpo, build ok, bundle inicial 163,5 KB gzip. Novo: tests/excel-play.test.ts (21).
Navegador (Chromium emulado, build com base /portal_aprendizagem/, #/excel): 4 caminhos jogados, 0 erros de console. Desbloqueio normal x1→x4 jogado; w3-6 usou FIXTURE (progresso gravado até w3-5), não é caminho completo.
Tamanho do chunk Excel: 3,12 KB → 10,02 KB gzip (carrega só em /excel).
Evidências: /mnt/project-files/excel-v4/ (5 imagens).

## Limites
- Sem arrastar para selecionar (decisão: não bloquear rolagem no celular).
- Não testado: teclado virtual real, aparelho físico, leitor de tela. 800x360: grade fica abaixo da dobra.
- Não consultei páginas da Microsoft nesta rodada; nada novo afirmado sobre o Excel real. Motor segue simulado (sem MAX).
- Variação só em x1/x2; x3 e x5 não têm variação.
## Próximo passo
Roni testa no celular (roteiro na resposta) e Codex integra se aprovado. Não mexi em Home, CSS global, SQL, App.tsx.
