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
  "building.garden": "Horta",
  "building.house": "Casa",
  "building.stall": "Barraca",
  "building.unknown": "Construção",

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
  "city.selected.testMode":
    "Modo teste: na Fase 3 o nível virá dos seus investimentos reais.",
  "city.selected.levelUp": "Subir nível",
  "city.selected.levelDown": "Baixar nível",
  "city.selected.move": "Mover",
  "city.selected.remove": "Remover",
  "city.selected.confirmRemove": "Confirmar remoção",
  "city.selected.close": "Fechar",
} as const;

export type MessageKey = keyof typeof ptBR;
export type Messages = Record<MessageKey, string>;
