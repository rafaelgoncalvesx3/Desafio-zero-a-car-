export type TipCategory =
  | 'all'
  | 'doces'
  | 'bebidas'
  | 'cafe_manha'
  | 'lanche'
  | 'sobremesa'
  | 'fora_casa';

export interface SugarFreeTip {
  id: string;
  category: Exclude<TipCategory, 'all'>;
  swapFrom: string;
  swapTo: string;
  title: string;
  howTo: string;
  whyItWorks: string;
  prepTime: string;
}

export const TIP_CATEGORIES: { id: TipCategory; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'doces', label: 'Vontade de doce' },
  { id: 'bebidas', label: 'Bebidas' },
  { id: 'cafe_manha', label: 'Café da manhã' },
  { id: 'lanche', label: 'Lanche da tarde' },
  { id: 'sobremesa', label: 'Sobremesa' },
  { id: 'fora_casa', label: 'Fora de casa' },
];

export const SUGAR_FREE_TIPS: SugarFreeTip[] = [
  {
    id: 'refri_agua_gas',
    category: 'bebidas',
    swapFrom: 'Refrigerante ou suco de caixinha',
    swapTo: 'Água com gás, limão espremido e hortelã',
    title: 'Refrescância cítrica sem açúcar',
    howTo:
      'Encha um copo com bastante gelo, esprema meio limão tahiti ou siciliano, complete com água com gás e amasse levemente 3 folhas de hortelã.',
    whyItWorks:
      'As bolhas e a acidez entregam a mesma sensação refrescante do refrigerante e cortam rapidamente a vontade de algo doce depois do almoço.',
    prepTime: '1 min',
  },
  {
    id: 'chocolate_cacau',
    category: 'doces',
    swapFrom: 'Chocolate ao leite ou bombom',
    swapTo: 'Cacau 70% a 85% ou lascas de coco tostado',
    title: 'Quadradinho de cacau intenso',
    howTo:
      'Derreta um quadrado pequeno de chocolate 70%+ devagar na boca ou combine com 5 amêndoas torradas sem sal.',
    whyItWorks:
      'A gordura boa do cacau e das oleaginosas traz saciedade rápida e satisfaz o cérebro sem provocar pico de glicose.',
    prepTime: 'Pronto',
  },
  {
    id: 'sorvete_banana',
    category: 'sobremesa',
    swapFrom: 'Sorvete industrializado',
    swapTo: 'Creme gelado de banana com cacau em pó',
    title: 'Sorvete natural de 2 ingredientes',
    howTo:
      'Congele rodelas de banana bem madura por 3 horas. Bata no processador com 1 colher de chá de cacau 100% (ou pasta de amendoim integral) até ficar cremoso.',
    whyItWorks:
      'A doçura vem apenas da fruta inteira com fibras, deixando a textura idêntica à de um gelato.',
    prepTime: '3 min',
  },
  {
    id: 'cafe_canela',
    category: 'cafe_manha',
    swapFrom: 'Café adoçado ou achocolatado',
    swapTo: 'Café coado com canela em pó',
    title: 'Café aromático sem adoçar',
    howTo:
      'Polvilhe uma pitada de canela diretamente sobre o pó de café antes de passar a água quente. Opcional: finalize com leite morno.',
    whyItWorks:
      'A canela dá aroma levemente adocicado e suaviza o amargor, ajudando o paladar a se adaptar em menos de uma semana.',
    prepTime: '2 min',
  },
  {
    id: 'iogurte_frutas',
    category: 'cafe_manha',
    swapFrom: 'Iogurte saborizado e granola doce',
    swapTo: 'Iogurte natural integral com morango e chia',
    title: 'Tigela cremosa da manhã',
    howTo:
      'Misture iogurte natural de 2 ingredientes (leite e fermento) com frutas picadas, sementes de chia e castanhas trituradas.',
    whyItWorks:
      'Proteína e fibras logo cedo mantêm a energia estável e reduzem drasticamente a fome por doces à tarde.',
    prepTime: '2 min',
  },
  {
    id: 'cha_gelado_hibisco',
    category: 'bebidas',
    swapFrom: 'Chá pronto de garrafa ou energético doce',
    swapTo: 'Chá gelado de hibisco com rodelas de laranja',
    title: 'Chá gelado vibrante para a tarde',
    howTo:
      'Prepare o chá de hibisco concentrado, deixe esfriar e sirva sobre gelo com uma rodela fina de laranja ou pedaços de maçã.',
    whyItWorks:
      'Visual bonito, sabor frutado natural e zero açúcar adicionado. Ótimo para deixar pronto em uma jarra na geladeira.',
    prepTime: '5 min',
  },
  {
    id: 'maca_pasta',
    category: 'lanche',
    swapFrom: 'Biscoito recheado ou barra de cereal',
    swapTo: 'Maçã fatiada com pasta de amendoim integral',
    title: 'Crocância doce com saciedade',
    howTo:
      'Corte 1 maçã em fatias e passe uma fina camada de pasta de amendoim sem açúcar (confira o rótulo: apenas amendoim torrado). Polvilhe canela.',
    whyItWorks:
      'Combina a textura crocante que o cérebro pede no lanche com gordura boa e fibras que seguram a fome por horas.',
    prepTime: '2 min',
  },
  {
    id: 'brigadeiro_tamara',
    category: 'doces',
    swapFrom: 'Brigadeiro tradicional',
    swapTo: 'Trufa rápida de tâmara, cacau e castanha',
    title: 'Docinho de emergência para o dia difícil',
    howTo:
      'Triture 4 tâmaras sem caroço, 2 colheres de castanha-de-caju e 1 colher de cacau 100%. Enrole em pequenas bolinhas.',
    whyItWorks:
      'Ajuda a passar por festas ou momentos de estresse forte sem açúcar refinado (consuma com moderação, pois ainda tem doçura concentrada).',
    prepTime: '5 min',
  },
  {
    id: 'festa_combinado',
    category: 'fora_casa',
    swapFrom: 'Chegar na festa com fome',
    swapTo: 'Lanche proteico antes de sair + água com gás',
    title: 'Estratégia tranquila para festas e encontros',
    howTo:
      'Antes de sair, coma ovos mexidos, queijo curado ou um punhado de castanhas. Chegando lá, segure um copo de água com gás e limão na mão.',
    whyItWorks:
      'Sem fome acumulada e com uma bebida gostosa na mão, fica muito mais fácil curtir a conversa sem pensar na mesa de doces.',
    prepTime: '3 min',
  },
  {
    id: 'mousse_abacate',
    category: 'sobremesa',
    swapFrom: 'Pudim ou mousse tradicional',
    swapTo: 'Creme de abacate com cacau e limão',
    title: 'Mousse aveludado pós-jantar',
    howTo:
      'Bata meio abacate maduro com 1 colher de sopa de cacau 100%, gotas de limão e um fio pequeno de extrato natural de baunilha.',
    whyItWorks:
      'A cremosidade do abacate e o perfume da baunilha enganam o paladar de forma surpreendente e promovem ótima saciedade noturna.',
    prepTime: '3 min',
  },
  {
    id: 'pipoca_caseira',
    category: 'lanche',
    swapFrom: 'Snacks doces ou pipoca caramelizada',
    swapTo: 'Pipoca de panela com azeite e páprica',
    title: 'Belisco salgado para o fim do dia',
    howTo:
      'Estoure milho de pipoca na panela com um fio de azeite ou óleo de coco. Tempere com sal e páprica defumada ou cúrcuma.',
    whyItWorks:
      'Quebra o hábito automático de buscar açúcar assistindo série à noite com um snack leve e rico em fibras.',
    prepTime: '5 min',
  },
  {
    id: 'rotulo_atencao',
    category: 'fora_casa',
    swapFrom: 'Produtos "fit" com açúcar disfarçado',
    swapTo: 'Ler a lista de ingredientes em 10 segundos',
    title: 'Olho vivo nos nomes ocultos do açúcar',
    howTo:
      'Nos mercados e restaurantes, desconfie de palavras como maltodextrina, xarope de glicose, açúcar invertido, dextrose e melado logo nos primeiros ingredientes.',
    whyItWorks:
      'Muitos alimentos aparentemente salgados (molhos, pães, barras proteicas) escondem açúcar e reativam a vontade de doce.',
    prepTime: '10 seg',
  },
];

export const DAILY_ENCOURAGEMENT_MESSAGES = [
  'Os primeiros 3 a 5 dias são os mais intensos. Depois disso, a vontade cai muito.',
  'Quando bater vontade de doce, beba um copo de água gelada e espere 10 minutos.',
  'O paladar se recalibra rápido: frutas que pareciam neutras voltam a ter sabor doce intenso.',
  'Um escorregão não apaga os dias limpos que você já construiu. Volte no próximo check-in.',
  'Dormir bem reduz diretamente o impulso por açúcar no dia seguinte.',
];
