# Prompt para Claude Code — Jogo city-builder multiplayer ligado a investimentos reais

> Cole este arquivo na raiz do projeto (ex.: `docs/PROMPT.md`) e peça ao Claude Code:
> "Leia docs/PROMPT.md e siga as instruções, começando pela Fase 0."

---

## 1. Papel e forma de trabalho

Você é um engenheiro de software sênior full-stack com experiência em jogos web 2D, fintech e produtos regulados. Vai construir comigo, **de forma incremental**, um jogo web chamado provisoriamente **"Patrimônio City"** (nome placeholder, mantenha em uma constante para trocar depois).

Regras de trabalho:

1. **Antes de escrever código, apresente um plano** da fase atual (arquivos, dependências, decisões) e espere meu OK.
2. Trabalhe **uma fase por vez** (seção 12). Ao final de cada fase: rode lint, testes e o projeto; me diga o que foi feito, como testar e o que vem a seguir.
3. Eu sou iniciante em IA e jogos: **explique decisões técnicas em português, de forma didática**, em comentários curtos e no resumo de cada fase.
4. Código, nomes de variáveis e commits em inglês; textos da interface em **português do Brasil** (com estrutura de i18n preparada).
5. Se algo for ambíguo, pergunte em vez de supor. Se uma decisão tiver impacto legal/regulatório, sinalize.
6. Nunca coloque chaves de API no código — use `.env` e um `.env.example` documentado.

---

## 2. Visão do produto

Um **city-builder 2D isométrico** (inspiração de mecânica: jogos tipo "Simpsons: Springfield", SimCity, FarmVille) em que **a cidade do jogador cresce de acordo com os investimentos reais que ele faz por conta própria** na corretora dele.

- O jogador escolhe uma **carreira** (fazendeiro, construtor, comerciante etc.).
- Cada carreira desbloqueia **construções** ligadas a **categorias de investimento** (ex.: plantação de milho ↔ fundos do agronegócio/Fiagro).
- Quando ele declara que investiu (ou importa o extrato), a construção aparece/evolui. A partir daí, **a construção cresce ou encolhe conforme a cotação real do ativo**.
- Dividendos/rendimentos viram **"colheitas" / "aluguéis" / "lucros"** visíveis na cidade.
- usaremos open finance para pegar os valores reais de cada usuario/jogador
- **Multiplayer**: amigos, vizinhanças (ligas), rankings e desafios coletivos para motivar a constância nos investimentos.

Objetivo do jogador: **construir patrimônio real** de forma consistente e educativa — não "ficar rico rápido".

---

## 3. Restrições inegociáveis (legais e éticas)

Implemente isso como requisitos, não como sugestões:

1. **O app nunca recebe, guarda ou movimenta dinheiro do usuário.** Não há depósito, carteira interna em reais nem integração de pagamento para investir. O usuário investe na própria corretora/banco.
2. **Não recomendar ativos específicos.** O jogo mostra **categorias** (ex.: "Fiagros", "FIIs de logística", "ações do setor elétrico"). Quando listar ativos, deve ser uma **lista neutra e completa** da categoria, ordenada por critério objetivo e escolhível pelo usuário (ticker A-Z, liquidez, valor de mercado), **sem selos de "melhor", "recomendado" ou "compre"**.
3. **Disclaimer fixo** (rodapé + onboarding + tela de ativos): "Este jogo é educativo e não constitui recomendação de investimento. Rentabilidade passada não garante rentabilidade futura. Investimentos envolvem risco de perda."
4. **Nenhuma mecânica de cassino**: sem loot boxes, sem recompensas aleatórias pagas, sem contagem regressiva do tipo "invista agora ou perca", sem pressão por aporte, sem notificação insistente para investir.
5. **Nada pago acelera o crescimento.** Monetização futura só cosmética (skins, decorações) ou afiliação a corretoras **explicitamente sinalizada**.
6. **Perdas são mostradas com honestidade**: se o ativo cai, a construção mostra isso (seca, prédio com tapume, loja com menos clientes). Nunca esconder prejuízo.
7. **Privacidade**: por padrão, outros jogadores **nunca veem valores em reais** — só percentuais, nível da cidade e conquistas. Mostrar valores absolutos é opt-in explícito.
8. **LGPD**: termo de consentimento, exportação e exclusão de dados da conta, coleta mínima. Não pedir CPF no MVP.
9. **Sem propriedade intelectual de terceiros**: nenhum personagem, nome, arte ou som de Simpsons ou outro jogo. Use arte própria/placeholder geométrico ou assets com licença livre (ex.: Kenney.nl, CC0) e registre a licença em `ASSETS_LICENSES.md`.
10. **Reserva de emergência primeiro** (mecânica educativa): a "Prefeitura" da cidade só libera construções de maior risco depois que o jogador declarar uma reserva em renda fixa de liquidez diária (Tesouro Selic / CDB liquidez diária) — com opção de pular, acompanhada de um aviso educativo.

---

## 4. Stack sugerida (pode propor alternativas justificadas)

- **Frontend**: Next.js (App Router) + TypeScript + Tailwind CSS.
- **Motor do jogo**: Phaser 3 (ou PixiJS) renderizando um mapa **isométrico em grid** dentro de um componente React.
- **Backend / BaaS**: Supabase (Postgres, Auth, Realtime, Row Level Security, Edge Functions, Storage).
- **Jobs agendados**: Supabase cron / Edge Functions (atualização diária de cotações e proventos).
- **Dados de mercado (B3)**: brapi.dev (cotações, dividendos, lista de ativos) com camada de abstração `MarketDataProvider` para trocar de fonte depois. Fallbacks: dados abertos da CVM (fundos) e Tesouro Transparente (títulos públicos).
- **IA (mentor NPC e leitura de extrato)**: Claude API via backend, com chave apenas no servidor.
- **Testes**: Vitest (unitários), Playwright (e2e).
- **Qualidade**: ESLint, Prettier, TypeScript estrito, Husky + lint-staged.
- **Deploy**: Vercel (frontend) + Supabase.

Valide se as APIs citadas ainda existem e quais limites gratuitos têm; se algo mudou, me avise e proponha alternativa.

---

## 5. Carreiras, setores e construções

Cada carreira tem: **nome, descrição, construção-mãe, construções desbloqueáveis, categorias de investimento ligadas, "risco" exibido (baixo/médio/alto) e metáfora de rendimento**. O jogador começa com 1 carreira e pode **abrir carreiras secundárias** conforme sobe de nível (diversificação = mecânica central).

| Carreira                                         | Construções (níveis 1→5)                                 | Categorias de investimento ligadas                            | Rendimento vira...                    | Queda vira...                  |
| ------------------------------------------------ | -------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------- | ------------------------------ |
| **Guardião / Poupador** (obrigatória no início)  | Cofre → Prefeitura → Banco Municipal                     | Tesouro Selic, CDB liquidez diária, fundos DI                 | Moedas guardadas no cofre             | (praticamente não cai)         |
| **Fazendeiro**                                   | Horta → Milharal → Celeiro → Silo → Agroindústria        | Fiagros, ações do agronegócio, ETFs de agro                   | Colheita                              | Seca / praga                   |
| **Construtor / Corretor de imóveis**             | Terreno → Casa → Prédio → Galpão logístico → Shopping    | FIIs (tijolo, papel, logística, shoppings, lajes)             | Aluguéis recebidos                    | Prédio com tapume / vacância   |
| **Comerciante**                                  | Barraca → Mercadinho → Loja → Rede de lojas              | Ações de varejo e consumo                                     | Clientes e caixa cheio                | Loja vazia                     |
| **Industrial**                                   | Oficina → Fábrica → Polo industrial                      | Ações de indústria, siderurgia, papel e celulose, commodities | Produção saindo em caminhões          | Chaminé apagada                |
| **Energia**                                      | Poste → Usina solar → Hidrelétrica → Rede de transmissão | Ações do setor elétrico e saneamento                          | Energia acendendo a cidade            | Apagão parcial                 |
| **Banqueiro**                                    | Caixa eletrônico → Agência → Sede financeira             | Ações de bancos/seguradoras, CDBs, LCIs/LCAs                  | Juros recebidos                       | Fila vazia / agência fechada   |
| **Empreendedor Tech**                            | Garagem → Startup → Campus tech                          | ETFs internacionais, BDRs, ações de tecnologia                | Servidores brilhando                  | Tela azul / servidor desligado |
| **Logística**                                    | Garagem de caminhões → Centro de distribuição → Porto    | Ações de logística, rodovias, portos                          | Caminhões e navios circulando         | Pátio parado                   |
| **Saúde**                                        | Farmácia → Clínica → Hospital                            | Ações do setor de saúde                                       | Pacientes atendidos                   | Leitos vazios                  |
| **Aposentado previdente** (desbloqueio avançado) | Casa de praia → Vila                                     | Tesouro IPCA+, previdência                                    | Pôr do sol na varanda (tranquilidade) | —                              |

Regras:

- As carreiras e construções devem ficar em **arquivos de configuração** (`/config/careers.ts` ou JSON/tabela no banco), não hardcoded nas telas, para eu poder adicionar outras.
- A relação construção ↔ categoria é feita por **tags de categoria** (`agro`, `fii_logistica`, `utilities` etc.). Cada ativo da B3 recebe tags por meio de uma tabela de classificação mantida manualmente/semiautomaticamente.
- **Bônus de diversificação**: ter construções em 3+ setores dá um bônus visual na cidade (praça, parque, estátua), nunca dinheiro.

---

## 6. Mecânicas do jogo

### 6.1 Ciclo principal

1. O jogador escolhe uma construção → vê as **categorias** de investimento ligadas e uma explicação simples (o que é, risco, liquidez).
2. Ele investe **fora do app**, na corretora dele.
3. Volta e **registra a posição** (ver 6.2).
4. A construção aparece no nível proporcional ao **valor investido** (faixas configuráveis).
5. Todo dia, um job atualiza as cotações → a construção **evolui ou regride** conforme a variação real da posição.
6. Proventos (dividendos, JCP, rendimentos de FII) geram uma **animação de colheita** e um registro no "diário da cidade".

### 6.2 Como o jogo sabe o que o jogador tem (por fase)

- **MVP — Autodeclaração**: formulário "Adicionar posição" (ticker, quantidade, preço médio, data). Validação do ticker na lista de ativos. Marcar como "não verificado".
- **V2 — Importação de extrato/nota de corretagem (PDF/CSV)**: upload → backend extrai com IA (Claude) → **tela de revisão obrigatória** antes de salvar → selo "verificado por extrato". Os arquivos são apagados após o processamento.
- **V3 — Open Finance** via agregador (Pluggy/Belvo): leitura automática → selo "verificado". Deixe a interface `PortfolioSource` pronta desde o MVP para plugar isso.

### 6.3 Progressão

- **XP vem de comportamento saudável, não de valor absoluto**: aportar todo mês (constância), diversificar, manter a reserva de emergência, completar lições do mentor, segurar posições no longo prazo.
- **Nível da cidade** = combinação de XP + número de setores + tempo de casa.
- **Conquistas**: "Primeiro aporte", "6 meses seguidos aportando", "Primeira colheita", "Cidade diversificada", "Atravessou uma queda sem vender em pânico".

### 6.4 Eventos

- Eventos visuais ligados a dados reais: "Semana de dividendos", "Mercado em queda — sua cidade enfrenta uma tempestade" (com texto educativo sobre volatilidade).
- **Nada de evento que incentive compra/venda** de ativo específico.

---

## 7. Multiplayer

Objetivo: **motivar a constância e a disciplina**, não a competição por quem tem mais dinheiro (isso excluiria quem ganha menos e poderia incentivar endividamento).

### 7.1 Social

- Perfil público com: avatar, carreira, nível, cidade (visualização), conquistas, **percentuais** (nunca R$ por padrão).
- Amigos (convite por link/código), **visitar a cidade do amigo** (somente leitura), reagir/curtir, deixar "presentes cosméticos".
- **Vizinhanças / ligas**: grupos de até 30 pessoas, com chat moderado (filtro de palavras + denúncia). Proibir no chat a promoção de ativos específicos ("compre X"): mostre um aviso e permita denúncia.

### 7.2 Rankings (temporadas mensais)

Rankings possíveis, **todos normalizados** (justos para quem tem pouco):

- **Constância**: sequência de meses com aporte (qualquer valor).
- **Meta pessoal**: % da meta mensal que o próprio jogador definiu.
- **Diversificação**: número de setores e equilíbrio da carteira.
- **Conhecimento**: lições e quizzes do mentor concluídos.
- **Evolução da cidade**: XP da temporada.

**Não** criar ranking por patrimônio em R$ nem por rentabilidade de curto prazo (estimula risco excessivo). Se um dia houver ranking por rentabilidade, que seja de longo prazo (12 meses+), opt-in e com aviso.

### 7.3 Cooperação

- **Desafios coletivos da vizinhança**: "Juntos, 20 aportes este mês" → todos ganham um monumento na praça comum.
- **Praça da vizinhança**: um mapa compartilhado que evolui com os desafios cumpridos.

### 7.4 Técnico

- Supabase Realtime para presença, reações e atualização dos rankings.
- Rankings calculados por job (snapshot diário), não em tempo real por query pesada.
- **RLS** garantindo que valores em R$ de um usuário nunca saiam do banco para outro usuário (testar isso explicitamente).

---

## 8. Mentor com IA (NPC)

- Um personagem original (ex.: "Seu Juca, o velho prefeito"), com voz amigável.
- Funções:
  - Explicar **o que aconteceu** com a cidade: "Seu milharal cresceu 2% esta semana porque as cotas dos seus fundos de agro subiram".
  - Ensinar conceitos (renda fixa x variável, liquidez, diversificação, IR sobre investimentos, come-cotas etc.) em lições curtas + quiz.
  - Responder dúvidas educativas.
- **System prompt do mentor** com regras rígidas: nunca recomendar comprar/vender ativo específico, nunca prometer rentabilidade, sempre incluir o lembrete de risco quando falar de investimento, encaminhar para profissional certificado em dúvidas personalizadas, recusar assuntos fora do tema.
- Contexto do mentor: só dados agregados da carteira do usuário (categorias, % de variação), sem dados pessoais desnecessários.
- Limite de mensagens por dia (controle de custo) e cache de explicações repetidas.
- Logar as respostas (sem dados sensíveis) para auditoria de qualidade.

---

## 9. Modelo de dados (inicial — refine)

- `profiles` (id, username, avatar, main_career_id, level, xp, privacy_show_values bool, created_at)
- `careers` (id, slug, name, description, risk_level, unlock_level)
- `building_types` (id, career_id, slug, name, levels jsonb, category_tags text[])
- `assets` (ticker, name, type [acao, fii, fiagro, etf, bdr, tesouro, cdb], category_tags text[], active)
- `asset_prices` (ticker, date, close) — histórico diário
- `asset_dividends` (ticker, ex_date, pay_date, value_per_share)
- `positions` (id, user_id, ticker, quantity, avg_price, source [manual, statement, open_finance], verified bool, created_at)
- `contributions` (id, user_id, ticker, amount, date) — base para "constância"
- `city_buildings` (id, user_id, building_type_id, grid_x, grid_y, current_level, linked_position_ids uuid[])
- `achievements`, `user_achievements`
- `friendships` (user_a, user_b, status)
- `neighborhoods`, `neighborhood_members`, `neighborhood_challenges`
- `seasons`, `leaderboard_snapshots` (season_id, board_type, user_id, score, rank)
- `city_journal` (user_id, date, event_type, payload jsonb)
- `mentor_messages` (user_id, role, content, created_at)

Todas as tabelas com RLS. Valores monetários em **centavos (integer)** ou `numeric`, nunca float.

---

## 10. Telas

1. **Landing** (explica o conceito + disclaimer).
2. **Cadastro/Login** (e-mail + Google).
3. **Onboarding**: criar avatar → escolher carreira → tutorial com o mentor → montar a reserva de emergência (Cofre).
4. **Cidade** (tela principal): mapa isométrico, HUD com nível/XP, botão "Construir", diário, mentor.
5. **Construir**: catálogo de construções por carreira → detalhes → categorias de investimento → lista neutra de ativos.
6. **Carteira**: posições, variação, proventos, origem do dado (manual/extrato/Open Finance).
7. **Adicionar posição / Importar extrato**.
8. **Social**: amigos, visitar cidade, vizinhança, chat.
9. **Rankings / Temporada / Desafios**.
10. **Mentor**: chat + trilha de lições.
11. **Configurações**: privacidade, notificações (todas opt-in), exportar/excluir dados, termos.

Design: estilo cartoon, colorido, amigável, responsivo (**mobile-first**, pensando em virar PWA).

---

## 11. Estrutura de pastas sugerida

```
/app                 # rotas Next.js
/components          # UI React
/game                # Phaser: cenas, sprites, grid isométrico, animações
  /scenes
  /systems           # crescimento, eventos, colheita
/config              # careers.ts, buildings.ts, levels.ts, constants.ts
/lib
  /market-data       # MarketDataProvider + brapi adapter
  /portfolio         # PortfolioSource (manual, statement, openfinance)
  /mentor            # chamada à API de IA + system prompt
  /scoring           # XP, rankings, conquistas (funções puras + testes)
/supabase
  /migrations
  /functions         # edge functions: update-prices, update-dividends, leaderboards, parse-statement
/tests
docs/                # PROMPT.md, ARCHITECTURE.md, DECISIONS.md
```

Mantenha um `docs/DECISIONS.md` com cada decisão técnica importante (o quê, por quê, alternativas).

---

## 12. Fases de entrega

**Fase 0 — Fundação**
Setup do repositório, lint/format, TS estrito, Supabase local, `.env.example`, CI simples (lint + testes), README com como rodar.

**Fase 1 — Cidade offline (sem dados reais)**
Grid isométrico, posicionar/mover construções, níveis visuais 1–5, câmera (zoom/arrastar), salvar a cidade no banco. Assets placeholder.

**Fase 2 — Contas + carreiras + onboarding**
Auth, perfil, escolha de carreira, catálogo de construções vindo da config, mentor com falas fixas (sem IA ainda).

**Fase 3 — Dados de mercado + carteira manual**
`MarketDataProvider` (brapi), job diário de cotações e proventos, cadastro de ativos com tags, adicionar posição manual, ligar posição ↔ construção, crescimento/regressão pela variação real, colheitas e diário.

**Fase 4 — Progressão**
XP, níveis, conquistas, reserva de emergência, bônus de diversificação, carreiras secundárias.

**Fase 5 — Multiplayer**
Amigos, visitar cidade, vizinhanças, chat moderado, rankings normalizados por temporada, desafios coletivos, testes de RLS/privacidade.

**Fase 6 — Mentor com IA**
Chat do mentor com guardrails, lições + quiz, explicação automática dos eventos da cidade, limites de uso.

**Fase 7 — Importação de extrato com IA**
Upload de PDF/CSV, extração, tela de revisão, selo "verificado".

**Fase 8 — Polimento**
PWA, notificações opt-in (somente lembrete gentil do aporte mensal, configurável), acessibilidade, performance, páginas legais (termos, privacidade).

**Futuro (não implementar agora, só deixar interfaces prontas)**: Open Finance, afiliação com corretoras, itens cosméticos pagos.

---

## 13. Qualidade e testes

- Funções de pontuação, crescimento e rankings são **puras** e com **testes unitários** (incluindo cenários de queda, posição zerada, desdobramento de ações).
- Teste e2e do fluxo: cadastro → carreira → adicionar posição → construção aparece → job de preço roda → construção muda.
- Teste explícito: **usuário B não consegue ler valores em R$ do usuário A**.
- Tratar falhas da API de mercado (cache do último preço, aviso "dados de ontem").
- Logs estruturados nas edge functions.

---

## 14. Definição de pronto (para cada fase)

- [ ] Funciona localmente com as instruções do README
- [ ] Lint e testes passando
- [ ] Restrições da seção 3 respeitadas
- [ ] `docs/DECISIONS.md` atualizado
- [ ] Resumo didático em português do que foi feito e de como testar

**Comece pela Fase 0: me apresente o plano e aguarde minha aprovação.**
