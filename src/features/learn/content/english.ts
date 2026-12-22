import type { TrackDef } from '../types';
import { choice, fill, match, order } from './h';
import { englishCases } from './englishCases';

export const english: TrackDef = {
  id: 'english', title: 'Inglês', instructionLang: 'pt',
  description: 'Primeiros passos úteis em inglês: cumprimentar, se apresentar, perguntar, falar de trabalho e entender diálogos curtos.',
  objectives: ['Cumprimentar e se despedir', 'Se apresentar e falar de trabalho', 'Usar o verbo to be e fazer perguntas básicas', 'Reconhecer vocabulário de trabalho e dia a dia', 'Entender diálogos curtos'],
  estimateNote: 'Tempos são estimativas. Este módulo é introdutório e não promete fluência nem equivale a certificação de nível.',
  engine: { kind: 'static', simulated: false, note: 'Atividades corrigidas por comparação com variações aceitas (sem acento, caixa e pontuação final; contrações como I\'m e I am). Áudio ainda pendente: tudo funciona sem som.' },
  sources: [
    { title: 'British Council LearnEnglish · A1 Elementary (referência de nível e temas)', url: 'https://learnenglish.britishcouncil.org/level/understand-your-level/a1-elementary' },
    { title: 'British Council LearnEnglish · Listening A1 (para praticar escuta fora do portal)', url: 'https://learnenglish.britishcouncil.org/free-resources/listening/a1' },
  ],
  worlds: [{
    id: 'en-w1', title: 'Mundo 1 · Primeiros contatos', description: 'Cumprimentar, se apresentar e conversar no trabalho.',
    phases: [
      {
        id: 'en-1', title: 'Greetings: cumprimentos', goal: 'Cumprimentar e se despedir de forma adequada ao horário e à situação.', minutes: 8,
        lesson: ['Informal: *Hi* e *Hello*. Por horário: *Good morning* (de manhã), *Good afternoon* (à tarde), *Good evening* (à noite, ao chegar). *Good night* é para se despedir antes de dormir.', 'Para perguntar como a pessoa está: *How are you?* Resposta comum: *I\'m fine, thanks. And you?* Despedidas: *Goodbye*, *See you later*, *Bye*.'],
        activities: [
          choice('en-1-a', 'en.greetings', 'São 9h da manhã e você entra no escritório. O que dizer?', [['Good night', 'Good night é despedida para quem vai dormir.'], ['Good morning', 'Cumprimento usado de manhã.', true], ['Good evening', 'Evening é para o fim da tarde e a noite.']]),
          match('en-1-b', 'en.greetings', 'Associe a situação à expressão.', [['Chegar à tarde', 'Good afternoon'], ['Despedir-se de um colega até logo', 'See you later'], ['Perguntar como alguém está', 'How are you?'], ['Responder que está bem', "I'm fine, thanks."]]),
          fill('en-1-c', 'en.greetings', '— How are you? — I\'m ___, thanks. (resposta positiva comum)', ['fine', 'good', 'great', 'well', 'ok', 'okay'], 'Várias respostas servem: fine, good, great, well.'),
          order('en-1-d', 'en.greetings', 'Monte a pergunta: "Como você está?"', ['How', 'are', 'you?'], 'A ordem é: palavra de pergunta + verbo + sujeito.'),
        ],
      },
      {
        id: 'en-2', title: 'Introducing yourself: se apresentar', goal: 'Dizer seu nome, país e profissão.', minutes: 10, requires: ['en-1'],
        lesson: ['*My name is Ana.* ou *I\'m Ana.* (contração de *I am*). País: *I\'m from Brazil.* Profissão: *I\'m a designer.* / *I work as a designer.* Antes de profissão no singular usa-se *a* (ou *an* antes de som de vogal: *an engineer*).', 'Ao conhecer alguém: *Nice to meet you.* A resposta é *Nice to meet you, too.*'],
        activities: [
          fill('en-2-a', 'en.intro', 'My name ___ Carlos.', ['is'], 'My name is... Com I, a forma é "I am" ou "I\'m".'),
          fill('en-2-b', 'en.intro', 'Complete com a contração de "I am": ___ from Brazil.', ["i'm", 'i am'], 'I\'m = I am. As duas formas valem.'),
          choice('en-2-c', 'en.intro', 'Qual frase está correta para dizer sua profissão (engenheiro)?', [['I am engineer.', 'No singular, a profissão leva o artigo: a/an.'], ['I am an engineer.', 'Engineer começa com som de vogal: an.', true], ['I am a engineer.', 'Antes de som de vogal usa-se an, não a.']]),
          order('en-2-d', 'en.intro', 'Ordene: "Prazer em conhecer você."', ['Nice', 'to', 'meet', 'you.'], 'Expressão fixa de apresentação.'),
        ],
      },
      {
        id: 'en-3', title: 'To be: am, is, are', goal: 'Escolher a forma certa do verbo to be.', minutes: 10, requires: ['en-2'],
        lesson: ['O verbo *to be* (ser/estar) muda com o sujeito: *I am*, *you are*, *he/she/it is*, *we are*, *they are*.', 'Perguntas: inverta sujeito e verbo — *Are you ready?* Negativas: acrescente *not* — *She is not (isn\'t) here.*'],
        activities: [
          match('en-3-a', 'en.tobe', 'Ligue o sujeito à forma correta.', [['I', 'am'], ['She', 'is'], ['They', 'are'], ['We', 'are']]),
          fill('en-3-b', 'en.tobe', 'My colleagues ___ in a meeting now.', ['are'], 'Colleagues é plural: are.'),
          order('en-3-c', 'en.tobe', 'Faça a pergunta "Você está pronto?"', ['Are', 'you', 'ready?'], 'Nas perguntas com to be, o verbo vem antes do sujeito.'),
          choice('en-3-d', 'en.tobe', 'Qual frase está correta?', [['He are my manager.', 'He combina com is.'], ['He is my manager.', 'He + is.', true], ['He am my manager.', 'Am só combina com I.']]),
        ],
      },
      {
        id: 'en-4', title: 'Basic questions: perguntas básicas', goal: 'Fazer perguntas com What, Where, Who e How old.', minutes: 10, requires: ['en-3'],
        lesson: ['Palavras de pergunta: *What* (o quê), *Where* (onde), *Who* (quem), *How old* (que idade). *What is your name?* *Where are you from?* *Who is she?* *How old are you?*', 'A ordem é: palavra de pergunta + verbo + sujeito (+ resto).'],
        activities: [
          match('en-4-a', 'en.questions', 'Ligue a pergunta ao que ela pergunta.', [['What is your name?', 'O nome'], ['Where are you from?', 'A origem'], ['How old are you?', 'A idade'], ['Who is he?', 'Quem é a pessoa']]),
          order('en-4-b', 'en.questions', 'Ordene: "De onde você é?"', ['Where', 'are', 'you', 'from?'], 'Where + are + you + from.'),
          fill('en-4-c', 'en.questions', '___ is your phone number?', ['what'], 'Perguntamos "o que é" o número: What.'),
          choice('en-4-d', 'en.questions', 'Você quer saber a idade de alguém. Qual pergunta?', [['How old are you?', 'Pergunta usual de idade.', true], ['What old are you?', 'Em inglês perguntamos "how old".'], ['Who are you old?', 'Frase sem sentido.']]),
        ],
      },
      {
        id: 'en-5', title: 'Everyday: números, dias e horas', goal: 'Usar números, dias da semana e dizer as horas em situações simples.', minutes: 10, requires: ['en-4'],
        lesson: ['Dias: Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday (sempre com letra maiúscula). Números: one, two, three... ten, twenty, thirty.', 'Horas: *It\'s three o\'clock.* (3h em ponto), *It\'s half past three.* (3h30), *at nine* (às nove). Para marcar: *The meeting is on Monday at ten.*'],
        activities: [
          match('en-5-a', 'en.everyday', 'Ligue o número à palavra.', [['3', 'three'], ['10', 'ten'], ['20', 'twenty'], ['7', 'seven']]),
          fill('en-5-b', 'en.everyday', 'The meeting is ___ Monday. (preposição)', ['on'], 'Dias da semana usam on.'),
          choice('en-5-c', 'en.everyday', 'Como se diz "É meio-dia e meia"? Escolha a hora 12h30.', [["It's half past twelve.", 'Half past = e meia.', true], ["It's half to twelve.", 'Essa expressão não existe.'], ["It's twelve o'clock.", "O'clock é hora cheia: 12h."]]),
          order('en-5-d', 'en.everyday', 'Ordene: "A reunião é na terça às dez."', ['The', 'meeting', 'is', 'on', 'Tuesday', 'at', 'ten.'], 'On + dia, at + hora.'),
        ],
      },
      {
        id: 'en-6', title: 'Work vocabulary: vocabulário de trabalho', goal: 'Reconhecer e usar palavras comuns do ambiente de trabalho.', minutes: 10, requires: ['en-5'],
        lesson: ['Palavras úteis: *meeting* (reunião), *email*, *deadline* (prazo), *schedule* (agenda), *team* (equipe), *manager* (gerente), *report* (relatório), *client* (cliente).', 'Frases: *I have a meeting at two.* *Please send me the report.* *The deadline is Friday.*'],
        activities: [
          match('en-6-a', 'en.work', 'Ligue a palavra ao significado.', [['deadline', 'prazo'], ['meeting', 'reunião'], ['report', 'relatório'], ['client', 'cliente']]),
          fill('en-6-b', 'en.work', 'Please send me the ___ by Friday. (relatório)', ['report'], 'Report = relatório.'),
          choice('en-6-c', 'en.work', 'Seu colega diz: "The deadline is Friday." O que significa?', [['A reunião é na sexta', 'Deadline não é reunião.'], ['O prazo é sexta-feira', 'Deadline = prazo final.', true], ['O cliente chega na sexta', 'Cliente seria client.']]),
          order('en-6-d', 'en.work', 'Ordene: "Eu tenho uma reunião às duas."', ['I', 'have', 'a', 'meeting', 'at', 'two.'], 'Have a meeting at + hora.'),
        ],
      },
      {
        id: 'en-7', title: 'Short dialogues: diálogos curtos', goal: 'Entender um diálogo curto e responder perguntas sobre ele.', minutes: 12, requires: ['en-6'],
        lesson: ['Ler um diálogo é procurar quem fala, sobre o quê, e os detalhes (nomes, horas, lugares). Você não precisa entender cada palavra: identifique as que respondem à pergunta.', 'Diálogo: — Hi, I\'m Lucas. I\'m the new designer. — Hello Lucas, I\'m Marta. Nice to meet you. The team meeting is at ten. — Great, see you there!'],
        activities: [
          choice('en-7-a', 'en.dialogue', 'Quem é Lucas?', [['O gerente', 'Ele se apresenta como o novo designer.'], ['O novo designer', 'Lucas diz: "I\'m the new designer".', true], ['O cliente', 'Não há menção a cliente.']], { code: "— Hi, I'm Lucas. I'm the new designer.\n— Hello Lucas, I'm Marta. Nice to meet you. The team meeting is at ten.\n— Great, see you there!" }),
          choice('en-7-b', 'en.dialogue', 'Que horas é a reunião?', [['Às dez', '"at ten".', true], ['Às duas', 'Duas não aparece no diálogo.'], ['Não há horário', 'O horário é dito.']], { code: "— Hi, I'm Lucas. I'm the new designer.\n— Hello Lucas, I'm Marta. Nice to meet you. The team meeting is at ten.\n— Great, see you there!" }),
          fill('en-7-c', 'en.dialogue', 'No diálogo, Marta diz "Nice to meet you". Complete a resposta natural de Lucas: "Nice to meet you, ___."', ['too'], 'Nice to meet you, too = igualmente.'),
          order('en-7-d', 'en.dialogue', 'Monte a resposta: "Ótimo, vejo você lá!"', ['Great,', 'see', 'you', 'there!'], 'Expressão comum para confirmar um encontro.'),
        ],
      },
      {
        id: 'en-8', title: 'Desafio final: primeiro dia numa conferência', goal: 'Usar o que aprendeu numa situação nova.', minutes: 14, assessment: true, requires: ['en-7'],
        lesson: ['Situação nova: você chega a uma conferência e fala com uma pessoa na recepção e com um colega. Use cumprimentos, apresentação, to be, perguntas e vocabulário.'],
        activities: [
          choice('en-8-a', 'en.greetings', 'São 7h da noite e você chega ao evento. Qual cumprimento?', [['Good morning', 'Morning é de manhã.'], ['Good evening', 'Evening é para a noite.', true], ['Good night', 'Night é despedida.']]),
          order('en-8-b', 'en.intro', 'Ordene: "Meu nome é Rafael e eu sou do Brasil."', ['My', 'name', 'is', 'Rafael', 'and', "I'm", 'from', 'Brazil.'], 'My name is + nome; I\'m from + país.', [['My', 'name', 'is', 'Rafael', 'and', 'I', 'am', 'from', 'Brazil.']]),
          fill('en-8-c', 'en.tobe', 'The speakers ___ in the main room. (plural)', ['are'], 'Plural: are.'),
          fill('en-8-d', 'en.questions', '— ___ is the conference registration? — It\'s on the first floor. (pergunta sobre lugar)', ['where'], 'Perguntamos o lugar com Where.'),
          match('en-8-e', 'en.work', 'Ligue a palavra ao significado.', [['schedule', 'agenda'], ['team', 'equipe'], ['client', 'cliente'], ['deadline', 'prazo']]),
          choice('en-8-f', 'en.dialogue', '— Hi, I\'m Dana from the marketing team. Are you here for the workshop? — Yes, it starts at nine. — Perfect, let\'s go together!\nPor que Dana está ali?', [['Para o workshop', 'Ela pergunta se a outra pessoa também vem para o workshop.', true], ['Para uma entrevista', 'Não há entrevista.'], ['Para vender algo', 'Não há venda.']]),
        ],
      },
    ],
  }],
};
/* Conversas ramificadas (aditivas): entram no fim do Mundo 1. */
english.worlds[0].phases.push(...englishCases);
english.sources.push({ title: 'Conselho da Europa · CEFR: escala global (descritor A1)', url: 'https://www.coe.int/en/web/common-european-framework-reference-languages/table-1-cefr-3.3-common-reference-levels-global-scale' });
{ const all = english.worlds[0].phases.flatMap((p) => p.activities) as { id: string; skill?: string; review?: string }[];
  { const a = all.find((x) => x.id === 'en-9-a'); if (a) { a.skill = 'Você remarcou o encontro entendendo o que o outro propôs e aceitou com a intenção certa.'; a.review = "Rever: negações (can't) e horários."; } }
  { const a = all.find((x) => x.id === 'en-10-a'); if (a) { a.skill = 'Você entendeu o problema do pedido, pediu um dado com educação e deu um prazo claro.'; a.review = 'Rever: registro educado e prazos (tomorrow).'; } }
}
