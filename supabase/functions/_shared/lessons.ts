// Trilha de lições da Cora (PROMPT 8): textos curtos + quiz de 3 perguntas.
//
// Conteúdo FIXO (não vem da IA): assim é revisável, sempre igual para todos e
// funciona mesmo se a IA estiver fora. O servidor corrige o quiz com este
// mesmo arquivo (a resposta certa nunca depende do navegador).
//
// Regra editorial: só conceitos. Nenhuma lição cita ativo específico, promete
// rentabilidade ou diz o que comprar.

export interface QuizQuestion {
  question: string;
  options: readonly string[];
  /** Índice da opção certa. */
  answer: number;
  /** Por que a resposta certa é a certa (mostrado depois de responder). */
  why: string;
}

export interface Lesson {
  slug: string;
  title: string;
  /** Uma frase para a lista de lições. */
  summary: string;
  /** Parágrafos curtos. */
  body: readonly string[];
  quiz: readonly QuizQuestion[];
}

/** Acertos mínimos para concluir a lição. */
export const LESSON_PASS = 2;

export const LESSONS: readonly Lesson[] = [
  {
    slug: "emergency_reserve",
    title: "Reserva de emergência",
    summary: "O colchão que vem antes de qualquer outro investimento.",
    body: [
      "Reserva de emergência é um dinheiro guardado para imprevistos: perder o emprego, consertar o carro, uma despesa de saúde.",
      "Ela precisa de duas coisas: segurança (quase não oscilar) e liquidez diária (poder resgatar em um dia útil). Por isso costuma ficar em títulos como o Tesouro Selic ou CDBs com liquidez diária de bancos sólidos.",
      "Uma referência comum é juntar de 3 a 6 meses do seu custo de vida. Com a reserva pronta, você não precisa vender um investimento de risco na pior hora.",
    ],
    quiz: [
      {
        question: "Qual é a principal função da reserva de emergência?",
        options: [
          "Render o máximo possível",
          "Cobrir imprevistos sem precisar vender outros investimentos",
          "Apostar em ações que estão subindo",
        ],
        answer: 1,
        why: "A reserva existe para imprevistos. Rendimento alto não é o objetivo dela.",
      },
      {
        question: "Que característica a reserva precisa ter?",
        options: [
          "Liquidez diária e baixa oscilação",
          "Prazo de resgate de 5 anos",
          "Alta oscilação para render mais",
        ],
        answer: 0,
        why: "Você precisa conseguir resgatar rápido e sem perda quando o imprevisto chega.",
      },
      {
        question: "Uma referência comum para o tamanho da reserva é:",
        options: [
          "1 semana de gastos",
          "3 a 6 meses do custo de vida",
          "Todo o seu patrimônio",
        ],
        answer: 1,
        why: "De 3 a 6 meses de gastos é a referência mais usada. Quem tem renda instável costuma guardar mais.",
      },
    ],
  },
  {
    slug: "fixed_vs_variable",
    title: "Renda fixa x renda variável",
    summary:
      "Por que uns investimentos quase não mexem e outros sobem e descem.",
    body: [
      "Na renda fixa, a regra de rendimento é combinada na hora de investir: por exemplo, 100% do CDI ou a inflação mais uma taxa. Exemplos: Tesouro Direto, CDB, LCI e LCA.",
      "Na renda variável, ninguém sabe o rendimento de antemão. O preço muda todo dia conforme o mercado. Exemplos: ações, FIIs, Fiagros e ETFs.",
      '"Fixa" não quer dizer "sem risco": um título pode oscilar se for vendido antes do vencimento, e o emissor pode ter problemas. Já a renda variável oscila mais, mas também pode render mais no longo prazo.',
    ],
    quiz: [
      {
        question: "Na renda fixa, o que é combinado na hora de investir?",
        options: [
          "O lucro garantido em reais",
          "A regra de rendimento (ex.: % do CDI)",
          "O preço de amanhã",
        ],
        answer: 1,
        why: "Você sabe a regra (ex.: 100% do CDI), mas o valor final depende de como o indicador se comporta.",
      },
      {
        question: "Qual destes é renda variável?",
        options: ["Tesouro Selic", "CDB", "Cotas de um FII"],
        answer: 2,
        why: "As cotas de FIIs são negociadas na bolsa e mudam de preço todo dia.",
      },
      {
        question: '"Renda fixa" quer dizer que não existe risco nenhum?',
        options: [
          "Sim, é 100% garantido",
          "Não, ainda há riscos, como vender antes do vencimento ou o emissor ter problemas",
          "Só existe risco se for na bolsa",
        ],
        answer: 1,
        why: "Todo investimento tem algum risco. Na renda fixa ele costuma ser menor, mas não é zero.",
      },
    ],
  },
  {
    slug: "liquidity",
    title: "Liquidez",
    summary: "Quão rápido um investimento vira dinheiro na conta.",
    body: [
      "Liquidez é a facilidade e a rapidez de transformar um investimento em dinheiro, sem perder valor por causa da pressa.",
      "Um CDB com liquidez diária pode ser resgatado em qualquer dia útil. Um CDB com vencimento em 3 anos pode não permitir resgate antes do prazo. Ações e FIIs podem ser vendidos na bolsa a qualquer momento, mas pelo preço do dia, que pode estar baixo.",
      "Regra prática: dinheiro com data para ser usado (reserva, viagem do ano que vem) pede mais liquidez e menos oscilação.",
    ],
    quiz: [
      {
        question: "Liquidez é:",
        options: [
          "Quanto um investimento rende por ano",
          "A rapidez de transformar o investimento em dinheiro",
          "O risco de perder tudo",
        ],
        answer: 1,
        why: "Liquidez fala de tempo e facilidade de resgate, não de rendimento.",
      },
      {
        question: "Ações têm boa liquidez, mas qual é o cuidado?",
        options: [
          "Você vende pelo preço do dia, que pode estar baixo",
          "Nunca dá para vender",
          "Só dá para vender no vencimento",
        ],
        answer: 0,
        why: "Dá para vender rápido, mas o preço do momento pode estar abaixo do que você pagou.",
      },
      {
        question:
          "Para um dinheiro que você vai usar daqui a 3 meses, o mais coerente é:",
        options: [
          "Algo com liquidez e pouca oscilação",
          "Algo que oscila muito",
          "Algo que só pode ser resgatado em 5 anos",
        ],
        answer: 0,
        why: "Prazo curto pede segurança e resgate fácil.",
      },
    ],
  },
  {
    slug: "diversification",
    title: "Diversificação",
    summary: "Não colocar todos os ovos na mesma cesta.",
    body: [
      "Diversificar é espalhar o patrimônio entre tipos de investimento e setores diferentes, para que um problema em um deles não afete tudo.",
      "Na sua cidade, isso aparece como setores diferentes: fazendas, casas, fábricas, usinas. Se o agro passa por uma seca, os outros bairros continuam de pé.",
      "Diversificar não elimina o risco e não garante lucro. Ajuda a reduzir o impacto de um único tropeço.",
    ],
    quiz: [
      {
        question: "Por que diversificar?",
        options: [
          "Para garantir lucro",
          "Para que um problema em um setor não afete tudo",
          "Para ter mais impostos",
        ],
        answer: 1,
        why: "Diversificar reduz o impacto de um problema isolado. Não garante ganho.",
      },
      {
        question: "Quem tem 5 ações do mesmo setor está:",
        options: [
          "Bem diversificado",
          "Concentrado em um setor só",
          "Sem risco nenhum",
        ],
        answer: 1,
        why: "Várias empresas do mesmo setor tendem a sofrer juntas com os mesmos problemas.",
      },
      {
        question: "Diversificar elimina o risco?",
        options: [
          "Sim, totalmente",
          "Não, reduz o impacto, mas o risco continua",
        ],
        answer: 1,
        why: "O mercado como um todo pode cair. A diversificação ajuda, mas não blinda.",
      },
    ],
  },
  {
    slug: "compound_interest",
    title: "Juros compostos e constância",
    summary: "Juros sobre juros, e por que o tempo pesa mais que o valor.",
    body: [
      'Nos juros compostos, o rendimento de um mês passa a render também nos meses seguintes. É o famoso "juros sobre juros".',
      "Por isso o tempo é tão importante: quem começa cedo, mesmo com pouco, dá mais tempo para esse efeito trabalhar.",
      'Aportar com constância, todo mês e em qualquer valor, costuma pesar mais do que tentar acertar o "melhor momento" de investir. É por isso que a sua cidade dá XP por constância, e não por valor.',
    ],
    quiz: [
      {
        question: "O que são juros compostos?",
        options: [
          "Juros que só incidem sobre o valor inicial",
          "Rendimento que passa a render também nos períodos seguintes",
          "Uma taxa cobrada pelo banco",
        ],
        answer: 1,
        why: 'É o efeito "juros sobre juros": o que você ganhou também passa a render.',
      },
      {
        question: "O que mais ajuda os juros compostos?",
        options: ["Tempo", "Sorte", "Trocar de investimento toda semana"],
        answer: 0,
        why: "Quanto mais tempo o dinheiro fica investido, mais o efeito cresce.",
      },
      {
        question: "Por que este jogo dá XP por constância, e não por valor?",
        options: [
          "Porque aportar sempre, mesmo pouco, é um hábito saudável e justo para qualquer renda",
          "Porque valor não importa nunca",
          "Por acaso",
        ],
        answer: 0,
        why: "Constância é um hábito que qualquer pessoa pode ter, ganhe muito ou pouco.",
      },
    ],
  },
  {
    slug: "income_tax",
    title: "Imposto de renda nos investimentos",
    summary: "O básico de como o IR aparece no que você investe.",
    body: [
      "Muitos investimentos de renda fixa (Tesouro, CDB) seguem uma tabela regressiva: quanto mais tempo o dinheiro fica aplicado, menor a alíquota. Ela vai de 22,5% (até 180 dias) a 15% (acima de 720 dias), sobre o rendimento.",
      "LCI e LCA, para pessoa física, costumam ser isentas de IR. Ações têm regras próprias, como a isenção para vendas de até R$ 20 mil por mês no mercado comum. Os rendimentos mensais de muitos FIIs também são isentos para pessoa física, com condições.",
      "As regras mudam com o tempo. Confira sempre a regra atual na Receita Federal ou com um contador, principalmente na hora da declaração.",
    ],
    quiz: [
      {
        question:
          "Na tabela regressiva da renda fixa, ficar mais tempo aplicado:",
        options: ["Aumenta o imposto", "Diminui a alíquota", "Não muda nada"],
        answer: 1,
        why: "A alíquota cai de 22,5% para até 15% conforme o prazo aumenta.",
      },
      {
        question: "O imposto da renda fixa incide sobre:",
        options: [
          "O valor total investido",
          "O rendimento",
          "O saldo da conta corrente",
        ],
        answer: 1,
        why: "O IR é cobrado sobre o que você ganhou, não sobre o que você colocou.",
      },
      {
        question: "Onde conferir a regra de imposto atual?",
        options: [
          "Em grupos de mensagem",
          "Na Receita Federal ou com um contador",
          "As regras nunca mudam, não precisa conferir",
        ],
        answer: 1,
        why: "As regras mudam. A fonte oficial e um profissional são os caminhos seguros.",
      },
    ],
  },
  {
    slug: "come_cotas",
    title: "Come-cotas",
    summary: "O imposto que alguns fundos cobram duas vezes por ano.",
    body: [
      "Come-cotas é uma antecipação do imposto de renda cobrada em maio e novembro em muitos fundos de investimento abertos (como fundos DI e de renda fixa).",
      'Em vez de vender as suas cotas para pagar o imposto, o fundo reduz a quantidade de cotas que você tem. Daí o nome: o imposto "come" um pouco das cotas.',
      "Fundos de ações não têm come-cotas. FIIs e Fiagros negociados na bolsa também seguem regras próprias. Na hora do resgate, o imposto final é acertado, descontando o que já foi antecipado.",
    ],
    quiz: [
      {
        question: "Quando o come-cotas costuma ser cobrado?",
        options: ["Todo dia", "Em maio e novembro", "Só no resgate"],
        answer: 1,
        why: "É uma antecipação semestral, no último dia útil de maio e de novembro.",
      },
      {
        question: "Como o come-cotas é cobrado?",
        options: [
          "Diminuindo a quantidade de cotas",
          "Por boleto",
          "Descontando do salário",
        ],
        answer: 0,
        why: "O fundo reduz o número de cotas para pagar o imposto antecipado.",
      },
      {
        question: "Fundos de ações têm come-cotas?",
        options: ["Sim", "Não"],
        answer: 1,
        why: "Fundos de ações pagam o imposto só no resgate.",
      },
    ],
  },
  {
    slug: "costs_and_risk",
    title: "Taxas, risco e promessas",
    summary: "Custos que comem o rendimento e sinais de alerta.",
    body: [
      "Taxas de administração, de custódia e de performance reduzem o seu rendimento todo ano. Comparar custos faz diferença no longo prazo.",
      'Risco e retorno andam juntos: quem promete muito retorno com risco zero merece desconfiança. "Rendimento garantido de 5% ao mês" é um sinal clássico de golpe.',
      "Antes de investir, entenda o que é, como resgatar, quanto custa e o que pode dar errado. Para decisões sobre o seu caso, procure um profissional certificado (como um planejador CFP ou um consultor registrado na CVM).",
    ],
    quiz: [
      {
        question: '"Rendimento garantido de 5% ao mês, sem risco" é:',
        options: ["Uma ótima oportunidade", "Um sinal clássico de golpe"],
        answer: 1,
        why: "Não existe retorno alto sem risco. Promessas assim são alerta vermelho.",
      },
      {
        question: "Taxas de administração altas:",
        options: [
          "Reduzem o seu rendimento ao longo do tempo",
          "Não fazem diferença",
          "Sempre significam mais lucro",
        ],
        answer: 0,
        why: "Cada ponto de taxa sai do seu rendimento, todo ano.",
      },
      {
        question: "Para uma decisão sobre o SEU caso, o ideal é:",
        options: [
          "Seguir a dica de um desconhecido na internet",
          "Procurar um profissional certificado",
          "Perguntar no chat da vizinhança",
        ],
        answer: 1,
        why: "Um profissional certificado olha a sua situação inteira e tem responsabilidade pelo que recomenda.",
      },
    ],
  },
];

export function getLesson(slug: string): Lesson | undefined {
  return LESSONS.find((l) => l.slug === slug);
}

/** Corrige o quiz: quantas respostas certas (respostas faltando contam como erradas). */
export function gradeQuiz(lesson: Lesson, answers: readonly number[]): number {
  return lesson.quiz.reduce(
    (sum, q, i) => sum + (answers[i] === q.answer ? 1 : 0),
    0,
  );
}
