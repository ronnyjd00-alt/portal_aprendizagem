import type { TrackDef } from '../types';
import { choice, fill, match, order } from './h';
import { powerbiDecision } from './powerbiCases';

const MS = 'https://learn.microsoft.com';
const vendas: { columns: string[]; rows: (string | number)[][] } = { columns: ['Data', 'Produto', 'Região', 'Receita (R$)', 'Custo (R$)'], rows: [['2026-01-05', 'Café', 'Sul', 1200, 700], ['2026-01-09', 'Chá', 'Norte', 800, 600], ['2026-02-03', 'Café', 'Norte', 1500, 800], ['2026-02-11', 'Bolo', 'Sul', 500, 300]] };

export const powerbi: TrackDef = {
  id: 'powerbi', title: 'Power BI', instructionLang: 'pt',
  description: 'Entenda como dados viram análise: colunas e tipos, tabelas ligadas por relacionamentos, visuais, filtros e o raciocínio das medidas.',
  objectives: ['Reconhecer linhas, colunas e tipos de dados', 'Entender chaves e relacionamentos entre tabelas', 'Escolher o visual certo para uma pergunta', 'Interpretar filtros e painéis', 'Raciocinar sobre medidas e contexto de filtro'],
  estimateNote: 'Tempos são estimativas para quem está começando.',
  engine: { kind: 'static', simulated: true, note: 'Simulação conceitual: as atividades usam tabelas e painéis de exemplo mostrados no portal. Não executa o Power BI nem DAX. A prática no Power BI Desktop complementa esta trilha.' },
  sources: [
    { title: 'Microsoft Learn: Power BI', url: `${MS}/en-us/training/powerplatform/power-bi` },
    { title: 'Microsoft Learn: Fundamentos de visualização de dados', url: `${MS}/en-us/training/modules/explore-fundamentals-data-visualization` },
    { title: 'Microsoft Learn: Usar visuais no Power BI', url: `${MS}/training/modules/visuals-in-power-bi/` },
    { title: 'Microsoft Learn: Criar seu primeiro modelo de dados (relacionamentos)', url: `${MS}/en-us/training/modules/build-your-first-data-model/exercise-create-relationships` },
  ],
  worlds: [{
    id: 'bi-w1', title: 'Mundo 1 · Dos dados ao painel', description: 'Entender os dados, ligá-los, mostrá-los e interpretá-los.',
    phases: [
      {
        id: 'bi-1', title: 'Linhas, colunas e tipos', goal: 'Descrever uma tabela de dados e o tipo de cada coluna.', minutes: 10,
        lesson: ['Dados chegam em tabelas: cada linha é um registro (uma venda) e cada coluna é uma característica (data, produto, valor). Todo visual do Power BI parte disso.', 'Cada coluna tem um tipo: texto, número inteiro, decimal, data ou verdadeiro/falso. O tipo define o que dá para fazer: somar números, ordenar datas, agrupar textos.'],
        activities: [
          choice('bi-1-a', 'bi.tabela', 'Na tabela abaixo, o que representa cada linha?', [['Um produto', 'Café aparece em mais de uma linha: a linha não é o produto.'], ['Uma venda (registro)', 'Cada linha é um registro com data, produto, região e valores.', true], ['Uma região', 'Sul aparece em duas linhas.']], { hints: ['Veja o que muda de uma linha para outra.'] }),
          match('bi-1-b', 'bi.tipos', 'Ligue cada coluna ao tipo mais adequado.', [['Data', 'Data'], ['Produto', 'Texto'], ['Receita (R$)', 'Número decimal'], ['Entregue? (sim/não)', 'Verdadeiro/falso']], 'O tipo certo libera as operações certas.'),
          fill('bi-1-c', 'bi.tabela', 'Cada ___ da tabela é uma característica do registro (data, produto, valor).', ['coluna', 'colunas'], 'Linhas são registros; colunas são características.'),
        ].map((a) => ({ ...a, table: [{ name: 'Vendas', ...vendas }] })),
      },
      {
        id: 'bi-2', title: 'Por que o tipo importa', goal: 'Prever o que acontece quando o tipo da coluna está errado.', minutes: 10, requires: ['bi-1'],
        lesson: ['Se a coluna Receita vier como texto, o Power BI não soma: "1200" vira só um texto. Se a data vier como texto, não dá para agrupar por mês ou ordenar no tempo.', 'Antes de montar um visual, confira os tipos. Quase todo "o gráfico não faz sentido" começa num tipo errado.'],
        activities: [
          choice('bi-2-a', 'bi.tipos', 'A coluna Receita foi importada como texto. O que acontece ao tentar somá-la?', [['Soma normalmente', 'Textos não são somados como números.'], ['Não há soma útil: é preciso converter a coluna para número', 'Converter o tipo resolve.', true], ['Soma só os valores positivos', 'Não existe essa regra; o problema é o tipo.']]),
          choice('bi-2-b', 'bi.tipos', 'As datas vieram como "05/01/2026" em texto. Qual é o efeito mais provável num gráfico por mês?', [['Aparece o mês certo em ordem cronológica', 'Só acontece com o tipo Data.'], ['Os valores ficam em ordem alfabética, sem agrupar por mês', 'Como texto, "05/01" e "05/02" são só sequências de caracteres.', true], ['O gráfico converte sozinho', 'Não há conversão automática garantida.']]),
          order('bi-2-c', 'bi.tipos', 'Ordene os passos antes de criar um visual.', ['Importar os dados', 'Conferir o tipo de cada coluna', 'Corrigir os tipos errados', 'Criar o visual'], 'Corrigir tipos vem antes de visualizar.'),
        ],
      },
      {
        id: 'bi-3', title: 'Tabelas e relacionamentos', goal: 'Ligar duas tabelas por uma chave e prever o efeito.', minutes: 14, requires: ['bi-2'],
        lesson: ['Dados raramente cabem numa tabela só. Uma tabela de fatos (vendas) guarda eventos; uma de dimensão (produtos) guarda descrições. A ligação entre elas é um relacionamento, feito por uma coluna em comum (a chave).', 'No tipo mais comum, "um para muitos", cada produto aparece uma vez na tabela de produtos e muitas vezes nas vendas. A chave da tabela "um" não pode repetir.'],
        activities: [
          choice('bi-3-a', 'bi.relacionamento', 'Qual coluna liga as tabelas Vendas e Produtos?', [['Receita', 'Valores de receita não identificam o produto.'], ['ProdutoID, que existe nas duas', 'É a chave em comum.', true], ['Data', 'Data não descreve o produto.']]),
          choice('bi-3-b', 'bi.relacionamento', 'Qual lado é o "um" e qual é o "muitos" entre Produtos e Vendas?', [['Produtos é "um"; Vendas é "muitos"', 'Cada produto aparece uma vez em Produtos e várias em Vendas.', true], ['Produtos é "muitos"; Vendas é "um"', 'É o contrário: Vendas repete o produto.'], ['Os dois são "um"', 'Vendas repete ProdutoID.']]),
          choice('bi-3-c', 'bi.relacionamento', 'Se a tabela Produtos tiver ProdutoID 2 duas vezes, o que quebra?', [['Nada', 'Uma chave repetida no lado "um" torna a ligação ambígua.'], ['O relacionamento um-para-muitos, porque o lado "um" precisa de chave única', 'Cada venda poderia pertencer a dois produtos.', true]]),
        ].map((a) => ({ ...a, table: [{ name: 'Produtos', columns: ['ProdutoID', 'Produto', 'Categoria'], rows: [[1, 'Café', 'Bebida'], [2, 'Chá', 'Bebida'], [3, 'Bolo', 'Doce']] }, { name: 'Vendas', columns: ['VendaID', 'ProdutoID', 'Receita (R$)'], rows: [[10, 1, 1200], [11, 2, 800], [12, 1, 1500], [13, 3, 500]] }] })),
      },
      {
        id: 'bi-4', title: 'Escolhendo o visual', goal: 'Escolher o visual adequado para cada pergunta.', minutes: 12, requires: ['bi-3'],
        lesson: ['O visual certo depende da pergunta. Comparar categorias: barras ou colunas. Evolução no tempo: linhas. Um número só (total, meta): cartão. Detalhe linha a linha: tabela. Parte de um todo com poucas fatias: pizza ou rosca (com moderação).', 'Evite visuais que dificultam a leitura: pizza com muitas fatias, 3D, eixos cortados.'],
        activities: [
          match('bi-4-a', 'bi.visual', 'Ligue a pergunta ao visual mais indicado.', [['Qual produto vendeu mais?', 'Barras'], ['Como a receita evoluiu mês a mês?', 'Linhas'], ['Qual é a receita total?', 'Cartão'], ['Quais vendas aconteceram hoje, linha a linha?', 'Tabela']], 'Comparar categorias = barras; tempo = linhas; um valor = cartão; detalhe = tabela.'),
          choice('bi-4-b', 'bi.visual', 'Você quer mostrar a receita de 12 produtos em ordem. Qual é a melhor escolha?', [['Pizza com 12 fatias', 'Muitas fatias dificultam a comparação.'], ['Barras ordenadas da maior para a menor', 'Barras comparam bem muitas categorias.', true], ['Cartão', 'Um cartão mostra um número só.']]),
          choice('bi-4-c', 'bi.visual', 'Quando um gráfico de linhas é mais adequado do que barras?', [['Quando o eixo é o tempo e importa a tendência', 'Linhas mostram continuidade e tendência.', true], ['Quando há categorias sem ordem', 'Para categorias sem ordem, barras comparam melhor.'], ['Quando há um único valor', 'Para um valor, use cartão.']]),
        ],
      },
      {
        id: 'bi-5', title: 'Filtros e segmentações', goal: 'Prever o efeito de um filtro nos números do painel.', minutes: 12, requires: ['bi-4'],
        lesson: ['Um filtro restringe quais linhas entram nos cálculos. A segmentação (slicer) é um filtro que a pessoa clica no painel. Quando você escolhe "Sul", todos os visuais ligados a ela recalculam só com as linhas do Sul.', 'Interpretar bem é sempre perguntar: "este número está filtrado? por quê?"'],
        activities: [
          { kind: 'dashboard', id: 'bi-5-a', concept: 'bi.filtro', prompt: 'A segmentação está em Região = Sul. Veja a tabela completa. Qual receita total o cartão deve mostrar?', table: [{ name: 'Vendas', ...vendas }], chart: { type: 'card', title: 'Receita total (Região = Sul)', data: [['Total', 1700]] }, options: [{ text: 'R$ 4.000', why: 'Esse é o total sem filtro.' }, { text: 'R$ 1.700', why: 'Sul tem 1.200 + 500.', correct: true }, { text: 'R$ 2.300', why: 'Esse é o total da região Norte.' }] },
          choice('bi-5-b', 'bi.filtro', 'Dois visuais da página mostram totais diferentes para o mesmo mês. Qual é a causa mais provável?', [['O Power BI errou a soma', 'Muito raro; investigue antes os filtros.'], ['Um deles tem um filtro (do visual ou da página) que o outro não tem', 'Filtros diferentes mudam as linhas consideradas.', true], ['Os dois estão sempre certos e iguais', 'Com filtros diferentes, podem divergir.']]),
          choice('bi-5-c', 'bi.filtro', 'Qual a diferença entre filtro e segmentação?', [['Nenhuma', 'A diferença é quem controla.'], ['A segmentação é um filtro visível que a pessoa clica no painel', 'Ela fica na página para quem lê o painel.', true], ['Filtros só funcionam em tabelas', 'Filtram qualquer visual.']]),
        ],
      },
      {
        id: 'bi-6', title: 'Medidas: o raciocínio', goal: 'Entender por que uma medida recalcula e por que a margem não é média de médias.', minutes: 16, requires: ['bi-5'],
        lesson: ['Uma medida é um cálculo que roda no contexto: se há filtro por região, ela calcula só para aquela região. Por isso o mesmo "Receita Total" muda de valor conforme o visual.', 'Cuidado com razões: margem % = lucro total ÷ receita total, e não a média das margens de cada linha. Calcule soma e divisão, nessa ordem. Em DAX (a linguagem de fórmulas do Power BI) isso aparece como `DIVIDE(SUM(Lucro), SUM(Receita))`; aqui você pratica o raciocínio, sem executar DAX.'],
        activities: [
          fill('bi-6-a', 'bi.medida', 'Com Receita = 1200 + 800 + 1500 + 500, a receita total é ___.', ['4000', '4.000', 'R$ 4000', 'R$ 4.000'], 'Soma de todas as linhas no contexto sem filtro.'),
          fill('bi-6-b', 'bi.medida', 'Lucro = Receita − Custo, linha a linha. Com receita total 4000 e custo total 2400, qual é a margem % total (lucro ÷ receita)? Responda só o número.', ['40', '40%', '40 %', '0,4', '0.4'], 'Lucro total 1600; 1600 ÷ 4000 = 0,4 = 40%.'),
          choice('bi-6-c', 'bi.medida', 'Por que a "média das margens de cada linha" pode enganar?', [['Porque linhas grandes e pequenas pesam igual', 'A média simples dá o mesmo peso a uma venda de R$ 500 e a uma de R$ 1.500.', true], ['Porque margem não pode ser calculada', 'Pode, com soma e divisão.'], ['Porque a média sempre dá o total', 'Não dá.']]),
          choice('bi-6-d', 'bi.medida', 'Uma medida "Receita Total" mostra valores diferentes em dois cartões na mesma página. O que isso indica?', [['A medida está quebrada', 'Normalmente é só o contexto.'], ['Cada cartão está num contexto de filtro diferente', 'A medida recalcula para o que está filtrado.', true]]),
        ].map((a) => ({ ...a, table: [{ name: 'Vendas', ...vendas }] })),
      },
      {
        id: 'bi-7', title: 'Lendo um painel', goal: 'Responder perguntas de negócio a partir de visuais.', minutes: 14, requires: ['bi-6'],
        lesson: ['Ler um painel é responder: o que o número mostra, comparado com quê, em que período, com quais filtros? Procure o título, a unidade, o filtro ativo e a escala do eixo.'],
        activities: [
          { kind: 'dashboard', id: 'bi-7-a', concept: 'bi.leitura', prompt: 'Qual produto teve a maior receita?', chart: { type: 'bar', title: 'Receita por produto (R$)', data: [['Café', 2700], ['Chá', 800], ['Bolo', 500]] }, options: [{ text: 'Chá', why: 'Chá aparece com 800.' }, { text: 'Café', why: 'Café tem a barra mais alta (2.700).', correct: true }, { text: 'Bolo', why: 'Bolo é o menor (500).' }] },
          { kind: 'dashboard', id: 'bi-7-b', concept: 'bi.leitura', prompt: 'O que o gráfico mostra sobre a receita de janeiro a abril?', chart: { type: 'line', title: 'Receita por mês (R$)', data: [['Jan', 2000], ['Fev', 2000], ['Mar', 2600], ['Abr', 3100]] }, options: [{ text: 'Queda contínua', why: 'Os valores sobem.' }, { text: 'Estável em janeiro e fevereiro e crescendo depois', why: 'Jan e Fev iguais (2.000); depois sobe para 2.600 e 3.100.', correct: true }, { text: 'Crescimento de 100% de janeiro a fevereiro', why: 'Jan e Fev têm o mesmo valor.' }] },
          choice('bi-7-c', 'bi.leitura', 'Um cartão mostra "Receita: 1.700" e o título não diz mais nada. O que você deve verificar antes de usar o número?', [['Nada', 'Sem contexto, o número pode estar filtrado.'], ['Se há algum filtro ou segmentação ativo e qual o período', 'Número sem contexto leva a decisões erradas.', true]]),
        ],
      },
      {
        id: 'bi-8', title: 'Desafio final: painel de atendimento', goal: 'Interpretar um painel de outro assunto, sem exemplo parecido.', minutes: 18, assessment: true, requires: ['bi-7'],
        lesson: ['Agora o assunto é outro: um painel de atendimento ao cliente. Use o que aprendeu sobre tipos, relacionamentos, visuais, filtros e medidas.'],
        activities: [
          { kind: 'dashboard', id: 'bi-8-a', concept: 'bi.leitura', prompt: 'Em qual canal o tempo médio de resposta foi o pior?', chart: { type: 'bar', title: 'Tempo médio de resposta (min)', data: [['E-mail', 240], ['Chat', 8], ['Telefone', 3]] }, options: [{ text: 'Chat', why: 'Chat tem 8 min.' }, { text: 'E-mail', why: 'E-mail tem 240 min, o maior.', correct: true }, { text: 'Telefone', why: 'Telefone tem 3 min, o menor.' }] },
          choice('bi-8-b', 'bi.visual', 'Você quer mostrar a evolução de chamados abertos semana a semana. Qual visual?', [['Linhas, com semana no eixo', 'Evolução no tempo pede linhas.', true], ['Cartão', 'Mostra um número só.'], ['Pizza', 'Pizza não mostra evolução.']]),
          choice('bi-8-c', 'bi.relacionamento', 'A tabela Chamados tem AgenteID repetido em várias linhas e a tabela Agentes tem AgenteID único. Qual é o relacionamento correto?', [['Um (Agentes) para muitos (Chamados)', 'Cada agente atende muitos chamados.', true], ['Um (Chamados) para muitos (Agentes)', 'Está invertido.'], ['Sem relacionamento', 'Existe uma chave comum.']]),
          fill('bi-8-d', 'bi.medida', 'Foram 50 chamados, 45 resolvidos. A taxa de resolução (resolvidos ÷ total), em %, é ___.', ['90', '90%', '90 %', '0,9', '0.9'], '45 ÷ 50 = 0,9 = 90%.'),
          choice('bi-8-e', 'bi.filtro', 'O cartão mostra 120 chamados, mas a segmentação está em Mês = Março. O que 120 representa?', [['Todos os chamados do ano', 'O filtro restringe a março.'], ['Os chamados de março', 'O contexto de filtro se aplica ao cartão.', true]]),
        ],
      },
    ],
  }],
};
/* Fase de decisão (aditiva): fecha o Mundo 1. */
powerbi.worlds[0].phases.push(powerbiDecision);
{ const note = (id: string, skill: string, review: string) => { const a = powerbiDecision.activities.find((x) => x.id === id); if (a) { a.skill = skill; a.review = review; } };
  note('bi-9-b', 'Você percebeu que o filtro mudou o denominador da participação (o total passou a ser só do produto filtrado).', 'Rever: qual é o denominador depois de um filtro.');
  note('bi-9-d', 'Você limitou a conclusão ao contexto filtrado em vez de generalizar para a empresa.', 'Rever: o que um painel filtrado permite concluir.'); }
