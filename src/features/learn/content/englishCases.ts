import type { Activity, PhaseDef } from '../types';
import { choice, fill } from './h';

const NEG = "(\\b\\w+n't\\b|\\bcan'?t\\b|\\bcannot\\b|\\bnot\\b|\\bno\\b|\\bnever\\b)";

/** Conversa 1 (cotidiana): remarcar um encontro quando há conflito de horário. Cada escolha muda a próxima fala e a agenda. */
const meeting: Activity = {
  kind: 'dialogue', id: 'en-9-a', lang: 'en', concept: 'en.remarcar', prompt: 'Um amigo escreve para você. Você tem um compromisso no horário combinado e precisa remarcar. Responda passo a passo: cada escolha muda o que ele diz a seguir e a agenda ao lado.',
  task: { Dia: 'terça', Hora: '15h' }, start: 'n1',
  nodes: [
    { id: 'n1', say: 'Hi! Are we still meeting on Tuesday at 3?', ask: 'Você não pode na terça às 15h. O que responde?', choices: [
      { text: "Sorry, I can't on Tuesday. Can we meet on Wednesday?", ok: true, next: 'n2a', effect: { Dia: 'quarta', Hora: '15h' }, why: 'Ele entendeu que você NÃO pode na terça e sugeriu a quarta. Ótimo: pediu para remarcar com educação.' },
      { text: "Sorry, I can't on Tuesday. Can we meet at 5 pm instead?", ok: true, next: 'n2b', effect: { Hora: '17h' }, why: 'Ele entendeu que a terça continua, mas você quer outro horário (17h).' },
      { text: 'Yes, I can.', ok: false, why: 'Ele entendeu que você CONFIRMOU terça às 15h, o contrário do que você precisa.' },
      { text: "I can't Wednesday.", ok: false, why: 'Ele entendeu que você não pode na QUARTA. O dia errado entrou na frase, e a terça nem foi mencionada.' },
    ] },
    { id: 'n2a', say: 'Wednesday is busy for me, sorry. How about Thursday at 10 in the morning?', ask: 'O que ele propôs?', choices: [
      { text: 'Quinta-feira, às 10h da manhã', ok: true, next: 'n3a', effect: { Dia: 'quinta', Hora: '10h' }, why: 'Isso: "Wednesday is busy" = quarta ocupada; "Thursday at 10 in the morning" = quinta, 10h da manhã.' },
      { text: 'Quarta-feira, às 10h', ok: false, why: 'Ele disse que quarta está ocupada ("busy"): a proposta é a quinta.' },
      { text: 'Quinta-feira, às 10h da noite', ok: false, why: '"In the morning" é de manhã, não à noite.' },
    ] },
    { id: 'n2b', say: "5 is too late for me, I finish work at 6. Is 4 pm okay?", ask: 'O que ele respondeu?', choices: [
      { text: 'Às 17h é tarde para ele; ele propõe 16h', ok: true, next: 'n3b', effect: { Hora: '16h' }, why: '"Too late" = tarde demais; "4 pm" = 16h.' },
      { text: 'Ele aceitou as 17h', ok: false, why: '"5 is too late for me" recusa as 17h.' },
      { text: 'Ele propõe encontrar às 18h', ok: false, why: '18h é quando ele TERMINA o trabalho ("I finish work at 6"), não o horário proposto.' },
    ] },
    { id: 'n3a', say: 'So, Thursday at 10?', ask: 'Aceite a quinta às 10h, em inglês, com suas palavras.', write: { must: [{ any: ['thursday'], miss: 'Diga o dia combinado: Thursday.' }, { any: ['\\b10\\b', 'ten'], miss: 'Diga o horário: 10.' }, { any: ['fine', 'ok', 'okay', 'great', 'good', 'perfect', 'works', '\\byes\\b', 'sure', 'see you'], miss: 'Faltou concordar (por exemplo: fine, great, OK, see you).' }],
      forbid: [{ re: NEG, why: 'Esta frase tem uma negação (can\'t, not, no): ele entenderia que você RECUSA a quinta às 10h.' }, { re: 'friday|wednesday|tuesday', why: 'Você citou outro dia da semana. O combinado é quinta (Thursday).' }],
      examples: ['Thursday at 10 is fine.', 'Yes, Thursday at 10 works for me!', "Great, see you Thursday at 10."] } , effect: {} },
    { id: 'n3b', say: 'So, 4 pm on Tuesday?', ask: 'Aceite terça às 16h, em inglês, com suas palavras.', write: { must: [{ any: ['tuesday'], miss: 'Diga o dia: Tuesday.' }, { any: ['\\b4\\b', 'four', '\\b16\\b'], miss: 'Diga o horário: 4 pm.' }, { any: ['fine', 'ok', 'okay', 'great', 'good', 'perfect', 'works', '\\byes\\b', 'sure', 'see you'], miss: 'Faltou concordar (por exemplo: fine, great, OK, see you).' }],
      forbid: [{ re: NEG, why: 'Esta frase tem uma negação: ele entenderia que você RECUSA terça às 16h.' }, { re: '\\b(5|five|6|six|3|three)\\b', why: 'O horário combinado é 4 pm (16h); você citou outro.' }],
      examples: ['Tuesday at 4 pm is fine.', 'Yes, 4 pm on Tuesday works for me.', 'Great, see you Tuesday at four!'] } },
  ],
};
const register = choice('en-9-b', 'en.registro', 'Num pedido a um amigo, qual frase soa natural para recusar um horário?', [
  ["Sorry, I can't on Tuesday.", 'Natural e educada: pede desculpa e diz o que não é possível.', true],
  ['No Tuesday.', 'Seria entendida, mas soa seca demais para quem você quer manter por perto.'],
  ["I'm Tuesday.", 'Estrutura que não existe em inglês: não diz que você não pode.'],
]);
const contraction = fill('en-9-c', 'en.remarcar', "Complete: Sorry, I ___ on Tuesday. (você não pode, forma contraída)", ["can't", 'cant', 'cannot', 'can not'], "Can't é a forma curta de cannot. Cannot e can not também são aceitas.");

/** Conversa 2 (profissional): esclarecer um pedido. */
const order: Activity = {
  kind: 'dialogue', id: 'en-10-a', lang: 'en', concept: 'en.pedido', prompt: 'Você atende clientes de uma loja. Uma cliente escreve sobre um pedido. Entenda o problema, peça o que falta e responda ao final. Cada escolha muda a conversa e a ficha do pedido.',
  task: { Pedido: '?', Situação: 'a investigar' }, start: 'p1',
  nodes: [
    { id: 'p1', say: 'Hello, I ordered 20 notebooks but I only received 12. Could you check?', ask: 'Qual é o problema?', choices: [
      { text: 'Pediu 20 cadernos e chegaram 12', ok: true, next: 'p2', effect: { Situação: '8 cadernos faltando' }, why: '"I ordered 20... only received 12" = pedi 20, só recebi 12.' },
      { text: 'Pediu 12 cadernos e chegaram 20', ok: false, why: 'Os números estão trocados: o pedido foi de 20 e chegaram 12.' },
      { text: 'Pediu 20 cadernos e nenhum chegou', ok: false, why: '"Only received 12" quer dizer que chegaram 12, não zero.' },
    ] },
    { id: 'p2', say: '(Você precisa localizar o pedido.)', ask: 'Qual pergunta é a mais adequada para atender a cliente?', choices: [
      { text: 'Could you send me the order number, please?', ok: true, next: 'p3a', why: 'Educada ("Could you... please") e pede um dado concreto.' },
      { text: 'When did you place the order, please?', ok: true, next: 'p3b', why: 'Também serve: a data ajuda a achar o pedido.' },
      { text: 'What is your problem?', ok: false, why: 'Registro inadequado: soa agressivo para atendimento ao cliente. Prefira "How can I help?".' },
      { text: 'Send me the number.', ok: false, why: 'É uma ordem, sem "please" nem "could you". Para uma cliente, soa ríspido.' },
    ] },
    { id: 'p3a', say: "Sure, it's order 4471.", ask: 'O que ela informou?', choices: [
      { text: 'O número do pedido: 4471', ok: true, next: 'p4', effect: { Pedido: '4471' }, why: '"Order 4471" = pedido 4471.' },
      { text: 'Que são 4471 cadernos', ok: false, why: '"Order" é o número do pedido, não a quantidade.' },
    ] },
    { id: 'p3b', say: 'I placed it last Monday, in the morning.', ask: 'O que ela informou?', choices: [
      { text: 'Fez o pedido na segunda-feira passada, de manhã', ok: true, next: 'p4', effect: { Pedido: 'segunda passada, manhã' }, why: '"Last Monday" = segunda passada; "in the morning" = de manhã.' },
      { text: 'Vai fazer o pedido na próxima segunda', ok: false, why: '"Placed" está no passado e "last" é passado.' },
    ] },
    { id: 'p4', say: 'Thank you. When can I expect an answer?', ask: 'Escreva em inglês que você vai verificar e responder amanhã.', write: { must: [{ any: ['check', 'verify', 'look into', 'investigate'], miss: 'Diga que vai verificar (check, look into).' }, { any: ['tomorrow'], miss: 'Diga quando: tomorrow.' }],
      forbid: [{ re: NEG, why: 'Há uma negação: a cliente entenderia que você NÃO vai verificar ou responder.' }, { re: 'yesterday|next week', why: 'O prazo errado: a resposta é para amanhã (tomorrow).' }],
      examples: ["I'll check it and reply tomorrow.", 'I will look into it and answer you tomorrow.', 'We will verify the order and get back to you tomorrow.'] } },
  ],
};
const rewrite: Activity = { kind: 'write', id: 'en-10-b', lang: 'en', concept: 'en.inedita', prompt: 'Situação nova, sem frase pronta. Uma colega pede para trocar seu turno de sexta para sábado. Você NÃO pode na sexta, mas pode no sábado de manhã. Responda em inglês com suas palavras.',
  produce: { must: [{ any: ['saturday'], miss: 'Cite o dia que você pode: Saturday.' }, { any: ['morning'], miss: 'Cite o período: morning (manhã).' }, { any: ['\\bcan\\b', '\\bok\\b', 'okay', 'fine', 'works', 'sure', '\\byes\\b', 'available', '\\bfree\\b', '\\bgood\\b', 'great', 'perfect', 'possible'], miss: 'Diga que isso é possível (can, works, fine, good...).' }],
    forbid: [{ re: "(\\b\\w+n't|\\bcan'?t|\\bcannot|\\bnot|\\bnever)\\s+(be\\s+|do\\s+|make\\s+|come\\s+|work\\s+)?(on\\s+)?saturday", why: 'A negação cai sobre o sábado: ela entenderia que você NÃO pode no sábado, o contrário do que quer dizer.' }, { re: 'saturday (afternoon|evening|night)', why: 'Você só pode de manhã; "afternoon/evening" muda o horário.' }],
    examples: ["I can't do Friday, but I can work Saturday morning.", 'Saturday morning works for me.', "Sorry, Friday is not possible. Saturday morning is fine."] } };
const noteChoice = choice('en-10-c', 'en.registro', 'Qual abertura é adequada para escrever a uma cliente que você ainda não conhece?', [
  ['Hello, thank you for your message.', 'Cumprimento neutro e cordial.', true],
  ['Hey dude, what\'s up?', 'Informal demais para atendimento.'],
  ['Answer now.', 'É uma ordem, sem cumprimento.'],
]);

export const englishCases: PhaseDef[] = [
  { id: 'en-9', title: 'Conversa: remarcar um encontro', goal: 'Remarcar um horário com um amigo, entendendo a resposta e escrevendo uma aceitação curta.', minutes: 15, requires: ['en-8'], recovery: ['en-10'],
    lesson: ['Nível introdutório (A1-A2 do Quadro Europeu): interagir de forma simples sobre dias, horários e combinados. Você vai ler a fala dele, escolher o que dizer e escrever uma resposta curta.', 'Atenção: uma negação (can\'t, not, no) ou um número trocado muda o que a outra pessoa entende. Depois de cada escolha, o portal explica em português o que ele entendeu.', 'Não há avaliação de pronúncia: o áudio ainda não está disponível. Isto não é preparação para certificação.'],
    activities: [meeting, register, contraction] },
  { id: 'en-10', title: 'Conversa: esclarecer um pedido', goal: 'Entender uma reclamação, pedir um dado com educação e responder com um prazo, e depois fazer o mesmo numa situação nova.', minutes: 18, assessment: true, requires: ['en-9'],
    lesson: ['Agora o registro é profissional: educado, claro e com prazo. Você vai atender uma cliente, depois enfrentar uma situação nova, sem frases prontas.', 'O avaliador procura a intenção da sua frase (dia, horário, negação), e aceita várias formas corretas. Frases muito diferentes das esperadas podem ser recusadas: reescreva de outro jeito.'],
    activities: [order, rewrite, noteChoice] },
];
