import type { TrackDef } from '../types';
import { choice, fill, match, order } from './h';
import { spanishCases } from './spanishCases';

export const spanish: TrackDef = {
  id: 'spanish', title: 'Espanhol', instructionLang: 'pt',
  description: 'Primeiros passos úteis em espanhol: cumprimentar, se apresentar, perguntar, falar de trabalho e entender diálogos curtos, com atenção aos falsos amigos do português.',
  objectives: ['Cumprimentar e se despedir', 'Se apresentar e falar de trabalho', 'Usar ser e fazer perguntas básicas', 'Reconhecer vocabulário de trabalho e dia a dia', 'Evitar falsos amigos comuns', 'Entender diálogos curtos'],
  estimateNote: 'Tempos são estimativas. Este módulo é introdutório e não promete fluência nem equivale a certificação de nível.',
  engine: { kind: 'static', simulated: false, note: 'Atividades corrigidas por comparação com variações aceitas (sem acento, caixa e pontuação final; ¿ e ¡ são ignorados). Áudio ainda pendente: tudo funciona sem som.' },
  sources: [
    { title: 'Instituto Cervantes · Plan curricular (referência de nível e temas)', url: 'https://cvc.cervantes.es/ensenanza/biblioteca_ele/plan_curricular/indice.htm' },
    { title: 'Instituto Cervantes · Plan curricular: presentaciones', url: 'https://cvc.cervantes.es/ensenanza/biblioteca_ele/plan_curricular/presentaciones.htm' },
  ],
  worlds: [{
    id: 'es-w1', title: 'Mundo 1 · Primeros contactos', description: 'Saludar, presentarse y conversar en el trabajo.',
    phases: [
      {
        id: 'es-1', title: 'Saludos: cumprimentos', goal: 'Cumprimentar e se despedir de forma adequada ao horário.', minutes: 8,
        lesson: ['*Hola* serve a qualquer hora. Por horário: *Buenos días* (de manhã), *Buenas tardes* (da hora do almoço até o fim da tarde), *Buenas noches* (à noite, ao chegar ou ao se despedir para dormir).', 'Para perguntar como a pessoa está: *¿Cómo estás?* (informal) ou *¿Cómo está usted?* (formal). Despedidas: *Adiós*, *Hasta luego*, *Hasta mañana*.'],
        activities: [
          choice('es-1-a', 'es.saludos', 'São 9h da manhã e você entra no escritório. O que dizer?', [['Buenas noches', 'Noches é para a noite.'], ['Buenos días', 'Cumprimento da manhã.', true], ['Hasta luego', 'Isso é despedida.']]),
          match('es-1-b', 'es.saludos', 'Associe a situação à expressão.', [['Despedir-se até logo', 'Hasta luego'], ['Cumprimentar à tarde', 'Buenas tardes'], ['Perguntar como alguém está (informal)', '¿Cómo estás?'], ['Despedir-se até amanhã', 'Hasta mañana']]),
          fill('es-1-c', 'es.saludos', '— ¿Cómo estás? — Muy ___, gracias. (resposta positiva)', ['bien'], 'Muy bien, gracias.'),
          order('es-1-d', 'es.saludos', 'Monte a pergunta "Como você está?"', ['¿Cómo', 'estás?'], 'Palavra de pergunta + verbo.'),
        ],
      },
      {
        id: 'es-2', title: 'Presentarse: se apresentar', goal: 'Dizer nome, país e profissão.', minutes: 10, requires: ['es-1'],
        lesson: ['*Me llamo Ana.* ou *Soy Ana.* País: *Soy de Brasil.* Profissão: *Soy diseñadora.* / *Trabajo como diseñadora.* Diferente do inglês, a profissão não leva artigo: *Soy ingeniero* (não "soy un ingeniero", salvo com adjetivo).', 'Ao conhecer alguém: *Mucho gusto.* ou *Encantado/Encantada.* Resposta: *Igualmente.*'],
        activities: [
          fill('es-2-a', 'es.presentarse', 'Me ___ Carlos. (verbo "chamar-se", 1ª pessoa)', ['llamo'], 'Me llamo = meu nome é.'),
          fill('es-2-b', 'es.presentarse', '___ de Brasil. (eu sou)', ['soy'], 'Soy = eu sou.'),
          choice('es-2-c', 'es.presentarse', 'Qual frase está correta para dizer sua profissão (engenheiro)?', [['Soy un ingeniero.', 'Para dizer apenas a profissão, não se usa artigo.'], ['Soy ingeniero.', 'Sem artigo: forma natural.', true], ['Estoy ingeniero.', 'Profissão usa ser, não estar.']]),
          order('es-2-d', 'es.presentarse', 'Ordene: "Muito prazer."', ['Mucho', 'gusto.'], 'Expressão fixa de apresentação.'),
        ],
      },
      {
        id: 'es-3', title: 'Ser: soy, eres, es', goal: 'Usar o verbo ser com cada sujeito.', minutes: 10, requires: ['es-2'],
        lesson: ['*Ser*: *yo soy*, *tú eres*, *él/ella es*, *nosotros somos*, *ellos son*. Usa-se para identidade, origem e profissão.', 'Perguntas ganham ¿ no começo e ? no fim: *¿Eres de Brasil?* Negação com *no* antes do verbo: *No soy médico.*'],
        activities: [
          match('es-3-a', 'es.ser', 'Ligue o sujeito à forma correta de ser.', [['Yo', 'soy'], ['Tú', 'eres'], ['Ella', 'es'], ['Ellos', 'son']]),
          fill('es-3-b', 'es.ser', 'Mis colegas ___ de México. (plural)', ['son'], 'Colegas (ellos) = son.'),
          order('es-3-c', 'es.ser', 'Faça a pergunta "Você é do Brasil?"', ['¿Eres', 'de', 'Brasil?'], 'Em espanhol, o sujeito pode ser omitido; o verbo já indica a pessoa.', [['¿Eres', 'de', 'Brasil?']]),
          choice('es-3-d', 'es.ser', 'Qual frase está correta?', [['Ella son mi jefa.', 'Ella combina com es.'], ['Ella es mi jefa.', 'Ella + es.', true], ['Ella soy mi jefa.', 'Soy só combina com yo.']]),
        ],
      },
      {
        id: 'es-4', title: 'Preguntas básicas', goal: 'Fazer perguntas com Qué, Dónde, Quién e Cuántos años.', minutes: 10, requires: ['es-3'],
        lesson: ['*¿Cómo te llamas?* (como você se chama) *¿De dónde eres?* (de onde você é) *¿Quién es?* (quem é) *¿Cuántos años tienes?* (quantos anos você tem — em espanhol "tem" anos, com *tener*).', 'Palavras de pergunta levam acento: *qué, dónde, quién, cómo, cuántos*. O ¿ abre a pergunta.'],
        activities: [
          match('es-4-a', 'es.preguntas', 'Ligue a pergunta ao que ela pergunta.', [['¿Cómo te llamas?', 'O nome'], ['¿De dónde eres?', 'A origem'], ['¿Cuántos años tienes?', 'A idade'], ['¿Quién es?', 'Quem é a pessoa']]),
          order('es-4-b', 'es.preguntas', 'Ordene: "De onde você é?"', ['¿De', 'dónde', 'eres?'], 'De dónde + eres.'),
          fill('es-4-c', 'es.preguntas', '¿Cuántos años ___? (você tem)', ['tienes'], 'Em espanhol a idade usa tener: tienes.'),
          choice('es-4-d', 'es.preguntas', 'Como perguntar a idade de alguém?', [['¿Cuántos años tienes?', 'Usa tener.', true], ['¿Cuántos años eres?', 'Idade não usa ser.'], ['¿Qué años tienes?', 'Pergunta-se "cuántos".']]),
        ],
      },
      {
        id: 'es-5', title: 'Cotidiano: números, días y hora', goal: 'Usar números, dias da semana e dizer as horas.', minutes: 10, requires: ['es-4'],
        lesson: ['Dias (em minúscula): lunes, martes, miércoles, jueves, viernes, sábado, domingo. Números: uno, dos, tres... diez, veinte, treinta.', 'Horas: *Es la una.* (1h), *Son las tres.* (3h), *Son las tres y media.* (3h30). Marcar: *La reunión es el lunes a las diez.*'],
        activities: [
          match('es-5-a', 'es.cotidiano', 'Ligue o número à palavra.', [['3', 'tres'], ['10', 'diez'], ['20', 'veinte'], ['7', 'siete']]),
          fill('es-5-b', 'es.cotidiano', 'La reunión es ___ lunes a las diez. (artigo)', ['el'], 'Dias da semana levam el: el lunes.'),
          choice('es-5-c', 'es.cotidiano', 'Como se diz 12h30?', [['Son las doce y media.', 'Y media = e meia.', true], ['Son las doce menos media.', 'Não é a expressão usada.'], ['Es las doce y media.', 'Para horas no plural: son las.']]),
          order('es-5-d', 'es.cotidiano', 'Ordene: "A reunião é na terça às dez."', ['La', 'reunión', 'es', 'el', 'martes', 'a', 'las', 'diez.'], 'el + dia, a las + hora.'),
        ],
      },
      {
        id: 'es-6', title: 'Vocabulario de trabajo y falsos amigos', goal: 'Reconhecer vocabulário de trabalho e evitar falsos amigos.', minutes: 12, requires: ['es-5'],
        lesson: ['Palavras úteis: *reunión* (reunião), *correo* (e-mail), *plazo* (prazo), *agenda*, *equipo* (equipe), *jefe* (chefe), *informe* (relatório), *cliente*.', 'Falsos amigos: *embarazada* = grávida (não "constrangida"); *exquisito* = delicioso; *largo* = comprido (não "largo"); *oficina* = escritório; *salir* = sair, mas *saliva* é outra coisa. Atenção ao parecido que significa outra coisa.'],
        activities: [
          match('es-6-a', 'es.trabajo', 'Ligue a palavra ao significado.', [['plazo', 'prazo'], ['reunión', 'reunião'], ['informe', 'relatório'], ['jefe', 'chefe']]),
          choice('es-6-b', 'es.falsosamigos', 'Seu colega diz "Estoy embarazada". O que quer dizer?', [['Estou constrangida', 'É o falso amigo: em espanhol, constrangida seria avergonzada.'], ['Estou grávida', 'Embarazada = grávida.', true]]),
          choice('es-6-c', 'es.falsosamigos', 'O que significa "oficina" no trabalho?', [['Oficina mecânica', 'Falso amigo: em espanhol, oficina é o escritório.'], ['Escritório', 'Oficina = lugar onde se trabalha em escritório.', true]]),
          fill('es-6-d', 'es.trabajo', 'Por favor, envíame el ___ antes del viernes. (relatório)', ['informe'], 'Informe = relatório.'),
        ],
      },
      {
        id: 'es-7', title: 'Diálogos cortos', goal: 'Entender um diálogo curto e responder perguntas sobre ele.', minutes: 12, requires: ['es-6'],
        lesson: ['Ler um diálogo é procurar quem fala, sobre o quê e os detalhes (nomes, horas, lugares). Não precisa entender cada palavra: encontre as que respondem à pergunta.'],
        activities: [
          choice('es-7-a', 'es.dialogo', '¿Quién es Lucas?', [['El gerente', 'Ele se apresenta como o novo diseñador.'], ['El nuevo diseñador', '"Soy el nuevo diseñador".', true], ['Un cliente', 'Não há cliente.']], { code: '— Hola, soy Lucas. Soy el nuevo diseñador.\n— Hola Lucas, me llamo Marta. Mucho gusto. La reunión del equipo es a las diez.\n— ¡Perfecto, hasta luego!' }),
          choice('es-7-b', 'es.dialogo', '¿A qué hora es la reunión?', [['A las diez', '"a las diez".', true], ['A las dos', 'Não aparece.'], ['No dice la hora', 'O horário é dito.']], { code: '— Hola, soy Lucas. Soy el nuevo diseñador.\n— Hola Lucas, me llamo Marta. Mucho gusto. La reunión del equipo es a las diez.\n— ¡Perfecto, hasta luego!' }),
          fill('es-7-c', 'es.dialogo', 'Marta diz "Mucho gusto". Resposta natural: "___."', ['igualmente', 'encantado', 'mucho gusto', 'el gusto es mío'], 'Igualmente (ou encantado) responde ao mucho gusto.'),
          order('es-7-d', 'es.dialogo', 'Monte: "Perfeito, até logo!"', ['¡Perfecto,', 'hasta', 'luego!'], 'Despedida comum depois de combinar algo.'),
        ],
      },
      {
        id: 'es-8', title: 'Desafío final: primer día en una conferencia', goal: 'Usar o que aprendeu numa situação nova.', minutes: 14, assessment: true, requires: ['es-7'],
        lesson: ['Situação nova: você chega a uma conferência e conversa com a recepção e com um colega. Use saudações, apresentação, ser, perguntas, vocabulário e atenção aos falsos amigos.'],
        activities: [
          choice('es-8-a', 'es.saludos', 'São 7h da noite e você chega ao evento. Qual cumprimento?', [['Buenos días', 'Días é de manhã.'], ['Buenas noches', 'Noches serve para a noite.', true], ['Hasta mañana', 'É despedida.']]),
          order('es-8-b', 'es.presentarse', 'Ordene: "Meu nome é Rafael e sou do Brasil."', ['Me', 'llamo', 'Rafael', 'y', 'soy', 'de', 'Brasil.'], 'Me llamo + nome; soy de + país.', [['Soy', 'Rafael', 'y', 'soy', 'de', 'Brasil.']]),
          fill('es-8-c', 'es.ser', 'Los ponentes ___ de España. (eles são)', ['son'], 'Plural de ellos: son.'),
          fill('es-8-d', 'es.preguntas', '— ¿___ está la recepción? — En la planta baja. (pergunta de lugar: onde)', ['dónde', 'donde'], 'Perguntamos lugar com dónde.'),
          choice('es-8-e', 'es.falsosamigos', 'Sua colega diz "El café es exquisito". O que ela quer dizer?', [['O café é esquisito (estranho)', 'Falso amigo.'], ['O café é delicioso', 'Exquisito = delicioso.', true]]),
          choice('es-8-f', 'es.dialogo', '— Hola, soy Dana, del equipo de marketing. ¿Vienes al taller? — Sí, empieza a las nueve. — ¡Perfecto, vamos juntos!\n¿A qué viene Dana?', [['Al taller', 'Ela pergunta se a outra pessoa vem ao taller (workshop).', true], ['A una entrevista', 'Não há entrevista.'], ['A comer', 'Não há refeição.']]),
        ],
      },
    ],
  }],
};
/* Conversas ramificadas (aditivas): entram no fim do Mundo 1. */
spanish.worlds[0].phases.push(...spanishCases);
spanish.sources.push({ title: 'Conselho da Europa · CEFR: escala global (descritor A1)', url: 'https://www.coe.int/en/web/common-european-framework-reference-languages/table-1-cefr-3.3-common-reference-levels-global-scale' });
{ const all = spanish.worlds[0].phases.flatMap((p) => p.activities) as { id: string; skill?: string; review?: string }[];
  { const a = all.find((x) => x.id === 'es-9-a'); if (a) { a.skill = 'Você remarcou a cita entendendo a proposta e aceitou com a intenção certa.'; a.review = 'Rever: negação (no puedo) e horários.'; } }
  { const a = all.find((x) => x.id === 'es-10-a'); if (a) { a.skill = 'Você entendeu o problema do pedido, pediu um dado com "usted" e deu um prazo (mañana, com ñ).'; a.review = 'Rever: tratamento de usted e o ñ de mañana.'; } }
}
