import type { Activity, PhaseDef } from '../types';
import { choice, fill } from './h';

const NEG = "\\b(no puedo|no me va|no me viene|no|nunca|tampoco)\\b";
const OKW = ['bien', 'perfecto', 'vale', 'de acuerdo', '\\bok\\b', 'genial', 'estupendo', 'encantad', '\\bsi\\b', 'claro', 'quedamos', 'nos vemos', 'me viene'];
/** Conversa 1 (cotidiana): cambiar una cita. */
const meeting: Activity = {
  kind: 'dialogue', id: 'es-9-a', lang: 'es', concept: 'es.cambiar-cita', prompt: 'Uma amiga escreve para você. Você tem um compromisso no horário combinado e precisa remarcar. Responda passo a passo: cada escolha muda o que ela diz a seguir e a agenda ao lado.',
  task: { Dia: 'terça', Hora: '15h' }, start: 'n1',
  nodes: [
    { id: 'n1', say: 'Hola, ¿seguimos quedando el martes a las tres?', ask: 'Você não pode na terça às 15h. O que responde?', choices: [
      { text: 'Lo siento, el martes no puedo. ¿Podemos quedar el miércoles?', ok: true, next: 'n2a', effect: { Dia: 'quarta', Hora: '15h' }, why: 'Ela entendeu que você NÃO pode na terça e propôs a quarta. Pediu a mudança com educação.' },
      { text: 'Lo siento, el martes no puedo. ¿Podemos quedar a las cinco?', ok: true, next: 'n2b', effect: { Hora: '17h' }, why: 'Ela entendeu que o dia continua, mas você quer outro horário (17h).' },
      { text: 'Sí, puedo.', ok: false, why: 'Ela entendeu que você CONFIRMOU a terça às 15h, o contrário do que precisa.' },
      { text: 'El miércoles no puedo.', ok: false, why: 'Ela entendeu que você não pode na QUARTA: o dia errado entrou na frase, e a terça nem foi mencionada.' },
    ] },
    { id: 'n2a', say: 'El miércoles estoy ocupada, lo siento. ¿Qué tal el jueves a las diez de la mañana?', ask: 'O que ela propôs?', choices: [
      { text: 'Quinta-feira, às 10h da manhã', ok: true, next: 'n3a', effect: { Dia: 'quinta', Hora: '10h' }, why: '"Ocupada" = ocupada: a quarta está fora. "El jueves a las diez de la mañana" = quinta, 10h da manhã.' },
      { text: 'Quarta-feira, às 10h', ok: false, why: 'Ela disse que na quarta está ocupada ("estoy ocupada").' },
      { text: 'Quinta-feira, às 10h da noite', ok: false, why: '"De la mañana" é de manhã; à noite seria "de la noche".' },
    ] },
    { id: 'n2b', say: 'A las cinco es muy tarde para mí, salgo del trabajo a las seis. ¿Te viene bien a las cuatro?', ask: 'O que ela respondeu?', choices: [
      { text: 'Às 17h é tarde demais para ela; ela propõe 16h', ok: true, next: 'n3b', effect: { Hora: '16h' }, why: '"Muy tarde" = tarde demais; "a las cuatro" = 16h.' },
      { text: 'Ela aceitou as 17h', ok: false, why: '"A las cinco es muy tarde para mí" recusa as 17h.' },
      { text: 'Ela propõe 18h', ok: false, why: '18h é quando ela SAI do trabalho ("salgo del trabajo a las seis"), não a proposta.' },
    ] },
    { id: 'n3a', say: '¿Entonces el jueves a las diez?', ask: 'Aceite a quinta às 10h, em espanhol, com suas palavras.', write: { must: [{ any: ['jueves'], miss: 'Diga o dia combinado: el jueves.' }, { any: ['\\b10\\b', 'diez'], miss: 'Diga o horário: a las diez.' }, { any: OKW, miss: 'Faltou concordar (por exemplo: perfecto, vale, de acuerdo, me viene bien).' }],
      forbid: [{ re: NEG, why: 'Há uma negação (no puedo, no...): ela entenderia que você RECUSA a quinta às 10h.' }, { re: 'martes|miercoles|viernes', why: 'Você citou outro dia da semana. O combinado é o jueves.' }],
      examples: ['Perfecto, el jueves a las diez me viene bien.', 'Vale, el jueves a las 10.', 'De acuerdo: jueves a las diez.'] } },
    { id: 'n3b', say: '¿Entonces el martes a las cuatro?', ask: 'Aceite terça às 16h, em espanhol, com suas palavras.', write: { must: [{ any: ['martes'], miss: 'Diga o dia: el martes.' }, { any: ['\\b4\\b', 'cuatro', '\\b16\\b'], miss: 'Diga o horário: a las cuatro.' }, { any: OKW, miss: 'Faltou concordar (por exemplo: perfecto, vale, de acuerdo).' }],
      forbid: [{ re: NEG, why: 'Há uma negação: ela entenderia que você RECUSA terça às 16h.' }, { re: '\\b(5|cinco|6|seis|3|tres)\\b', why: 'O horário combinado é às quatro (16h); você citou outro.' }],
      examples: ['Perfecto, el martes a las cuatro.', 'Vale, el martes a las cuatro me viene bien.', 'De acuerdo, el martes a las 4.'] } },
  ],
};
const register = choice('es-9-b', 'es.registro', 'Qual frase recusa um horário de forma natural e educada com uma amiga?', [
  ['Lo siento, el martes no puedo.', 'Natural: pede desculpa e diz o que não é possível.', true],
  ['Martes no.', 'Seria entendida, mas soa seca.'],
  ['Yo soy martes.', 'Estrutura que não existe em espanhol com esse sentido.'],
]);
const accent = fill('es-9-c', 'es.cambiar-cita', 'Complete com "no puedo" ou "puedo": El martes ___ (você NÃO pode).', ['no puedo'], '"No puedo" é a negação. Sem o "no", a frase afirmaria o contrário.');

/** Conversa 2 (profissional): aclarar un pedido. */
const order: Activity = {
  kind: 'dialogue', id: 'es-10-a', lang: 'es', concept: 'es.pedido', prompt: 'Você atende clientes de uma loja. Uma cliente escreve sobre um pedido. Entenda o problema, peça o dado que falta e responda ao final. Cada escolha muda a conversa e a ficha do pedido.',
  task: { Pedido: '?', Situação: 'a investigar' }, start: 'p1',
  nodes: [
    { id: 'p1', say: 'Buenos días, pedí 20 cuadernos pero solo recibí 12. ¿Puede revisarlo?', ask: 'Qual é o problema?', choices: [
      { text: 'Pediu 20 cadernos e chegaram 12', ok: true, next: 'p2', effect: { Situação: '8 cadernos faltando' }, why: '"Pedí 20... solo recibí 12" = pedi 20, só recebi 12.' },
      { text: 'Pediu 12 cadernos e chegaram 20', ok: false, why: 'Os números estão trocados: o pedido foi de 20 e chegaram 12.' },
      { text: 'Pediu 20 cadernos e nenhum chegou', ok: false, why: '"Solo recibí 12" significa que chegaram 12, não zero.' },
    ] },
    { id: 'p2', say: '(Você precisa localizar o pedido.)', ask: 'Qual pergunta é a mais adequada para atender a cliente?', choices: [
      { text: '¿Podría decirme el número de pedido, por favor?', ok: true, next: 'p3a', why: 'Educada ("¿Podría...?, por favor") e pede um dado concreto, com tratamento de "usted".' },
      { text: '¿Cuándo hizo el pedido, por favor?', ok: true, next: 'p3b', why: 'Também serve: a data ajuda a achar o pedido.' },
      { text: '¿Cuál es tu problema?', ok: false, why: 'Registro inadequado: "tu" é informal e a pergunta soa agressiva para uma cliente. Use "usted" e "¿En qué puedo ayudarle?".' },
      { text: 'Dame el número.', ok: false, why: 'É uma ordem, sem "por favor" e no informal (tú). Para uma cliente, soa ríspido.' },
    ] },
    { id: 'p3a', say: 'Claro, es el pedido 4471.', ask: 'O que ela informou?', choices: [
      { text: 'O número do pedido: 4471', ok: true, next: 'p4', effect: { Pedido: '4471' }, why: '"El pedido 4471" = pedido 4471.' },
      { text: 'Que são 4471 cadernos', ok: false, why: '"Pedido" é o número do pedido, não a quantidade.' },
    ] },
    { id: 'p3b', say: 'Lo hice el lunes pasado por la mañana.', ask: 'O que ela informou?', choices: [
      { text: 'Fez o pedido na segunda-feira passada, de manhã', ok: true, next: 'p4', effect: { Pedido: 'segunda passada, manhã' }, why: '"El lunes pasado" = segunda passada; "por la mañana" = de manhã.' },
      { text: 'Vai fazer o pedido na próxima segunda', ok: false, why: '"Lo hice" está no passado e "pasado" é passado.' },
    ] },
    { id: 'p4', say: 'Gracias. ¿Cuándo tendré una respuesta?', ask: 'Escreva em espanhol que vai verificar e responder amanhã.', write: { must: [{ any: ['revis', 'verific', 'compruebo', 'comprobar', 'miro'], miss: 'Diga que vai verificar (reviso, verifico, compruebo).' }, { any: ['mañana'], miss: 'Diga quando: mañana (com ñ).' }],
      forbid: [{ re: 'manana', strict: true, why: '"manana" sem ñ não é "mañana" (amanhã): o ñ muda a palavra. Escreva mañana.' }, { re: '\\b(no puedo|no voy|no lo|nunca|no)\\b', why: 'Há uma negação: a cliente entenderia que você NÃO vai verificar ou responder.' }, { re: 'ayer|la semana que viene|el proximo', why: 'O prazo está errado: a resposta é para mañana.' }],
      examples: ['Lo reviso y le respondo mañana.', 'Voy a comprobarlo y le contesto mañana.', 'Verifico el pedido y le escribo mañana.'] } },
  ],
};
const rewrite: Activity = { kind: 'write', id: 'es-10-b', lang: 'es', concept: 'es.inedita', prompt: 'Situação nova, sem frase pronta. Um colega pede para trocar seu turno de sexta para sábado. Você NÃO pode na sexta, mas pode no sábado de manhã. Responda em espanhol com suas palavras.',
  produce: { must: [{ any: ['sabado'], miss: 'Cite o dia que você pode: el sábado.' }, { any: ['manana', 'mañana'], miss: 'Cite o período: por la mañana.' }, { any: ['puedo', 'vale', 'bien', 'perfecto', 'de acuerdo', 'me viene', 'disponible', 'libre'], miss: 'Diga que isso é possível (puedo, me viene bien...).' }],
    forbid: [{ re: 'no (puedo|me viene|voy)( bien)?( el)? sabado', why: 'A negação cai sobre o sábado: ele entenderia que você NÃO pode no sábado, o contrário do que quer dizer.' }, { re: 'sabado (por la tarde|por la noche|a la tarde)', why: 'Você só pode de manhã; "tarde/noche" muda o horário.' }],
    examples: ['El viernes no puedo, pero el sábado por la mañana sí.', 'El sábado por la mañana me viene bien.', 'No puedo el viernes; puedo trabajar el sábado por la mañana.'] } };
const noteChoice = choice('es-10-c', 'es.registro', 'Qual abertura é adequada para escrever a uma cliente que você ainda não conhece?', [
  ['Buenos días, gracias por su mensaje.', 'Cumprimento cordial, com "usted" (su).', true],
  ['¡Ey, qué pasa, tío!', 'Informal demais para atendimento.'],
  ['Responde ya.', 'É uma ordem, sem cumprimento.'],
]);

export const spanishCases: PhaseDef[] = [
  { id: 'es-9', title: 'Conversa: cambiar una cita', goal: 'Remarcar um horário com uma amiga, entendendo a resposta e escrevendo uma aceitação curta.', minutes: 15, requires: ['es-8'], recovery: ['es-10'],
    lesson: ['Nível introdutório (A1-A2 do Quadro Europeu): interagir de forma simples sobre dias, horários e combinados. Você vai ler a fala dela, escolher o que dizer e escrever uma resposta curta.', 'Atenção: uma negação (no puedo) ou um número trocado muda o que a outra pessoa entende. Depois de cada escolha, o portal explica em português o que ela entendeu.', 'Escrita: faltar um acento costuma ser aceito, mas o ñ muda a palavra (mañana ≠ manana). Não há avaliação de pronúncia: o áudio ainda não está disponível. Isto não prepara para certificação.'],
    activities: [meeting, register, accent] },
  { id: 'es-10', title: 'Conversa: aclarar un pedido', goal: 'Entender uma reclamação, pedir um dado com educação e responder com um prazo, e depois fazer o mesmo numa situação nova.', minutes: 18, assessment: true, requires: ['es-9'],
    lesson: ['Agora o registro é profissional: educado, claro, com "usted" e com prazo. Você vai atender uma cliente e depois enfrentar uma situação nova, sem frases prontas.', 'O avaliador procura a intenção da sua frase (dia, horário, negação) e aceita várias formas corretas. Frases muito diferentes das esperadas podem ser recusadas: reescreva de outro jeito.'],
    activities: [order, rewrite, noteChoice] },
];
