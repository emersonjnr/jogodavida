// Todo texto que o usuário vê fica aqui (nunca escrito direto nos componentes).
// Para um novo idioma no futuro, crie por exemplo `en.ts` com as mesmas chaves.
// Use {nome} para valores que mudam (ex.: "{count} construções").
export const ptBR = {
  "disclaimer.text":
    "Este jogo é educativo e não constitui recomendação de investimento. Rentabilidade passada não garante rentabilidade futura. Investimentos envolvem risco de perda.",
  "home.tagline":
    "Sua cidade cresce junto com os investimentos que você faz de verdade, na sua própria corretora.",
  "home.comingSoon": "Em construção: fase 1 (cidade offline).",
  "home.openCity": "Abrir minha cidade",

  "building.vault": "Cofre",
  "building.garden": "Fazenda",
  "building.house": "Casa",
  "building.stall": "Comércio",
  "building.tree": "Árvore",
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

  "wealth.label": "Patrimônio",
  "wealth.simulated": "simulação",
  "wealth.lastTick": "{change} no último pregão",
  "wealth.info.button": "O que é este valor?",
  "wealth.info.body":
    "Simulação com valores fictícios, para mostrar como a cidade vai reagir ao mercado. Cada 5 segundos equivalem a um pregão. Na Fase 3, este contador mostrará o valor dos SEUS investimentos, com cotações reais da B3 atualizadas todo dia.",
} as const;

export type MessageKey = keyof typeof ptBR;
export type Messages = Record<MessageKey, string>;
