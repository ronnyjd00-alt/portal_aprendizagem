# Handoff da revisão pedagógica (Claude → Codex e Antigravity)

Revisão do repo: `64da02c` (lida por `git archive`, sem alterar nada). Arquivos desta entrega: `matriz.md`, `missoes.json`, `build.py` (gera e valida o JSON), `handoff.md`.

**Onde estão:** não tenho acesso a `C:/Users/Roni/Documents/Codex/...` (rodo na nuvem, sem a pasta do PC). Os arquivos ficaram na pasta compartilhada do projeto, `revisao-pedagogica/`. Para levar ao PC, baixe-os e coloque em `C:/Users/Roni/Documents/Codex/2026-12-18/chat-tudo/outputs/claude/`.

## 1. As 3 missões (missoes.json)

| Missão | Banco próprio | Decisões | Conceitos |
|---|---|---|---|
| A. Quem nunca comprou? | clientes (6) + pedidos (7) | a1 prever, a2 montar, a3 depurar, a4 executar, a5 caso novo | INNER × LEFT, IS NULL, duplicação, COUNT(*) × COUNT(p.id), ON × WHERE, NOT IN com NULL |
| B. Filtrar antes ou depois de agrupar? | vendas (10) | b1 a b5 | WHERE antes do grupo, GROUP BY define o grupo, HAVING seleciona grupos, coluna "nua" (SQLite × PostgreSQL), NULL no COUNT, empate |
| C. A biblioteca do bairro | leitores (6) + emprestimos (8) | c1 prever, c2 e c3 casos novos sem dica, c4 justificar | transferência para outro domínio sem pistas |

Cada missão traz **dados adversariais** (cliente sem pedido, cliente só com cancelado, nomes repetidos com ids diferentes, valor NULL, pedido órfão, empate em 170, região só com estorno, mesmo livro duas vezes) e um **banco escondido** com o mesmo schema e outros valores.

### Regras de domínio propostas (no topo do JSON)
- **Avança** quem acerta sozinho a decisão `caso_novo`: sem dica, na 1ª tentativa, e a mesma consulta acerta também o banco escondido.
- **Não conta como domínio:** acerto depois da última dica; acerto numa escolha repetida igual; consulta que acerta o banco visível e erra o escondido.
- **Erro:** explicação causal (campo `why` / `erradas`), exemplo mínimo e **nova tentativa diferente** (outro banco ou outro valor), não a mesma tela de novo.
- **Revisão posterior:** a decisão `caso_novo` volta 1, 3 e 7 dias depois, no banco escondido.
- **Sem arrastar:** blocos numerados; tocar na ordem ou digitar a sequência (ex.: `2-4-1-3`); no teclado, Tab entre os blocos e Enter para escolher.

### Como encaixa nos tipos que já existem (`src/content/types.ts`)
- `prever` e `justificar` → `choice` (com `code`).
- `montar` → `build` (com `distractorWhy`, já suportado pelo `diagnoseBuild`).
- `depurar` → `mistake`.
- `executar` e `caso_novo` → `sql` (`solution`, `ordered`, `hints`; `caso_novo` com `hints: []`).
- Os textos `pt/en/es` seguem o padrão `LocalizedLesson`. Faltam en/es nas dicas e em `erradas` (só pt), por falta de tempo.

### O que exige código (separado do conteúdo)
1. **Banco por missão**: hoje há um só banco (`getDatasetSql(lang)`). Precisa de `dataset` por lição, com tradução dos nomes pelo mesmo dicionário do `schema-i18n.ts`.
2. **Banco escondido no corretor**: `checkQuery` roda a consulta do aluno e a solução também no `hidden` e exige igualdade nos dois.
3. **Previsão numérica** ("quantas linhas?") como passo novo ou como `choice` gerada a partir do resultado.
4. **Diagnóstico de SQL errado** por padrão: comparar a consulta do aluno com cada entrada de `erradas` (pelo resultado nos dois bancos) e mostrar o `why` correspondente.
5. **Variante na repetição**: o passo errado volta com outra semente de embaralhamento e, se houver, outro banco.
6. **Registro de dica usada** no progresso, para não contar acerto com a última dica como domínio.
7. **Mensagens do corretor em en/es** (`friendlyError` e `compareResults` hoje só em pt).

## 2. Validação feita
- `build.py` monta o JSON e roda tudo no SQLite 3.53.1 (Python). O app usa sql.js, que segundo o agente de conteúdo traz o 3.54.x. Não rodei no sql.js.
- Cada solução tem resultado não vazio nos dois bancos.
- Cada alternativa equivalente dá o mesmo resultado nos **dois** bancos.
- Cada consulta "errada" dá resultado **diferente** no banco visível.
- O validador pegou um erro meu: a versão com `EXCEPT (nome, cidade)` da a5 acertava o banco visível e errava o escondido (dois "Rui" de Belém viram um só). Ela virou `armadilha_variante`, um bom exemplo de acerto por sorte.
- Na trilha atual, também confirmei (SQLite): na fase 14, `SELECT 'Croissant' UNION ALL SELECT 'Cookie de Chocolate'` passa no corretor; na fase 21, um cliente sem nenhum pedido não aparece entre os que "sumiram".

## 3. Primeira missão por trilha (proposta, nada prometido como domínio profissional)

| Trilha | Missão 1 | O aluno produz | Desafio grátis de 15 s, sem rosto | Fonte oficial |
|---|---|---|---|---|
| Excel | "Quanto vendi de café em Recife?" numa planilha de 12 linhas com uma linha sem valor e uma cidade escrita "recife " | uma fórmula SOMASES/SUMIFS que acerta também numa 2ª planilha escondida | tela gravada: a planilha, a pergunta, a fórmula digitada e o número aparecendo | https://support.microsoft.com/en-us/excel/sumifs-function |
| Python | "A conta do café": lista de preços, somar e aplicar 10% de desconto, com um preço em texto ("6,50") | um programa curto cuja saída bate com a esperada em 2 listas diferentes | código e saída no terminal, 15 s | https://docs.python.org/3/tutorial/introduction.html (não aberto nesta sessão) |
| Power BI | Tabela de vendas: escolher o visual e a medida para "qual região vende mais", com empate | escolha de visual + medida simples (soma), corrigida pelo resultado | gráfico de barras montando passo a passo | https://learn.microsoft.com/en-us/training/paths/get-started-power-bi/ |
| Inglês (A1) | Pedir um café e entender o preço numa conversa curta | completar e ouvir/escolher frases; responder a uma pergunta nova sem modelo | áudio + legenda: "Can I have a coffee, please?" e a resposta | https://www.coe.int/en/web/common-european-framework-reference-languages/table-1-cefr-3.3-common-reference-levels-global-scale |
| Espanhol (A1) | Apresentar-se e pedir algo numa cafeteria | idem, com frases de nível A1 do Plano Curricular | áudio + legenda: "¿Me pone un café, por favor?" | https://cvc.cervantes.es/ensenanza/biblioteca_Ele/plan_curricular/indice.htm e https://cvc.cervantes.es/ensenanza/biblioteca_Ele/marco/cap_03_01.htm |

Os links acima apareceram em buscas desta sessão. Só abri as páginas de SQL (veja `matriz.md`). Não abri o conteúdo de docs.python.org nem das páginas da Microsoft, do CEFR ou do Cervantes.

## 4. Pendências
- Traduzir para en/es as dicas e os textos de `erradas` das missões.
- Decidir a definição de "sumiu" da fase 21 (incluir ou não quem nunca comprou) e ajustar a solução.
- Pôr pelo menos um cliente sem pedido no banco do Café, ou usar o banco da Missão A na fase 14. Isso muda testes e fases já escritas.
- Atualizar `docs/curriculo-sql.md` (está desatualizado).
- Validar as missões no sql.js do app, não só no SQLite do Python.

## 5. Três decisões para o Codex
1. **Banco escondido no corretor**: aplicar a todas as fases (pega resposta decorada, mas cada lição precisa de um 2º banco) ou só às decisões `caso_novo` (mais barato)? Recomendo só `caso_novo` primeiro.
2. **Banco por missão** × manter um banco único do Café e só acrescentar linhas adversariais nele. Banco por missão permite transferência real (Missão C); acrescentar linhas quebra soluções e contagens já escritas nas 21 fases.
3. **Critério de avanço**: trocar "acertou o passo" por "acertou `caso_novo` sem dica e no banco escondido". Isso muda progresso, XP e estrelas (`progress.ts`, `LessonPlayer.tsx`) e precisa de migração do progresso salvo.
