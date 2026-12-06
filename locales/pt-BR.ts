// Todo texto que o usuário vê fica aqui (nunca escrito direto nos componentes).
// Para um novo idioma no futuro, crie por exemplo `en.ts` com as mesmas chaves.
// Use {nome} para valores que mudam (ex.: "{count} construções").
export const ptBR = {
  "disclaimer.text":
    "Este jogo é educativo e não constitui recomendação de investimento. Rentabilidade passada não garante rentabilidade futura. Investimentos envolvem risco de perda.",
  "home.tagline":
    "Sua cidade cresce junto com os investimentos que você faz de verdade, na sua própria corretora.",
  "home.openCity": "Já tenho uma cidade",
  "import.title": "Importar extrato",
  "theme.button": "Cenário",
  "theme.ilha": "Ilha",
  "theme.cidade": "Cidade grande",
  "theme.fazenda": "Fazenda",
  "theme.deserto": "Deserto",
  "openFinance.connect": "🏦 Conectar minha corretora ou banco",
  "openFinance.busy": "Conectando…",
  "openFinance.hint":
    "Pelo Open Finance (via Pluggy): você escolhe a instituição e autoriza. Lemos só os investimentos, uma vez, e você confirma o que vira construção.",
  "openFinance.error":
    "Não deu para trazer os investimentos agora. Tente de novo ou importe o extrato.",
  "import.hint":
    "Envie a planilha de POSIÇÃO da B3 (Área do Investidor → Extratos → Posição → baixar em Excel) ou o CSV da sua corretora. O arquivo é lido aqui no seu navegador e não é enviado para lugar nenhum.",
  "import.choose": "Escolher arquivo (.xlsx ou .csv)",
  "import.reading": "Lendo…",
  "import.preview": "Encontramos isto. Desmarque o que não quiser importar:",
  "import.quantity": "{quantity} cotas",
  "import.unknown":
    "Não encontramos no catálogo da B3: {tickers}. Esses ficaram de fora.",
  "import.ignored": "{count} linha(s) não foram entendidas e ficaram de fora.",
  "import.rule":
    "Ativos que já estão na carteira terão a quantidade atualizada para a do extrato. Os novos viram construções na cidade.",
  "import.confirm": "Importar {count} item(ns)",
  "import.done": "Extrato importado: {count} item(ns). Confira a cidade!",
  "import.nothing":
    "Não encontramos investimentos nesse arquivo. Confira se é o extrato de POSIÇÃO.",
  "import.unreadable": "Não conseguimos ler esse arquivo. Use .xlsx ou .csv.",
  "journal.title": "Diário da cidade",
  "journal.open": "Diário",
  "journal.empty":
    "Nada por aqui ainda. Adicione investimentos na Carteira: as notícias aparecem conforme o mercado se mexe, você faz aportes e recebe proventos.",
  "journal.intro":
    "O que aconteceu com a sua cidade e por quê. As oscilações usam o fechamento da B3 de cada dia útil.",
  "journal.farmOf": "Fazenda de {crop}",
  "journal.grew":
    "{place} cresceu {change} na semana, porque as cotas subiram.",
  "journal.shrank":
    "{place} encolheu {change} na semana, porque as cotas caíram. Faz parte: o mercado sobe e desce.",
  "journal.levelUp": "{place} subiu para o nível {level}!",
  "journal.levelDown":
    "{place} voltou para o nível {level}. Quem pensa no longo prazo sofre menos com isso.",
  "journal.contribution":
    "Aporte de {amount} em {place}. Uma muda nova foi plantada!",
  "journal.harvest": "Colheita! {place} rendeu {amount} em {kind}.",
  "journal.harvestPulse": "Colheita {amount}",
  "dividend.kind.dividend": "dividendos",
  "dividend.kind.jcp": "juros sobre capital próprio",
  "dividend.kind.rent": "rendimentos",
  "dividend.kind.interest": "juros",
  "portfolio.position.dividend": "Registrar provento",
  "portfolio.dividend.amount": "Valor recebido (R$)",
  "portfolio.dividend.kind": "Tipo",
  "portfolio.dividend.date": "Data do pagamento",
  "portfolio.dividend.saved":
    "Provento registrado. É hora da colheita na sua cidade!",
  "portfolio.dividend.hint":
    "Proventos são declarados por você (o jogo não busca automaticamente).",
  "crop.corn": "milho",
  "crop.soy": "soja",
  "crop.coffee": "café",
  "crop.orange": "laranja",
  "portfolio.title": "Minha carteira",
  "portfolio.open": "Carteira",
  "portfolio.notice":
    "Aqui você DECLARA o que já investiu na sua corretora ou banco. O jogo nunca compra, vende ou movimenta dinheiro, e não indica investimentos.",
  "portfolio.offline":
    "A carteira precisa da conexão com o servidor e não está disponível no modo offline.",
  "portfolio.total": "Patrimônio declarado",
  "portfolio.invested": "Investido: {value}",
  "portfolio.dayChange": "{change} no último pregão",
  "portfolio.positions": "Meus investimentos",
  "portfolio.empty":
    "Nenhum investimento ainda. Adicione o primeiro acima e veja ele nascer na cidade.",
  "portfolio.error": "Não deu certo. Tente de novo.",
  "portfolio.added": "Pronto! Nasceu na sua cidade: {what}.",
  "portfolio.contributed":
    "Aporte registrado. Uma muda nova foi plantada na cidade!",
  "portfolio.updated": "Valor atualizado.",
  "portfolio.removed":
    "Investimento removido (a construção ligada também saiu da cidade).",
  "portfolio.becomes": "Vira na cidade: {what}",
  "portfolio.add.title": "Adicionar investimento",
  "portfolio.add.market": "Bolsa (ações, FIIs, ETFs)",
  "portfolio.add.fixed": "Renda fixa (Tesouro, CDB)",
  "portfolio.add.search": "Busque pelo código ou nome (ex.: PETR4)",
  "portfolio.add.change": "Trocar",
  "portfolio.add.quantity": "Quantidade de cotas",
  "portfolio.add.price": "Preço pago por cota (R$)",
  "portfolio.add.date": "Data da compra",
  "portfolio.add.save": "Salvar",
  "portfolio.add.fixedHint":
    "Para Tesouro Direto, CDB e parecidos, informe o valor que aparece hoje na sua corretora.",
  "portfolio.add.label": "Nome (ex.: Tesouro Selic 2029)",
  "portfolio.add.value": "Valor atual (R$)",
  "portfolio.add.amount": "Valor do aporte (R$)",
  "portfolio.position.detail": "{quantity} cotas · preço médio {average}",
  "portfolio.position.level": "Nível {level} de {max}",
  "portfolio.position.contribute": "Registrar aporte",
  "portfolio.position.updateValue": "Atualizar valor",
  "portfolio.position.remove": "Remover",
  "portfolio.position.removeHint":
    "Remover tira este investimento da carteira e a construção ligada da cidade. Isso não vende nada na sua corretora.",
  "portfolio.position.removeConfirm": "Remover da carteira",
  "city.selected.linked": "Ligado a: {name}",
  "city.selected.realValue": "Valor: {value}",
  "city.selected.growthLevel": "Nível {level} de {max}",
  "city.selected.linkedHint":
    "O nível vem do valor deste investimento. Para alterar ou remover, use a Carteira.",
  "wealth.real": "carteira real",
  "wealth.realInfo":
    "Soma dos investimentos que você declarou na Carteira, com o preço de fechamento da B3 (atualizado todo dia útil depois do pregão).",

  "home.start": "Começar",
  "career.industrial": "Industrial",
  "career.energy": "Energia",
  "career.banker": "Banqueiro",
  "career.tech": "Empreendedor Tech",
  "career.logistics": "Logística",
  "career.health": "Saúde",
  "career.retiree": "Aposentado previdente",
  "career.saver.description":
    "Cuida da reserva de emergência: dinheiro guardado em investimentos seguros e fáceis de resgatar.",
  "career.saver.chain": "Cofre → Prefeitura → Banco Municipal",
  "career.saver.categories":
    "Tesouro Selic, CDB com liquidez diária, fundos DI",
  "career.saver.yield": "Moedas guardadas no cofre",
  "career.saver.drop": "Praticamente não cai",
  "career.farmer.description":
    "Planta no campo da economia: o agronegócio brasileiro.",
  "career.farmer.chain": "Horta → Milharal → Celeiro → Silo",
  "career.farmer.categories": "Fiagros, ações do agronegócio, ETFs de agro",
  "career.farmer.yield": "Colheita",
  "career.farmer.drop": "Seca ou praga",
  "career.builder.description": "Constrói imóveis que geram aluguel.",
  "career.builder.chain": "Casinha → Sobrado → Prédio → Edifício",
  "career.builder.categories":
    "Fundos imobiliários (FIIs): tijolo, papel, logística, shoppings e lajes",
  "career.builder.yield": "Aluguéis recebidos",
  "career.builder.drop": "Prédio com tapume (vacância)",
  "career.merchant.description":
    "Abre lojas e atende clientes: empresas de varejo e consumo.",
  "career.merchant.chain": "Barraca → Mercadinho → Loja → Rede de lojas",
  "career.merchant.categories": "Ações de varejo e consumo",
  "career.merchant.yield": "Clientes e caixa cheio",
  "career.merchant.drop": "Loja vazia",
  "career.industrial.description": "Põe as fábricas para funcionar.",
  "career.industrial.chain": "Oficina → Fábrica → Polo industrial",
  "career.industrial.categories":
    "Ações de indústria, siderurgia, papel e celulose, commodities",
  "career.industrial.yield": "Produção saindo em caminhões",
  "career.industrial.drop": "Chaminé apagada",
  "career.energy.description": "Leva luz e água para a cidade.",
  "career.energy.chain":
    "Poste → Usina solar → Hidrelétrica → Rede de transmissão",
  "career.energy.categories": "Ações do setor elétrico e de saneamento",
  "career.energy.yield": "Energia acendendo a cidade",
  "career.energy.drop": "Apagão parcial",
  "career.banker.description": "Empresta dinheiro e recebe juros.",
  "career.banker.chain": "Caixa eletrônico → Agência → Sede financeira",
  "career.banker.categories":
    "Ações de bancos e seguradoras, CDBs, LCIs e LCAs",
  "career.banker.yield": "Juros recebidos",
  "career.banker.drop": "Agência fechada",
  "career.tech.description": "Aposta em tecnologia e no mundo todo.",
  "career.tech.chain": "Garagem → Startup → Campus tech",
  "career.tech.categories": "ETFs internacionais, BDRs, ações de tecnologia",
  "career.tech.yield": "Servidores brilhando",
  "career.tech.drop": "Servidor desligado",
  "career.logistics.description": "Faz as mercadorias chegarem ao destino.",
  "career.logistics.chain":
    "Garagem de caminhões → Centro de distribuição → Porto",
  "career.logistics.categories": "Ações de logística, rodovias e portos",
  "career.logistics.yield": "Caminhões e navios circulando",
  "career.logistics.drop": "Pátio parado",
  "career.health.description": "Cuida da saúde da população.",
  "career.health.chain": "Farmácia → Clínica → Hospital",
  "career.health.categories": "Ações do setor de saúde",
  "career.health.yield": "Pacientes atendidos",
  "career.health.drop": "Leitos vazios",
  "career.retiree.description":
    "Desbloqueio avançado: pensa no longo prazo e na aposentadoria.",
  "career.retiree.chain": "Casa de praia → Vila",
  "career.retiree.categories": "Tesouro IPCA+ e previdência",
  "career.retiree.yield": "Pôr do sol na varanda",
  "career.retiree.drop": "—",
  "career.risk.low": "Risco baixo",
  "career.risk.medium": "Risco médio",
  "career.risk.high": "Risco alto",
  "career.label.chain": "Constrói",
  "career.label.categories": "Investimentos ligados",
  "career.label.yield": "Quando rende",
  "career.label.drop": "Quando cai",
  "career.comingSoon": "Em breve",
  "mentor.name": "Cora, a coruja",
  "mentor.intro.1":
    "Olá, {name}! Eu sou a Cora. Vou te acompanhar na construção da sua cidade.",
  "mentor.intro.2":
    "Aqui, a cidade cresce quando VOCÊ investe de verdade, na sua própria corretora. O jogo nunca recebe nem movimenta o seu dinheiro.",
  "mentor.intro.3":
    "Antes de tudo, todo bom investidor tem uma reserva de emergência: dinheiro seguro, que dá para resgatar rápido. Na cidade, ela é o seu Cofre.",
  "mentor.intro.4":
    "Depois, você cresce na sua carreira de {career}. E lembre: eu ensino, mas não recomendo investimentos. Quem decide é você!",
  "mentor.tip.reserve":
    "Reserva de emergência primeiro: o comum é guardar alguns meses de gastos em algo seguro e com resgate rápido.",
  "mentor.tip.diversify":
    "Diversificar é não colocar todos os ovos na mesma cesta. Construções de setores diferentes deixam a cidade mais resistente.",
  "mentor.tip.longTerm":
    "O mercado sobe e desce todo dia. Quem pensa no longo prazo sofre menos com as oscilações.",
  "mentor.tip.compound":
    "Juros compostos são juros sobre juros: quanto antes você começa, mais o tempo trabalha por você.",
  "mentor.tip.risk":
    "Mais retorno esperado quase sempre vem com mais risco. Entenda o que você está comprando.",
  "mentor.tip.fees":
    "Fique de olho nas taxas: parecem pequenas, mas comem parte do rendimento ao longo dos anos.",
  "mentor.tip.noRush":
    "Aqui ninguém fica rico rápido. Constância vale mais do que sorte.",
  "mentor.tip.notAdvice":
    "Lembrete: sou uma mentora educativa. Nada do que eu digo é recomendação de investimento.",
  "mentor.quest.build_vault":
    "Primeira missão: construa seu Cofre, a sua reserva de emergência. Toque em “Cofre” lá embaixo.",
  "mentor.quest.build_career":
    "Muito bem! Agora construa: {building}, da sua carreira de {career}.",
  "mentor.open": "Falar com a Cora",
  "mentor.next": "Próximo",
  "mentor.close": "Entendi",
  "mentor.page.title": "Cora, a mentora",
  "mentor.page.short": "Cora",
  "mentor.page.intro":
    "Converse com a Cora sobre investimentos e sobre a sua cidade, ou faça as lições com quiz. Ela explica conceitos e categorias: nunca indica ativos nem prevê preços.",
  "mentor.tab.chat": "Conversar",
  "mentor.tab.lessons": "Lições ({done}/{total})",
  "mentor.ai.offline":
    "A conversa com a Cora precisa da conta na nuvem. As lições funcionam mesmo assim: experimente a aba Lições!",
  "mentor.ai.empty":
    "Pergunte o que quiser sobre investimentos, conceitos ou sobre a sua cidade. Algumas ideias:",
  "mentor.ai.suggest.1": "O que é liquidez?",
  "mentor.ai.suggest.2": "Por que minha cidade murcha às vezes?",
  "mentor.ai.suggest.3": "Como funciona o come-cotas?",
  "mentor.ai.thinking": "A Cora está pensando…",
  "mentor.ai.placeholder": "Escreva sua pergunta para a Cora",
  "mentor.ai.send": "Enviar",
  "mentor.ai.left": "Perguntas restantes hoje: {left} de {limit}.",
  "mentor.ai.disclaimer":
    "Conteúdo educativo gerado por IA, pode conter erros. Não é recomendação de investimento.",
  "mentor.ai.error.limit":
    "Você chegou ao limite de perguntas de hoje. Amanhã a Cora volta! Enquanto isso, que tal uma lição?",
  "mentor.ai.error.busy":
    "Muita gente conversando com a Cora agora. Tente de novo em um minutinho.",
  "mentor.ai.error.offensive":
    "Vamos manter a conversa gentil? Reescreva a pergunta sem palavras ofensivas.",
  "mentor.ai.error.tooLong": "Pergunta muito longa. Tente resumir um pouco.",
  "mentor.ai.error.unavailable":
    "A Cora não conseguiu responder agora. Tente mais tarde. As lições continuam disponíveis.",
  "mentor.lesson.back": "Voltar às lições",
  "mentor.lesson.xp":
    "Cada lição concluída vale +80 XP. Acerte pelo menos 2 de 3 perguntas.",
  "mentor.lesson.notFound": "Essa lição não existe.",
  "mentor.lesson.quiz": "Quiz: acerte {pass} de {total}",
  "mentor.lesson.submit": "Conferir respostas",
  "mentor.lesson.score": "Você acertou {score} de {total}.",
  "mentor.lesson.passed": "Lição concluída: +80 XP para a sua cidade! 🎉",
  "mentor.lesson.passedAgain": "Muito bem!",
  "mentor.lesson.failed":
    "Quase! Releia o texto com calma e tente de novo, sem pressa.",
  "mentor.lesson.offline":
    "No modo offline o progresso das lições não é guardado.",
  "mentor.lesson.retry": "Tentar de novo",
  "mentor.lesson.error":
    "Não foi possível enviar suas respostas. Confira a internet e tente de novo.",
  "onboarding.title": "Vamos começar",
  "onboarding.step": "Passo {step} de {total}",
  "onboarding.continue": "Continuar",
  "onboarding.back": "Voltar",
  "onboarding.saving": "Salvando…",
  "onboarding.error": "Algo deu errado. Tente de novo.",
  "onboarding.terms.title": "Antes de começar",
  "onboarding.terms.point1":
    "Patrimônio City é um jogo educativo. Nada aqui é recomendação de investimento.",
  "onboarding.terms.point2":
    "O jogo nunca recebe, guarda ou movimenta o seu dinheiro. Você investe na sua própria corretora ou banco.",
  "onboarding.terms.point3":
    "Guardamos o mínimo de dados para o jogo funcionar. Você pode baixar ou apagar tudo quando quiser.",
  "onboarding.terms.accept":
    "Li e aceito os termos de uso e a política de privacidade",
  "onboarding.terms.read": "Ler os termos completos",
  "onboarding.avatar.title": "Crie seu personagem",
  "onboarding.avatar.skin": "Pele",
  "onboarding.avatar.shirt": "Camiseta",
  "onboarding.avatar.hair": "Cabelo",
  "onboarding.avatar.hat": "Chapéu",
  "avatar.hat.none": "Nenhum",
  "avatar.hat.cap": "Boné",
  "avatar.hat.straw": "Palha",
  "avatar.hat.helmet": "Capacete",
  "avatar.hat.beanie": "Gorro",
  "username.label": "Seu nome no jogo",
  "username.hint": "3 a 20 letras, números ou _. Outros jogadores vão ver.",
  "username.error.short": "Use pelo menos 3 caracteres.",
  "username.error.long": "Use no máximo 20 caracteres.",
  "username.error.chars": "Use só letras sem acento, números ou _.",
  "username.error.taken": "Esse nome já está em uso. Escolha outro.",
  "onboarding.career.title": "Escolha sua carreira",
  "onboarding.career.subtitle":
    "Você também já começa como Poupador(a), cuidando da reserva de emergência.",
  "onboarding.mentor.title": "Conheça sua mentora",
  "onboarding.band.title": "Quanto você já tem investido? (opcional)",
  "onboarding.band.hint":
    "Só para montar sua cidade inicial. Guardamos apenas a faixa, nunca o valor, e ninguém mais vê.",
  "onboarding.band.none": "Ainda não invisto",
  "onboarding.band.lt_1k": "Até R$ 1 mil",
  "onboarding.band.1k_10k": "R$ 1 mil a 10 mil",
  "onboarding.band.10k_100k": "R$ 10 mil a 100 mil",
  "onboarding.band.gt_100k": "Mais de R$ 100 mil",
  "onboarding.band.undisclosed": "Prefiro não dizer",
  "onboarding.finish": "Ir para minha cidade",
  "login.title": "Sua cidade está te esperando",
  "login.sub":
    "Entre com o e-mail da sua conta para continuar a cidade em qualquer aparelho. Sem senha: mandamos um link (ou código) para o seu e-mail.",
  "login.card.title": "Entrar na minha cidade",
  "login.sentTitle": "Confira o seu e-mail",
  "login.continueHere": "Continuar neste aparelho",
  "login.noCity": "Ainda não tem uma cidade?",
  "login.create": "Criar minha cidade",
  "login.demo": "Ver a cidade de exemplo",
  "login.offline":
    "O login está desligado neste ambiente. A sua cidade fica salva neste navegador.",
  "login.perk.grow": "Cada investimento vira uma construção",
  "login.perk.friends": "Visite a cidade dos amigos",
  "login.perk.mentor": "A Cora explica o porquê de cada mudança",
  "login.or": "ou",
  "account.title": "Minha conta",
  "account.backToCity": "Voltar para a cidade",
  "account.status.local":
    "Modo offline: contas não estão disponíveis neste ambiente. Seus dados ficam só neste navegador.",
  "account.status.anonymous":
    "Sua cidade está numa conta temporária, salva só neste aparelho.",
  "account.status.registered": "Conta ligada a {email}.",
  "account.save.title": "Salvar meu progresso",
  "account.save.body":
    "Ligue um e-mail à sua conta para não perder a cidade e jogar em outros aparelhos.",
  "account.email": "E-mail",
  "account.sendLink": "Enviar link",
  "account.sent":
    "Enviamos um link para {email}. Abra o e-mail NESTE aparelho e toque no link para confirmar.",
  "account.code.label": "Recebeu um código? Digite aqui",
  "account.code.verify": "Confirmar código",
  "account.signin.title": "Já tenho conta",
  "account.signin.body": "Entre com o e-mail da sua conta.",
  "account.signin.warn":
    "Atenção: ao entrar em outra conta, a cidade temporária deste aparelho fica para trás.",
  "account.google": "Continuar com Google",
  "account.signout": "Sair da conta",
  "account.privacy.title": "Privacidade",
  "account.privacy.showValues": "Mostrar meus valores em R$ para amigos",
  "account.privacy.hint":
    "Desligado por padrão. Outros jogadores veem só percentuais, nível e conquistas.",
  "account.data.title": "Meus dados (LGPD)",
  "account.data.export": "Baixar meus dados (JSON)",
  "account.data.delete": "Excluir minha conta",
  "account.data.deleteHint":
    "Apaga para sempre seu perfil e sua cidade. Não dá para desfazer.",
  "account.data.confirmLabel": "Para confirmar, digite EXCLUIR",
  "account.data.confirmWord": "EXCLUIR",
  "account.data.confirm": "Excluir para sempre",
  "account.error.email": "Digite um e-mail válido.",
  "account.error.rateLimit":
    "Muitos e-mails em pouco tempo. Espere alguns minutos e tente de novo.",
  "account.error.emailExists":
    "Esse e-mail já tem uma conta. Use “Já tenho conta” para entrar.",
  "account.error.code": "Código inválido ou expirado.",
  "account.error.generic": "Não deu certo. Tente de novo.",
  "account.callback.loading": "Confirmando…",
  "account.callback.error": "Não foi possível confirmar o link: {message}",
  "account.profile.title": "Perfil",
  "account.profile.career": "Carreira principal: {career}",
  "terms.title": "Termos de uso e privacidade",
  "terms.draft":
    "Rascunho: este texto ainda precisa ser revisado por um advogado antes do lançamento.",

  "building.vault": "Cofre",
  "building.garden": "Fazenda",
  "building.house": "Casa",
  "building.stall": "Comércio",
  "building.tree": "Árvore",
  "building.grove": "Bosque",
  "building.office": "Prédio comercial",
  "building.seedling": "Muda de aporte",
  "level.grove.1": "Mudas",
  "level.grove.2": "Arvoredo",
  "level.grove.3": "Bosque",
  "level.grove.4": "Parque",
  "level.grove.5": "Grande parque",
  "level.office.1": "Escritório",
  "level.office.2": "Escritório maior",
  "level.office.3": "Prédio comercial",
  "level.office.4": "Torre",
  "level.office.5": "Arranha-céu",
  "building.road": "Rua",
  "building.unknown": "Construção",

  "career.saver": "Poupador",
  "career.farmer": "Fazendeiro",
  "career.builder": "Construtor",
  "career.merchant": "Comerciante",
  "career.decor": "Decoração",

  "level.vault.1": "Cofre",
  "level.vault.2": "Cofre reforçado",
  "level.vault.3": "Prefeitura",
  "level.vault.4": "Prefeitura com cúpula",
  "level.vault.5": "Banco Municipal",
  "level.garden.1": "Horta",
  "level.garden.2": "Milharal brotando",
  "level.garden.3": "Milharal",
  "level.garden.4": "Celeiro",
  "level.garden.5": "Silo",
  "level.house.1": "Casinha",
  "level.house.2": "Casa com quintal",
  "level.house.3": "Sobrado",
  "level.house.4": "Prédio",
  "level.house.5": "Edifício",
  "level.stall.1": "Barraca",
  "level.stall.2": "Mercadinho",
  "level.stall.3": "Loja",
  "level.stall.4": "Loja de dois andares",
  "level.stall.5": "Rede de lojas",

  "city.title": "Minha cidade",
  "city.loading": "Carregando a cidade…",
  "city.count.zero": "Nenhuma construção",
  "city.count.one": "1 construção",
  "city.count.other": "{count} construções",
  "city.storage.cloud": "Salvo na nuvem",
  "city.storage.local": "Modo offline (salvo só neste navegador)",
  "city.saving": "Salvando…",
  "city.saveError": "Não foi possível salvar. Tente de novo.",
  "city.offlineFallback": "Sem conexão com o servidor: usando o modo offline.",
  "city.palette": "Construir",
  "city.hint.build": "Toque no chão para construir: {name}",
  "city.hint.move": "Toque no novo lugar para mover",
  "city.hint.pan":
    "Arraste para mover o mapa e use a pinça ou a roda do mouse para dar zoom.",
  "city.cancel": "Cancelar",
  "city.error.overlap": "Esse espaço já está ocupado.",
  "city.error.out_of_bounds": "Fora do mapa.",
  "city.error.not_found": "Construção não encontrada.",
  "city.selected.level": "Nível {level} de {max}",
  "city.selected.value": "Valor simulado: {value}",
  "city.selected.change": "{change} no último pregão",
  "city.selected.testMode":
    "Modo teste: na Fase 3 o nível virá dos seus investimentos reais.",
  "city.selected.levelUp": "Subir nível",
  "city.selected.levelDown": "Baixar nível",
  "city.selected.move": "Mover",
  "city.selected.remove": "Remover",
  "city.selected.confirmRemove": "Confirmar remoção",
  "city.selected.close": "Fechar",

  "career.bonus": "Bônus de diversificação",
  "building.plaza": "Praça",
  "building.park": "Parque",
  "building.statue": "Estátua da Cora",

  "progress.title": "Meu progresso",
  "progress.badge.short": "Nível",
  "progress.badge.label": "Nível {level} da cidade: ver meu progresso",
  "progress.level": "Cidade nível {level}",
  "progress.toNext": "Faltam {points} pontos para o nível {level}.",
  "progress.explain":
    "O nível da cidade vem dos seus HÁBITOS: aportar com constância, diversificar, ter reserva de emergência e ter paciência. Nenhum ponto vem do valor em reais, então quem investe R$ 100 por mês sobe tão rápido quanto quem investe R$ 10 mil.",
  "progress.xp.title": "De onde veio o seu XP ({xp} no total)",
  "progress.xp.contributionMonth": "Constância",
  "progress.xp.contributionMonth.rule":
    "+100 por mês diferente em que você registrou um aporte, de qualquer valor.",
  "progress.xp.streak": "Sequência de meses",
  "progress.xp.streak.rule":
    "+50 por mês a mais na sua maior sequência de meses seguidos aportando.",
  "progress.xp.sector": "Diversificação",
  "progress.xp.sector.rule":
    "+150 por setor diferente na cidade (agro, imóveis, reserva, varejo...). Espalhar o risco protege o patrimônio.",
  "progress.xp.reserve": "Reserva de emergência",
  "progress.xp.reserve.rule":
    "+200 por ter um Cofre (renda fixa). A reserva evita vender investimentos às pressas num imprevisto.",
  "progress.xp.holding": "Paciência",
  "progress.xp.holding.rule":
    "+10 por mês completo segurando cada investimento (até 24 meses por investimento).",
  "progress.xp.harvest": "Colheitas",
  "progress.xp.harvest.rule":
    "+30 por mês em que você registrou proventos (dividendos, JCP, rendimentos).",
  "progress.xp.lesson": "Lições",
  "progress.xp.lesson.rule":
    "+80 por lição da Cora concluída (acertando pelo menos 2 de 3 no quiz).",
  "progress.tenure": "Tempo de casa: {months} meses",
  "progress.tenure.rule":
    "+{points} pontos de nível por mês de cidade, até {cap} meses.",
  "progress.xp.fair":
    "Os pontos são recalculados a partir do que você registrou. Se corrigir um aporte, o XP se corrige junto.",
  "progress.achievements": "Conquistas ({count} de {total})",
  "progress.unlockedOn": "Conquistada em {date}",
  "progress.sectors": "Setores da cidade: {count}",
  "progress.sectors.none":
    "Nenhum setor ainda. Registre um investimento na Carteira para a cidade começar a crescer.",
  "progress.bonus.got": "Na sua cidade!",
  "progress.bonus.need": "{sectors} setores",
  "progress.bonus.next": "Falta {missing} setor(es) para ganhar: {name}.",
  "progress.bonus.all": "Você ganhou todos os bônus de diversificação!",
  "progress.diversification.explain":
    "Diversificar é não colocar todos os ovos na mesma cesta: quando um setor vai mal, outros podem ir bem. Os bônus são só enfeites na cidade, nunca dinheiro, e o jogo não indica em que investir.",
  "progress.careers.title": "Carreiras secundárias",
  "progress.careers.explain":
    "Abra outras carreiras para liberar mais construções na paleta. Novas vagas abrem nos níveis {levels} da cidade.",
  "progress.careers.choose": "Você tem {count} vaga(s). Escolha uma carreira:",
  "progress.careers.close": "Fechar carreira",
  "progress.careers.nextSlot": "A próxima vaga abre no nível {level}.",
  "progress.careers.allSlots": "Todas as vagas de carreira estão abertas.",
  "progress.toast.one": "Nova conquista!",
  "progress.toast.many": "{count} novas conquistas!",
  "progress.toast.see": "Ver",

  "journal.explain": "Por que, Cora?",
  "journal.achievement": "🏆 Conquista desbloqueada: {name}!",
  "achievement.first_contribution": "Primeiro aporte",
  "achievement.first_contribution.how":
    "Registre um investimento ou um aporte na Carteira.",
  "achievement.emergency_reserve": "Reserva de emergência",
  "achievement.emergency_reserve.how":
    "Registre uma renda fixa (ex.: Tesouro Selic, CDB de liquidez diária): ela vira o seu Cofre.",
  "achievement.first_harvest": "Primeira colheita",
  "achievement.first_harvest.how":
    "Registre um provento recebido (dividendo, JCP ou rendimento).",
  "achievement.diversified": "Cidade diversificada",
  "achievement.diversified.how": "Tenha construções em 3 setores diferentes.",
  "achievement.streak_6": "6 meses seguidos aportando",
  "achievement.streak_6.how":
    "Registre aportes em 6 meses seguidos, de qualquer valor.",
  "achievement.held_through_drop": "Atravessou uma queda",
  "achievement.held_through_drop.how":
    "Continue com um investimento mesmo depois de ele cair 10% do ponto mais alto. Quedas fazem parte: vender em pânico costuma transformar uma queda temporária em perda real.",
  "achievement.one_year": "Um ano de cidade",
  "achievement.one_year.how": "Complete 12 meses de cidade.",
  "achievement.scholar": "Aluna(o) da Cora",
  "achievement.scholar.how": "Conclua todas as lições da Cora.",

  "friends.open": "Amigos",
  "friends.title": "Amigos",
  "friends.offline":
    "Amigos só funcionam com a cidade salva na nuvem. Agora você está no modo offline.",
  "friends.myCode": "Seu código de amigo",
  "friends.copyLink": "Copiar link de convite",
  "friends.copied": "Link copiado!",
  "friends.codeHint":
    "Quem usar o seu código vira seu amigo: vocês podem visitar a cidade um do outro. Mande só para quem você conhece.",
  "friends.likes": "Sua cidade recebeu {total} curtida(s), {today} hoje.",
  "friends.add": "Adicionar amigo",
  "friends.codeLabel": "Código do amigo",
  "friends.addButton": "Adicionar",
  "friends.added": "Pronto! Agora vocês são amigos.",
  "friends.error.invalid_code":
    "Não achamos ninguém com esse código. Confira e tente de novo.",
  "friends.error.own_code": "Esse é o seu próprio código.",
  "friends.error.too_many_friends": "Você chegou ao limite de 100 amigos.",
  "friends.error.unknown": "Algo deu errado. Tente de novo.",
  "friends.list": "Seus amigos ({count})",
  "friends.empty":
    "Você ainda não tem amigos no jogo. Mande o seu link de convite para alguém!",
  "friends.summary": "Nível {level} · {career} · {sectors} setor(es)",
  "friends.visit": "Visitar",
  "friends.remove": "Desfazer amizade",
  "friends.confirmRemove": "Confirmar",
  "friends.waiting":
    "{count} amigo(s) ainda não abriram a cidade depois de vocês virarem amigos. A cidade aparece aqui quando abrirem.",
  "friends.privacy":
    "Privacidade: seus amigos veem seu nome, avatar, nível, setores, conquistas e a cidade. Nunca veem valores em reais, quantidade de cotas nem quais ativos você tem. O tamanho dos prédios na visita vem do percentual da carteira.",
  "visit.pageTitle": "Visitar cidade",
  "visit.back": "Voltar para os amigos",
  "visit.title": "Cidade de {name}",
  "visit.achievements": "Conquistas",
  "visit.like": "💚 Curtir esta cidade",
  "visit.liked": "💚 Você curtiu hoje!",
  "visit.notFound":
    "Não dá para ver esta cidade: vocês não são amigos ou ela ainda não foi aberta depois da amizade.",
  "visit.privacy": "Você está só visitando. Valores em R$ nunca aparecem aqui.",

  "hood.open": "Vizinhança",
  "hood.title": "Vizinhança",
  "hood.intro":
    "Uma vizinhança é um grupo de até 30 pessoas que se ajudam a manter a constância: um desafio coletivo por mês, uma praça comum que ganha monumentos, rankings justos (sem reais) e um chat. Você participa de uma vizinhança por vez.",
  "hood.join": "Entrar numa vizinhança",
  "hood.codeLabel": "Código da vizinhança",
  "hood.joinButton": "Entrar",
  "hood.create": "Criar uma vizinhança",
  "hood.nameLabel": "Nome (ex.: Rua das Flores)",
  "hood.createButton": "Criar",
  "hood.members": "{count} de 30 vizinhos",
  "hood.copyLink": "Copiar convite",
  "hood.leave": "Sair da vizinhança",
  "hood.confirmLeave": "Confirmar saída",
  "hood.challenge": "Desafio de {month}: juntos, {goal} aportes",
  "hood.challenge.progress":
    "{count} de {goal} aportes até agora. Qualquer valor conta: o que importa é a constância.",
  "hood.challenge.done":
    "🎉 Desafio cumprido! Um novo monumento apareceu na praça.",
  "hood.square":
    "Praça da vizinhança: {count} monumento(s) de desafios cumpridos.",
  "hood.rankings": "Rankings da temporada",
  "hood.board.streak": "Constância",
  "hood.board.diversification": "Diversificação",
  "hood.board.season": "Evolução do mês",
  "hood.score.streak": "{score} mês(es) seguidos",
  "hood.score.diversification": "{score} setor(es)",
  "hood.score.season": "+{score} XP",
  "hood.board.knowledge": "Conhecimento",
  "hood.score.knowledge": "{score} lição(ões)",
  "hood.scope.hood": "Vizinhança",
  "hood.scope.friends": "Amigos",
  "hood.rankings.empty": "Ninguém por aqui ainda.",
  "hood.rankings.fair":
    "Os rankings medem hábitos (meses seguidos aportando, setores, XP do mês, lições da Cora), nunca quanto dinheiro cada um tem nem quanto rendeu. Assim, quem investe pouco compete de igual para igual. Atualizados todo dia.",
  "hood.chat": "Conversa da vizinhança",
  "hood.chat.rules":
    'Regras: respeito sempre. É proibido mandar comprar ou vender ativos específicos (ex.: "compre XXXX3"): isso não é dica de investimento. Use "Denunciar" se alguém passar dos limites. Com 3 denúncias, a mensagem some.',
  "hood.chat.empty": "Nenhuma mensagem ainda. Diga oi!",
  "hood.chat.me": "Você",
  "hood.chat.former": "Ex-vizinho",
  "hood.chat.hidden": "Escondida por denúncias (só você vê).",
  "hood.chat.report": "Denunciar",
  "hood.chat.reported": "Denunciada por você",
  "hood.chat.placeholder": "Escreva uma mensagem…",
  "hood.chat.send": "Enviar",
  "hood.report.promotion": "Promove ativo",
  "hood.report.offensive": "Ofensiva",
  "hood.report.spam": "Spam",
  "hood.report.other": "Outro",
  "hood.error.already_member":
    "Você já participa de uma vizinhança. Saia dela antes.",
  "hood.error.invalid_code": "Não achamos nenhuma vizinhança com esse código.",
  "hood.error.neighborhood_full": "Essa vizinhança já tem 30 pessoas.",
  "hood.error.invalid_name":
    "Escolha outro nome (de 3 a 40 letras, sem ofensas).",
  "hood.error.message_empty": "Escreva alguma coisa.",
  "hood.error.message_too_long":
    "Mensagem longa demais (máximo de 300 letras).",
  "hood.error.message_offensive": "Essa mensagem tem palavras ofensivas.",
  "hood.error.message_promotion":
    "No chat não vale mandar comprar ou vender ativos específicos: isso seria dica de investimento.",
  "hood.error.message_rate_limit":
    "Calma! Espere alguns segundos para mandar outra.",
  "hood.error.unknown": "Algo deu errado. Tente de novo.",

  "wealth.label": "Patrimônio",
  "wealth.simulated": "simulação",
  "wealth.lastTick": "{change} no último pregão",
  "wealth.info.button": "O que é este valor?",
  "wealth.info.body":
    "Simulação com valores fictícios, para mostrar como a cidade vai reagir ao mercado. Cada 5 segundos equivalem a um pregão. Cadastre seus investimentos na Carteira para ver o valor real, com cotações da B3.",
  "home.hero.title": "Seus investimentos de verdade viram uma cidade",
  "home.hero.sub":
    "Você conta o que já tem na sua corretora e cada investimento vira uma construção, que cresce, sente as quedas do mercado e dá colheitas. É um jeito de aprender como o dinheiro funciona sem ninguém tentando te vender nada.",
  "home.cta.demo": "Ver a cidade de exemplo",
  "home.cta.demoHint": "Sem cadastro. Leva 1 minuto e usa dados fictícios.",
  "home.cta.start": "Criar minha cidade",
  "home.steps.title": "Como funciona",
  "home.step1.title": "Você conta o que já investe",
  "home.step1.body":
    "Digite seus investimentos ou importe a planilha de posição da B3. O jogo não pede senha de banco nem de corretora e nunca movimenta dinheiro.",
  "home.step2.title": "Cada investimento vira uma construção",
  "home.step2.body":
    "O tamanho vem do valor investido. Quando o mercado sobe ou cai, a cidade mostra. Rendimentos viram colheita, e cada mês com aporte planta uma muda.",
  "home.step3.title": "Você aprende no caminho",
  "home.step3.body":
    "A Cora, mentora com IA, explica o que aconteceu na sua cidade, e as lições curtas valem XP. Ela nunca diz o que comprar ou vender.",
  "home.map.title": "O que vira o quê",
  "home.map.vault": "Renda fixa e reserva de emergência",
  "home.map.house": "Fundos imobiliários",
  "home.map.garden": "Agronegócio (fundos e ações do setor)",
  "home.map.grove": "ETFs (fundos de índice)",
  "home.map.stall": "Ações de consumo e varejo",
  "home.map.office": "Outras ações, BDRs e infraestrutura",
  "home.rules.title": "O que o jogo nunca faz",
  "home.rules.1": "Recomendar ativos ou dizer quando comprar e vender.",
  "home.rules.2": "Movimentar dinheiro ou pedir acesso à sua corretora.",
  "home.rules.3":
    "Mostrar seus valores em R$ para outras pessoas: amigos veem só a cidade.",
  "home.shot.city": "A cidade da Ana depois de dois anos de aportes",
  "home.shot.diversify": "Investir em vários setores dá bônus na cidade",
  "home.shot.storm": "Uma queda do mercado vira tempo fechado na cidade",
  "home.shot.mentor": "A Cora explica cada momento da história",
  "home.final.title": "Quer ver como fica a sua?",

  "demo.page.title": "Cidade de exemplo",
  "demo.persona": "Ana, 29 anos",
  "demo.fictional": "personagem fictícia",
  "demo.monthly": "Investe {amount} por mês",
  "demo.month": "Mês {month} de {total}",
  "demo.play": "Reproduzir",
  "demo.pause": "Pausar",
  "demo.restart": "Ver de novo",
  "demo.prev": "Mês anterior",
  "demo.next": "Próximo mês",
  "demo.slider": "Linha do tempo da história",
  "demo.hud.change": "{change} no mês",
  "demo.hud.info":
    "Valores fictícios da história da Ana. Na sua cidade, este contador mostra o valor dos seus investimentos, com cotações reais da B3.",
  "demo.stats.invested": "Aportado: {amount}",
  "demo.stats.level": "Cidade nível {level}",
  "demo.weather.storm": "Tempo fechado: o mercado caiu",
  "demo.cta.start": "Criar minha cidade",
  "demo.cta.home": "Início",
  "demo.legend.open": "O que é cada construção?",
  "demo.legend.close": "Fechar legenda",
  "demo.asset.reserve": "Reserva de emergência (renda fixa)",
  "demo.asset.fii": "Fundo imobiliário (exemplo)",
  "demo.asset.etf": "Fundo de índice (exemplo)",
  "demo.asset.retail": "Ação de varejo (exemplo)",
  "demo.asset.agro": "Fundo do agronegócio (exemplo)",
  "demo.asset.energy": "Ação de energia (exemplo)",
  "demo.beat.1.title": "Tudo começa pela reserva",
  "demo.beat.1.body":
    "Antes de pensar em bolsa, a Ana guardou dinheiro numa aplicação de renda fixa que dá para resgatar rápido. Na cidade, isso vira o Cofre. É a reserva de emergência: dinheiro para imprevistos.",
  "demo.beat.3.title": "Cada mês planta uma muda",
  "demo.beat.3.body":
    "Repare na borda do mapa: cada mês em que a Ana investiu plantou uma muda, não importa o valor. O jogo premia a constância, não o tamanho do aporte.",
  "demo.beat.6.title": "Reserva montada",
  "demo.beat.6.body":
    "Com alguns meses de gastos guardados, a Ana se sentiu segura para começar a investir também em renda variável. O Cofre continua lá, crescendo devagar e sempre disponível.",
  "demo.beat.7.title": "A primeira casa",
  "demo.beat.7.body":
    "Fundos imobiliários viram Casas. A construção cresce conforme o valor investido, não pela quantidade de cotas, para que ninguém seja premiado só por comprar cotas baratas.",
  "demo.beat.9.title": "A primeira colheita",
  "demo.beat.9.body":
    "Fundos imobiliários costumam distribuir rendimentos. Quando a Ana registra um rendimento, ele sobe da construção como uma colheita. Rendimento passado não garante rendimento futuro.",
  "demo.beat.10.title": "Um bosque inteiro",
  "demo.beat.10.body":
    "Um ETF segue um índice com várias empresas de uma vez e vira um Bosque. É uma forma de diversificar mesmo com pouco dinheiro.",
  "demo.beat.13.title": "Diversificar dá praça",
  "demo.beat.13.body":
    "Com investimentos em vários setores, a cidade ganha bônus de diversificação, como a praça. Colocar tudo num lugar só deixa a cidade mais exposta a um único problema.",
  "demo.beat.15.title": "Tempo fechado",
  "demo.beat.15.body":
    "O mercado caiu forte e as construções de renda variável perderam valor. Quedas fazem parte da renda variável. Como a reserva estava separada, a Ana não precisou vender nada na baixa para cobrir um imprevisto.",
  "demo.beat.17.title": "O sol voltou",
  "demo.beat.17.body":
    "Nesta história, os preços se recuperaram nos meses seguintes. Na vida real não existe garantia de recuperação nem de prazo: por isso o jogo mostra a queda sem drama e sem promessa.",
  "demo.beat.19.title": "Mais setores na cidade",
  "demo.beat.19.body":
    "A Ana passou a dividir os aportes entre mais setores: um fundo do agronegócio virou Fazenda e uma ação de energia virou Prédio comercial.",
  "demo.beat.24.title": "Dois anos depois",
  "demo.beat.24.body":
    "A Ana aportou {invested} e a cidade dela vale {total}. Mais importante: ela entende o que cada construção representa e por que a cidade mudou. A história é fictícia e serve só para mostrar como o jogo funciona.",
} as const;

export type MessageKey = keyof typeof ptBR;
export type Messages = Record<MessageKey, string>;
