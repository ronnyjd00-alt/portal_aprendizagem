import type { TrackDef } from '../types';
import { choice, fill, order, predict, py } from './h';
import { pythonDebug } from './pythonCases';

const D = 'https://docs.python.org/3';
export const python: TrackDef = {
  id: 'python', title: 'Python', instructionLang: 'pt',
  description: 'Escreva seus primeiros programas: mostrar resultados, guardar valores, decidir, repetir e organizar o código em funções.',
  objectives: ['Mostrar resultados com print', 'Guardar e combinar valores em variáveis', 'Decidir com if/elif/else', 'Percorrer listas com for e while', 'Reutilizar lógica com funções'],
  estimateNote: 'Tempos são estimativas para quem está começando; cada pessoa tem seu ritmo.',
  engine: { kind: 'python-sim', simulated: true, note: 'Simulador restrito de Python escrito para o portal, não o Python real. Suporta print, variáveis, int/float/str/bool, listas, if/elif/else, for, while, def/return e f-strings. Não suporta import, classes, dicionários, tuplas nem fatiamento. Roda sem eval, com limite de passos e de saída.' },
  sources: [
    { title: 'Tutorial oficial de Python (docs.python.org)', url: `${D}/tutorial/index.html` },
    { title: 'Estruturas de controle (if, for, range, funções)', url: `${D}/tutorial/controlflow.html` },
    { title: 'Estruturas de dados (listas)', url: `${D}/tutorial/datastructures.html` },
  ],
  worlds: [
    {
      id: 'py-w1', title: 'Mundo 1 · Primeiros programas', description: 'Mostrar, guardar, calcular e decidir.',
      phases: [
        {
          id: 'py-1', title: 'Dizendo olá ao computador', goal: 'Mostrar texto e números na tela com print.', minutes: 10,
          lesson: ['Um programa é uma lista de instruções que o computador executa de cima para baixo. A instrução mais usada para começar é `print(...)`, que mostra algo na tela.', 'Texto vai entre aspas: `print("Olá")`. Números não precisam de aspas: `print(42)`. Vários valores separados por vírgula saem na mesma linha, com um espaço entre eles.'],
          activities: [
            predict('py-1-a', 'py.print', 'O que este programa mostra?', 'print("Oi")\nprint("Tchau")', ['Oi\nTchau'], 'Cada print começa uma linha nova.'),
            choice('py-1-b', 'py.print', 'Qual linha mostra a palavra Python na tela?', [['print(Python)', 'Sem aspas, Python vira um nome de variável que não existe (NameError).'], ['print("Python")', 'Texto entre aspas é mostrado como está.', true], ['mostrar("Python")', 'A função se chama print.']]),
            fill('py-1-c', 'py.print', 'Para mostrar algo na tela usamos a função ___.', ['print', 'print()'], 'print é a função de saída do Python.'),
            py('py-1-d', 'py.print', 'Escreva um programa que mostre exatamente: Olá, Python!', 'print("Olá, Python!")', [{ setup: '', expected: 'Olá, Python!' }], { hints: ['O texto vai entre aspas dentro do print.'] }),
          ],
        },
        {
          id: 'py-2', title: 'Guardando valores', goal: 'Criar variáveis e entender os tipos int, float, str e bool.', minutes: 12, requires: ['py-1'],
          lesson: ['Uma variável é um nome que guarda um valor: `idade = 20`. O `=` guarda o valor da direita no nome da esquerda; ele não é uma comparação.', 'Todo valor tem um tipo: `int` (inteiro, 20), `float` (decimal, 1.75), `str` (texto, "Ana") e `bool` (True ou False). `type(x)` mostra o tipo. Você pode mudar o valor depois: `idade = idade + 1`.'],
          activities: [
            predict('py-2-a', 'py.variaveis', 'O que este programa mostra?', 'idade = 20\nidade = idade + 1\nprint(idade)', ['21'], 'A segunda linha lê o valor atual (20), soma 1 e guarda 21 no mesmo nome.'),
            choice('py-2-b', 'py.tipos', 'Qual é o tipo do valor "10" (com aspas)?', [['int', 'Com aspas é texto, mesmo parecendo número.'], ['str', 'Aspas fazem o valor ser um texto (str).', true], ['float', 'float é número com parte decimal, sem aspas.']]),
            order('py-2-c', 'py.variaveis', 'Monte um programa que guarda o nome e a idade e depois os mostra.', ['nome = "Léo"', 'idade = 12', 'print(nome, idade)'], 'As variáveis precisam existir antes do print que as usa.', [['idade = 12', 'nome = "Léo"', 'print(nome, idade)']]),
            py('py-2-d', 'py.variaveis', 'Já existem as variáveis nome e idade. Mostre o nome e a idade na mesma linha (separados por espaço).', 'print(nome, idade)', [{ setup: 'nome = "Ana"\nidade = 30', expected: 'Ana 30' }, { setup: 'nome = "Caio"\nidade = 7', expected: 'Caio 7' }], { hints: ['Use as variáveis dentro do print, sem aspas, separadas por vírgula.'] }),
          ],
        },
        {
          id: 'py-3', title: 'Fazendo contas', goal: 'Usar operadores aritméticos e a ordem das operações.', minutes: 12, requires: ['py-2'],
          lesson: ['Operadores: `+` soma, `-` subtrai, `*` multiplica, `/` divide (sempre dá float: `10/2` é `5.0`), `//` divisão inteira, `%` resto, `**` potência.', 'A ordem é a da matemática: `**`, depois `* / // %`, depois `+ -`. Use parênteses para mandar: `(a + b) / 2`.'],
          activities: [
            predict('py-3-a', 'py.operadores', 'O que este programa mostra?', 'print(7 // 2, 7 % 2, 7 / 2)', ['3 1 3.5'], '7 dividido por 2: quociente inteiro 3, resto 1, resultado decimal 3.5.'),
            fill('py-3-b', 'py.operadores', 'O operador que dá o resto da divisão é ___ (um símbolo).', ['%', ' % '], '7 % 2 vale 1.'),
            py('py-3-c', 'py.operadores', 'Calcule e mostre a área do retângulo, usando as variáveis largura e altura.', 'print(largura * altura)', [{ setup: 'largura = 4\naltura = 3', expected: '12' }, { setup: 'largura = 2.5\naltura = 4', expected: '10.0' }]),
            py('py-3-d', 'py.precedencia', 'Mostre a média das variáveis n1 e n2.', 'print((n1 + n2) / 2)', [{ setup: 'n1 = 8\nn2 = 7', expected: '7.5' }, { setup: 'n1 = 10\nn2 = 4', expected: '7.0' }], { hints: ['Qual conta acontece primeiro, a soma ou a divisão?'], wrong: [{ code: 'print(n1 + n2 / 2)', why: 'Sem parênteses a divisão acontece antes da soma: só n2 é dividido por 2.' }] }),
          ],
        },
        {
          id: 'py-4', title: 'Trabalhando com texto', goal: 'Montar frases com f-strings e usar len, índices e métodos de texto.', minutes: 12, requires: ['py-3'],
          lesson: ['Um f-string coloca valores dentro de um texto: `f"Olá, {nome}!"`. Tudo entre chaves é calculado.', '`len(texto)` conta os caracteres. `texto[0]` é a primeira letra (a contagem começa em 0) e `texto[-1]` a última. `.upper()` e `.lower()` mudam a caixa.', 'Misturar texto e número com `+` dá erro: converta com `str()` ou use f-string.'],
          activities: [
            predict('py-4-a', 'py.texto', 'O que este programa mostra?', 's = "python"\nprint(s[0], len(s), s.upper())', ['p 6 PYTHON']),
            choice('py-4-b', 'py.texto', 'O que acontece com print("Idade: " + 30)?', [['Mostra Idade: 30', 'O + não converte o número sozinho.'], ['Dá TypeError: não dá para somar texto com número', 'Converta com str(30) ou use f-string.', true], ['Mostra Idade: + 30', 'O + é um operador, não texto.']]),
            py('py-4-c', 'py.fstring', 'Mostre exatamente: Olá, NOME! usando a variável nome.', 'print(f"Olá, {nome}!")', [{ setup: 'nome = "Ana"', expected: 'Olá, Ana!' }, { setup: 'nome = "Bruno"', expected: 'Olá, Bruno!' }], { hints: ['f"... {variavel} ..."'] }),
            py('py-4-d', 'py.texto', 'Mostre quantas letras tem a variável palavra.', 'print(len(palavra))', [{ setup: 'palavra = "casa"', expected: '4' }, { setup: 'palavra = "paralelepípedo"', expected: '14' }]),
          ],
        },
        {
          id: 'py-5', title: 'Comparando valores', goal: 'Usar comparações e os operadores and, or e not.', minutes: 10, requires: ['py-4'],
          lesson: ['Comparações dão `True` ou `False`: `==` (igual), `!=` (diferente), `<`, `>`, `<=`, `>=`. Atenção: `=` guarda valor; `==` compara.', 'Combine condições: `and` (as duas), `or` (pelo menos uma), `not` (inverte).'],
          activities: [
            predict('py-5-a', 'py.comparacao', 'O que este programa mostra?', 'print(5 > 3, 5 == 3, "a" == "a")', ['True False True']),
            choice('py-5-b', 'py.comparacao', 'Qual linha pergunta se x é igual a 10?', [['x = 10', 'Isso guarda 10 em x, não compara.'], ['x == 10', 'Dois sinais de igual comparam.', true], ['x => 10', 'Esse operador não existe; maior ou igual é >=.']]),
            py('py-5-c', 'py.logica', 'Mostre True se a idade for 18 ou mais, e False caso contrário.', 'print(idade >= 18)', [{ setup: 'idade = 20', expected: 'True' }, { setup: 'idade = 18', expected: 'True' }, { setup: 'idade = 17', expected: 'False' }], { wrong: [{ code: 'print(idade > 18)', why: 'Com ">" quem tem exatamente 18 anos fica de fora. "18 ou mais" pede >=.' }] }),
            py('py-5-d', 'py.logica', 'Mostre True só se nota for pelo menos 7 E faltas for no máximo 5.', 'print(nota >= 7 and faltas <= 5)', [{ setup: 'nota = 8\nfaltas = 2', expected: 'True' }, { setup: 'nota = 8\nfaltas = 6', expected: 'False' }, { setup: 'nota = 6.9\nfaltas = 0', expected: 'False' }]),
          ],
        },
        {
          id: 'py-6', title: 'Tomando decisões', goal: 'Escolher caminhos com if, elif e else.', minutes: 14, requires: ['py-5'],
          lesson: ['`if condição:` executa o bloco indentado só quando a condição é verdadeira. `else:` roda quando não é. `elif` testa outra condição, na ordem.', 'A indentação (4 espaços) faz parte da linguagem: ela mostra o que pertence ao bloco. Os dois-pontos no fim da linha são obrigatórios.'],
          activities: [
            predict('py-6-a', 'py.if', 'O que este programa mostra?', 'n = 7\nif n > 10:\n    print("alto")\nelif n >= 5:\n    print("médio")\nelse:\n    print("baixo")', ['médio'], 'O primeiro teste falha (7 não é maior que 10); o segundo passa e o resto é ignorado.'),
            order('py-6-b', 'py.if', 'Monte o bloco que mostra Maior quando n é maior que 10 e Menor caso contrário.', ['if n > 10:', '    print("Maior")', 'else:', '    print("Menor")'], 'O else vem depois do bloco do if, alinhado com ele.'),
            choice('py-6-c', 'py.if', 'Por que este código dá erro?\nif x > 3:\nprint("grande")', [['Falta o else', 'else é opcional.'], ['O print precisa estar indentado dentro do if', 'Python usa a indentação para saber o que pertence ao bloco (IndentationError).', true], ['> não funciona com if', 'Funciona normalmente.']]),
            py('py-6-d', 'py.if', 'Mostre Quente se temp for 30 ou mais, Agradável se for 20 ou mais, senão Frio.', 'if temp >= 30:\n    print("Quente")\nelif temp >= 20:\n    print("Agradável")\nelse:\n    print("Frio")', [{ setup: 'temp = 35', expected: 'Quente' }, { setup: 'temp = 30', expected: 'Quente' }, { setup: 'temp = 22', expected: 'Agradável' }, { setup: 'temp = 20', expected: 'Agradável' }, { setup: 'temp = 5', expected: 'Frio' }], { hints: ['Teste do maior limite para o menor: a ordem importa no elif.'] }),
          ],
        },
      ],
    },
    {
      id: 'py-w2', title: 'Mundo 2 · Repetir e organizar', description: 'Listas, laços e funções.', requires: ['py-6'],
      phases: [
        {
          id: 'py-7', title: 'Listas', goal: 'Guardar vários valores numa lista e acessar suas posições.', minutes: 12,
          lesson: ['Uma lista guarda vários valores em ordem: `precos = [10, 20, 30]`. A primeira posição é a 0: `precos[0]` vale 10; `precos[-1]` é o último.', '`len(lista)` conta, `lista.append(x)` adiciona no fim, `sum(lista)` soma, `max` e `min` acham o maior e o menor, `x in lista` pergunta se existe. Passar da última posição dá IndexError.'],
          activities: [
            predict('py-7-a', 'py.listas', 'O que este programa mostra?', 'frutas = ["maçã", "uva"]\nfrutas.append("pera")\nprint(frutas[2], len(frutas))', ['pera 3']),
            choice('py-7-b', 'py.listas', 'lista = [5, 8, 2]. Por que lista[3] dá erro?', [['Porque a lista tem 4 itens', 'Ela tem 3.'], ['Porque as posições vão de 0 a 2 e a posição 3 não existe', 'Com 3 itens, as posições válidas são 0, 1 e 2 (IndexError).', true], ['Porque o 3 é um número', 'O índice pode ser número; o problema é o tamanho.']]),
            py('py-7-c', 'py.listas', 'Mostre a soma dos valores da lista precos.', 'print(sum(precos))', [{ setup: 'precos = [10, 20, 30]', expected: '60' }, { setup: 'precos = [1.5, 2.5]', expected: '4.0' }]),
            py('py-7-d', 'py.listas', 'Mostre o último item da lista itens, qualquer que seja o tamanho.', 'print(itens[-1])', [{ setup: 'itens = ["a", "b", "c"]', expected: 'c' }, { setup: 'itens = [9, 4]', expected: '4' }, { setup: 'itens = ["só"]', expected: 'só' }], { wrong: [{ code: 'print(itens[2])', why: 'A posição 2 só é a última quando a lista tem 3 itens. Com outros tamanhos, use -1.' }] }),
          ],
        },
        {
          id: 'py-8', title: 'Repetindo com for', goal: 'Percorrer listas e intervalos com for e acumular resultados.', minutes: 14, requires: ['py-7'],
          lesson: ['`for item in lista:` repete o bloco uma vez para cada item. `range(n)` gera 0 até n-1; `range(1, 6)` gera 1 até 5 (o fim não entra).', 'Para somar com laço, crie um acumulador antes (`total = 0`) e some a cada volta: `total += item`.'],
          activities: [
            predict('py-8-a', 'py.for', 'O que este programa mostra?', 'for i in range(1, 4):\n    print(i * 2)', ['2\n4\n6']),
            fill('py-8-b', 'py.for', 'range(1, 6) gera os números de 1 até ___.', ['5'], 'O número final do range nunca entra.'),
            py('py-8-c', 'py.for', 'Mostre cada item de lista em uma linha.', 'for x in lista:\n    print(x)', [{ setup: 'lista = ["a", "b"]', expected: 'a\nb' }, { setup: 'lista = [3, 1, 2]', expected: '3\n1\n2' }]),
            py('py-8-d', 'py.acumulador', 'Usando um laço for (não sum), mostre o total dos valores da lista vendas.', 'total = 0\nfor v in vendas:\n    total += v\nprint(total)', [{ setup: 'vendas = [10, 5, 7]', expected: '22' }, { setup: 'vendas = []', expected: '0' }, { setup: 'vendas = [2.5, 2.5]', expected: '5.0' }], { hints: ['Crie total = 0 antes do laço.'], wrong: [{ code: 'for v in vendas:\n    total = 0\n    total += v\nprint(total)', why: 'O total = 0 dentro do laço zera o acumulador a cada volta. Ele precisa ficar antes do for.' }] }),
          ],
        },
        {
          id: 'py-9', title: 'Repetindo com while', goal: 'Repetir enquanto uma condição for verdadeira e evitar laços infinitos.', minutes: 12, requires: ['py-8'],
          lesson: ['`while condição:` repete enquanto a condição for verdadeira. Alguma coisa dentro do bloco precisa mudar a condição, senão o laço nunca termina.', '`break` sai do laço; `continue` pula para a próxima volta. Use `for` quando sabe quantas vezes ou o que percorrer, e `while` quando depende de uma condição.'],
          activities: [
            predict('py-9-a', 'py.while', 'O que este programa mostra?', 'n = 3\nwhile n > 0:\n    print(n)\n    n -= 1\nprint("Fim")', ['3\n2\n1\nFim']),
            choice('py-9-b', 'py.while', 'Por que este programa nunca termina?\nn = 3\nwhile n > 0:\n    print(n)', [['Porque print repete sozinho', 'print só mostra.'], ['Porque n nunca muda, então n > 0 é sempre verdadeiro', 'Falta algo como n -= 1 dentro do laço.', true], ['Porque while precisa de else', 'else não é obrigatório.']]),
            py('py-9-c', 'py.while', 'Mostre os números de 1 até n, um por linha, usando while.', 'i = 1\nwhile i <= n:\n    print(i)\n    i += 1', [{ setup: 'n = 3', expected: '1\n2\n3' }, { setup: 'n = 5', expected: '1\n2\n3\n4\n5' }, { setup: 'n = 1', expected: '1' }]),
          ],
        },
        {
          id: 'py-10', title: 'Criando funções', goal: 'Definir funções com parâmetros e return.', minutes: 14, requires: ['py-9'],
          lesson: ['Uma função guarda um bloco de código com um nome: `def dobro(x):`. Os valores que ela recebe são os parâmetros. `return` devolve um resultado para quem chamou.', 'Definir não executa: a função só roda quando você a chama, `dobro(4)`. Mostrar na tela (print) e devolver (return) são coisas diferentes: quem devolve permite usar o resultado em outras contas.'],
          activities: [
            predict('py-10-a', 'py.funcoes', 'O que este programa mostra?', 'def dobro(x):\n    return x * 2\nprint(dobro(4), dobro("a"))', ['8 aa']),
            choice('py-10-b', 'py.funcoes', 'Qual a diferença entre print(x) e return x dentro de uma função?', [['Nenhuma', 'print mostra; return devolve o valor.'], ['print mostra na tela; return devolve o valor para quem chamou a função', 'Só com return dá para guardar o resultado numa variável.', true], ['return mostra na tela', 'Quem mostra é o print.']]),
            py('py-10-c', 'py.funcoes', 'Escreva a função quadrado(n), que devolve n multiplicado por ele mesmo.', 'def quadrado(n):\n    return n * n', [{ setup: '', tail: 'print(quadrado(3))\nprint(quadrado(5))', expected: '9\n25' }, { setup: '', tail: 'print(quadrado(0), quadrado(1.5))', expected: '0 2.25' }], { wrong: [{ code: 'def quadrado(n):\n    print(n * n)', why: 'print mostra o valor, mas a função devolve None. Use return.' }] }),
            py('py-10-d', 'py.funcoes', 'Escreva a função maior_de_idade(idade) que devolve True se idade for 18 ou mais.', 'def maior_de_idade(idade):\n    return idade >= 18', [{ setup: '', tail: 'print(maior_de_idade(20), maior_de_idade(18), maior_de_idade(10))', expected: 'True True False' }]),
          ],
        },
        {
          id: 'py-11', title: 'Funções e listas juntas', goal: 'Combinar função, laço e condição para processar uma lista.', minutes: 16, requires: ['py-10'],
          lesson: ['O poder aparece quando as peças se combinam: uma função recebe uma lista, percorre com `for`, decide com `if` e devolve o resultado.', 'Pense em três perguntas: o que a função recebe, o que ela precisa guardar enquanto percorre, e o que devolve no fim.'],
          activities: [
            predict('py-11-a', 'py.combinar', 'O que este programa mostra?', 'def contar_pares(lista):\n    n = 0\n    for x in lista:\n        if x % 2 == 0:\n            n += 1\n    return n\nprint(contar_pares([1, 2, 4, 7]))', ['2']),
            py('py-11-b', 'py.combinar', 'Escreva media(lista) que devolve a média dos valores (soma ÷ quantidade).', 'def media(lista):\n    return sum(lista) / len(lista)', [{ setup: '', tail: 'print(media([8, 6, 10]))', expected: '8.0' }, { setup: '', tail: 'print(media([5]), media([1, 2]))', expected: '5.0 1.5' }]),
            py('py-11-c', 'py.combinar', 'Escreva maiores_que(lista, limite) que devolve quantos valores da lista são maiores que o limite.', 'def maiores_que(lista, limite):\n    n = 0\n    for x in lista:\n        if x > limite:\n            n += 1\n    return n', [{ setup: '', tail: 'print(maiores_que([1, 5, 9], 4))', expected: '2' }, { setup: '', tail: 'print(maiores_que([3, 3, 3], 3), maiores_que([], 0))', expected: '0 0' }], { wrong: [{ code: 'def maiores_que(lista, limite):\n    n = 0\n    for x in lista:\n        if x >= limite:\n            n += 1\n    return n', why: 'Com >= os valores iguais ao limite também entram. "Maior que" pede >.' }] }),
          ],
        },
        {
          id: 'py-12', title: 'Desafio final: estoque da pet shop', goal: 'Aplicar tudo num contexto novo, sem exemplo parecido.', minutes: 20, assessment: true, requires: ['py-11'],
          lesson: ['Hora de usar o que aprendeu numa situação nova: o estoque de uma pet shop. Nenhum dos exemplos anteriores é igual a este. Dicas ficam disponíveis, mas desafios sem dica mostram melhor o que você já domina.'],
          activities: [
            predict('py-12-a', 'py.combinar', 'O que mostra?', 'estoque = [12, 3, 0, 8]\nfalta = 0\nfor q in estoque:\n    if q < 5:\n        falta += 1\nprint(f"{falta} itens acabando")', ['2 itens acabando']),
            py('py-12-b', 'py.funcoes', 'Escreva repor(estoque, minimo): devolve uma lista com as quantidades que estão abaixo do mínimo.', 'def repor(estoque, minimo):\n    baixos = []\n    for q in estoque:\n        if q < minimo:\n            baixos.append(q)\n    return baixos', [{ setup: '', tail: 'print(repor([12, 3, 0, 8], 5))', expected: '[3, 0]' }, { setup: '', tail: 'print(repor([5, 5], 5), repor([1], 2))', expected: '[] [1]' }]),
            py('py-12-c', 'py.fstring', 'Mostre "Total: N unidades em X produtos" usando a lista estoque.', 'print(f"Total: {sum(estoque)} unidades em {len(estoque)} produtos")', [{ setup: 'estoque = [12, 3, 0, 8]', expected: 'Total: 23 unidades em 4 produtos' }, { setup: 'estoque = [1]', expected: 'Total: 1 unidades em 1 produtos' }]),
            choice('py-12-d', 'py.listas', 'estoque = [4, 9]. Qual linha dá IndexError?', [['print(estoque[1])', 'A posição 1 existe (valor 9).'], ['print(estoque[-1])', '-1 é a última posição.'], ['print(estoque[2])', 'A lista só tem as posições 0 e 1.', true]]),
          ],
        },
      ],
    },
  ],
};
/* Fase de depuração (aditiva): entra no fim do Mundo 2. */
python.worlds[1].phases.push(pythonDebug);
