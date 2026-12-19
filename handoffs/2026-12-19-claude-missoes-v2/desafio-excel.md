# Desafio de Excel (prova de conceito, só proposta)

**Base conferida:** página oficial da função SOMASES/SUMIFS, https://support.microsoft.com/en-us/excel/sumifs-function (lida nesta sessão). Dela usei apenas: a sintaxe `SUMIFS(sum_range, criteria_range1, criteria1, ...)`, o intervalo de soma vir **primeiro** (no SOMASE/SUMIF ele é o 3º, e a página aponta isso como fonte comum de erro), critérios de texto entre aspas e operadores como `">32"` e `"<>Bananas"`, e os coringas `?` e `*`.

**Missão "Quanto vendi de café em Recife?"** (planilha A1:C9: Produto, Cidade, Valor)

| Linha | Produto | Cidade | Valor |
|---|---|---|---|
| 2 | Café | Recife | 10 |
| 3 | Café | Natal | 7 |
| 4 | Bolo | Recife | 12 |
| 5 | Café | Recife | 8 |
| 6 | Café gelado | Recife | 9 |
| 7 | Café | Recife | (vazio) |
| 8 | Chá | Recife | 5 |
| 9 | café | Recife | 4 |

1. **Prever:** quanto dá `=SOMASES(C2:C9;A2:A9;"Café";B2:B9;"Recife")`? Esperado: 10 + 8 + 4 = **22**. Célula vazia não soma; a comparação de texto do Excel não diferencia maiúsculas, então a linha 9 entra (isso é do comportamento geral de critérios do Excel e **não conferi** na página lida); "Café gelado" não entra sem coringa.
2. **Depurar:** `=SOMASES(A2:A9;"Café";C2:C9)` vem de quem copiou a ordem do SOMASE. Explicação causal: no SOMASES o intervalo de soma vem primeiro (citado na página).
3. **Caso novo, sem dica:** total de tudo que **começa com** "Café" em Recife: `"Café*"` dá 10 + 9 + 8 + 4 = **31**.
4. **Banco escondido:** a mesma fórmula testada numa 2ª planilha com outros valores, para não aceitar um número digitado.

**Vídeo de 15 s, sem rosto:** a tela da planilha, a pergunta escrita, a fórmula sendo digitada e o 22 aparecendo; depois o "Café*" virando 31.

**Limitações:** o separador `;` × `,` e os nomes SOMASES × SUMIFS mudam com o idioma do Excel; o portal ainda não tem motor de planilha; não validei as fórmulas num Excel real, só pela documentação e pela conta.
