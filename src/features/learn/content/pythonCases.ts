import type { PhaseDef } from '../types';
import { choice, predict, py } from './h';

const SENSOR = `leituras = [0, 12, 12, 30, 0, 12]
limite = 12
alertas = 0
for v in leituras:
    if v > limite:
        alertas = alertas + 1
print(alertas)`;
const BIG = 'leituras = []\nfor i in range(3000):\n    leituras.append(i % 50)\nlimite = 40';

/** Depuração com registros de eventos: zero legítimo, fronteira exata, registros repetidos, lista vazia e entrada grande. */
export const pythonDebug: PhaseDef = {
  id: 'py-13', title: 'Depuração: alertas do sensor', goal: 'Prever, corrigir e provar um programa com laço, fronteira exata e registros repetidos.', minutes: 20, assessment: true,
  requires: ['py-12'],
  lesson: ['Um sensor registra leituras. Um alerta acontece quando a leitura chega ao limite ou passa dele. Três armadilhas aparecem em dados reais: o valor 0 (legítimo, não é "vazio"), a fronteira exata (leitura igual ao limite) e registros repetidos (o mesmo valor enviado várias vezes).', 'Antes de corrigir, rode o código e olhe o que as variáveis valem a cada volta: o simulador mostra esse passo a passo a partir da execução de verdade, não de um desenho.', 'Isto é um simulador restrito de Python (sem import, class, dict, tuple e fatiamento), não o Python do seu computador.'],
  activities: [
    predict('py-13-a', 'py.fronteira', 'Preveja a saída. Atenção ao valor 12, que é exatamente o limite.', SENSOR, ['1'], 'Só o 30 é MAIOR que 12 (>). Os três 12 são iguais ao limite e ficam de fora. Se "chegar ao limite" deve contar, a condição precisa de >=.'),
    py('py-13-b', 'py.fronteira', 'Escreva a função contar_alertas(leituras, limite): quantos valores DIFERENTES chegaram ao limite ou passaram dele. Um valor repetido conta uma vez só. Não use valores fixos: ela será testada com outras listas.',
      'def contar_alertas(leituras, limite):\n    vistos = []\n    total = 0\n    for v in leituras:\n        if v >= limite and v not in vistos:\n            vistos.append(v)\n            total = total + 1\n    return total',
      [
        { setup: 'leituras = [0, 12, 12, 30, 0, 12]\nlimite = 12', tail: 'print(contar_alertas(leituras, limite))', expected: '2' },
        { setup: 'leituras = []\nlimite = 3', tail: 'print(contar_alertas(leituras, limite))', expected: '0' },
        { setup: 'leituras = [5, 5, 5]\nlimite = 5', tail: 'print(contar_alertas(leituras, limite))', expected: '1' },
        { setup: 'leituras = [0, 0]\nlimite = 0', tail: 'print(contar_alertas(leituras, limite))', expected: '1' },
        { setup: BIG, tail: 'print(contar_alertas(leituras, limite))', expected: '10' },
      ],
      { hints: ['Comece pela fronteira: "chegar ao limite" é > ou >=?', 'Para contar cada valor uma vez, guarde numa lista os valores já vistos e confira antes de contar.', 'Teste mentalmente com a lista vazia e com limite 0.'],
        wrong: [
          { code: 'def contar_alertas(leituras, limite):\n    total = 0\n    for v in leituras:\n        if v > limite:\n            total = total + 1\n    return total', why: 'Com > a leitura exatamente igual ao limite não conta, e valores repetidos são contados várias vezes.' },
          { code: 'def contar_alertas(leituras, limite):\n    total = 0\n    for v in leituras:\n        if v >= limite:\n            total = total + 1\n    return total', why: 'Agora a fronteira está certa, mas o mesmo valor repetido é contado a cada registro. O enunciado pede valores diferentes.' },
        ] }),
    py('py-13-c', 'py.acumulador', 'Esta função deveria somar as leituras que chegam ao limite, mas dá erro ou resultado errado. Corrija-a (o código inicial já está na caixa).',
      'def total_acima(leituras, limite):\n    total = 0\n    for v in leituras:\n        if v >= limite:\n            total = total + v\n    return total',
      [
        { setup: 'leituras = [0, 12, 12, 30, 0, 12]\nlimite = 12', tail: 'print(total_acima(leituras, limite))', expected: '66' },
        { setup: 'leituras = []\nlimite = 1', tail: 'print(total_acima(leituras, limite))', expected: '0' },
        { setup: 'leituras = [1, 2, 3]\nlimite = 9', tail: 'print(total_acima(leituras, limite))', expected: '0' },
        { setup: 'leituras = [0, 7]\nlimite = 0', tail: 'print(total_acima(leituras, limite))', expected: '7' },
      ],
      { starter: 'def total_acima(leituras, limite):\n    for v in leituras:\n        total = 0\n        if v >= limite:\n            total = total + v\n    return total',
        hints: ['Rode o código com a lista [0, 12, 12, 30, 0, 12] e olhe o passo a passo: o que acontece com total a cada volta?', 'Onde o acumulador (total) é criado? E se a lista estiver vazia, ele existe quando chega no return?'],
        wrong: [{ code: 'def total_acima(leituras, limite):\n    for v in leituras:\n        total = 0\n        if v >= limite:\n            total = total + v\n    return total', why: 'O total volta a 0 a cada volta do laço, então só a última leitura sobra; e com a lista vazia o total nem existe (NameError). Crie o acumulador ANTES do laço.' }] }),
    choice('py-13-d', 'py.laco', 'O código abaixo nunca termina. O que o simulador faz com ele?', [
      ['Para sozinho e avisa que passou do limite de passos', 'É assim: o simulador tem um limite de passos e interrompe o programa, mostrando TimeoutError. O erro real do código é não mudar a variável do while.', true],
      ['Imprime 0 1 2 3 4 e termina', 'contador nunca muda, então a condição sempre é verdadeira.'],
      ['Trava o navegador', 'Não trava: o limite de passos existe justamente para isso.'],
    ], { code: 'contador = 0\nwhile contador < 5:\n    print(contador)' }),
  ],
};

const note = (id: string, skill: string, review: string) => { const a = pythonDebug.activities.find((x) => x.id === id); if (a) { a.skill = skill; a.review = review; } };
note('py-13-b', 'Você tratou a fronteira exata (>=), os registros repetidos e a lista vazia sem usar valores fixos.', 'Rever: >= × >, e como evitar contar um valor repetido.');
note('py-13-c', 'Você achou que o acumulador voltava a zero a cada volta e o criou antes do laço.', 'Rever: onde criar o acumulador de um laço.');
