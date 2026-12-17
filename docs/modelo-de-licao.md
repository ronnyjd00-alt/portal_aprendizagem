# Modelo de lição

Toda lição, de qualquer trilha, segue a mesma estrutura. Isso permite um motor de jogo único e
impede a IA de "resumir demais": ela preenche um formulário, não inventa um formato.

O formato em código está em [`src/content/types.ts`](../src/content/types.ts).

## Estrutura (5 a 8 minutos)

| Ordem | Passo | Tipo | Regra |
|---|---|---|---|
| 1 | Abertura | `intro` | A Rubi apresenta um problema do café em 1 a 2 frases. Gancho, não teoria |
| 2 | Conceito | `concept` (1 ou 2) | Até 3 parágrafos curtos + sintaxe + **exemplo executável** + dica opcional |
| 3 | Checagem | `choice` | Toda alternativa errada explica **por que** está errada (é aí que se aprende) |
| 4 | Erro comum | `mistake` | Mostra uma consulta errada real e pede o diagnóstico |
| 5 | Montar | `build` | Blocos para tocar, ótimo no celular, antes de digitar |
| 6 | Prática | `sql` (1 ou 2) | Escrever do zero; corrigido pelo resultado; dicas progressivas; solução após 2 erros |
| 7 | Revisão | `recap` | 3 frases que resumem a fase |

Regras do jogo dentro da lição:
- Passo errado volta para o fim da lição: **só termina quem acerta**.
- Todo erro entra na revisão espaçada (reaparece amanhã, depois em 3, 7, 14 e 30 dias).
- Nenhum passo fica sem explicação depois da resposta.

## Checklist de qualidade (antes de publicar)

- [ ] Os objetivos vêm do currículo (`curriculo-sql.md`), não foram inventados na hora.
- [ ] Cada objetivo aparece em pelo menos um passo avaliado (choice, mistake, build ou sql).
- [ ] Pelo menos 1 "erro comum" real (ex.: `= NULL`, vírgula esquecida, prioridade AND/OR).
- [ ] Diferenças entre bancos estão avisadas quando existem (SQLite × PostgreSQL).
- [ ] Os links de fonte apontam para a documentação oficial.
- [ ] `npm test` passa: todo exemplo e toda solução rodam no banco e devolvem linhas.

## Como pedir para a IA (sem receber conteúdo raso)

1. Copie o trecho da documentação oficial do assunto (texto, não só o link).
2. Use o prompt abaixo, que pede o resultado no formato do `types.ts`.
3. Rode `npm test` e jogue a lição. Ajuste o que soar estranho.

```text
Você é um professor de SQL que escreve lições curtas e precisas para iniciantes, em português do Brasil.

FASE: {número e título}
OBJETIVOS (obrigatórios, todos devem ser ensinados e avaliados):
{lista de objetivos do curriculo-sql.md}

BANCO DE DADOS DISPONÍVEL (use só estas tabelas e colunas):
{conteúdo de src/content/sql/dataset.ts}

DOCUMENTAÇÃO OFICIAL (fonte da verdade; não contradiga):
"""
{trecho colado da documentação}
"""

Gere UM objeto TypeScript do tipo Lesson (definição abaixo) com esta sequência de passos:
intro, concept (1-2), choice, mistake, build, sql (2), recap.
Regras:
- Cada alternativa errada tem um "why" que explica o erro de raciocínio.
- O "mistake" usa um erro que iniciantes cometem de verdade com este assunto.
- Os exercícios "sql" pedem colunas explícitas e têm solução que devolve linhas no banco acima.
- Se SQLite e PostgreSQL se comportam diferente neste tema, avise num "tip".
- Frases curtas. Nada de "como vimos", "neste capítulo".

DEFINIÇÃO DOS TIPOS:
{conteúdo de src/content/types.ts}
```

## Banco traduzido por idioma (Mundo 1 novo)
A lição é escrita uma vez com os nomes canônicos do banco em português (`dataset.ts`). Cada idioma tem um dicionário
em `src/content/sql/w1/schema-i18n.ts` (`LOCALE_NAMES` para tabelas, colunas e valores; `LESSON_NAMES` para apelidos e
rótulos das consultas). `getWorld1(lang)` devolve a lição já traduzida e `getDatasetSql(lang)` o banco no idioma, então
a pessoa escreve `SELECT name FROM customers` em inglês e `SELECT nombre FROM clientes` em espanhol. Para abrir um
idioma novo: acrescente uma entrada nos dois dicionários, traduza os textos das lições e rode `npm test`.
Nomes próprios de pessoas, cidades e produtos do café ficam como estão. O teste confere que cada consulta devolve o
mesmo número de linhas no banco traduzido e no original.
