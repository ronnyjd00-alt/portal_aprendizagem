# Handoff Claude: piloto P1A (prévia visual)
Branch: claude/piloto-pratica-p1a · base: cea325f (main com PR 17) · SHA de código: ver commit final da branch.
Estado: IMPLEMENTADO na branch; NÃO integrado; NÃO publicado. Marco 1 completo. Marco 2 (E1A, SQL) NÃO iniciado.

## Como abrir a prévia (isolada, sem rota nova)
/excel?missao=x1-total&variante=p1a  (Pages: #/excel?missao=x1-total&variante=p1a). Sem o parâmetro, a tela V4 segue igual.
## Feito
- P1A sobre o motor V4: planilha ao centro com barra fx, saída "?" até confirmar, início/fim por toque (ordem invertida ok), SOMA/MÉDIA, Desfazer, Limpar seleção, Confirmar em B7. Rubi usa a Fox ilustrada do projeto (não o SVG do protótipo).
- "Montar com blocos" (P3A) abre a linha =[operação]([início]:[fim]) + blocos, sob demanda. Um só estado (useRange): grade, blocos, fx e fórmula digitada refletem o mesmo; trocar de modo não perde tentativa nem ajuda.
- Erro explica a consequência com fatos da planilha/motor (linha fora, MÉDIA, #REF! ao incluir a saída). Avaliador existente intacto (SUM, $B$2:$B$4, B2+B3+B4 passam).
- Ajuda: Pista, Rever explicação, Resolução guiada (marca o próximo toque). Ajuda = nível "assistida", nunca domínio. Caso novo ("Outro caixa") sem ajuda sobe para "independente" uma vez (record não rebaixa nem duplica; onComplete continua 1 vez).
## Validação
647 testes (40 arquivos), tsc, build ok, bundle 163,5 KB gzip. Novo: tests/excel-p1a.test.tsx (fixture 120/85/150=355; curto 205; MÉDIA; saída incluída; invertida; progressão; render). Navegador Chromium emulado, 390x844 claro/escuro, 1366x768, movimento reduzido, teclado (Enter/setas), 0 erros de console. Botão Confirmar visível em 390x844 (base 791 px).
Evidência: /mnt/project-files/piloto-p1a/ (app-* e ref-p1a-* comparáveis).
## Limites
- Sem teclado virtual real, aparelho físico ou leitor de tela. 200% zoom não repetido nesta rodada.
- Não copiei barra de comparação, perfis simulados nem valores fictícios; B2:B4 só em teste.
- "Revisão pendente" do protótipo não existe no produto: não implementada.
## Próximo
Roni avalia P1A × blocos; depois E1A (quadrinhos SQL) em rodada própria.
