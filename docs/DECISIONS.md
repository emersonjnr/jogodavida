# Registro de decisões

Cada decisão técnica importante: o quê, por quê e quais alternativas foram consideradas.

---

## 001: Open Finance fica para o futuro (2026-11-15)

- **Decisão:** no MVP, a carteira é **autodeclarada** (manual), depois vem a importação de extrato. O Open Finance continua como etapa futura. A interface `PortfolioSource` é desenhada desde o início para receber o Open Finance sem retrabalho.
- **Por quê:** o Open Finance exige um agregador (Pluggy, Belvo…), que normalmente cobra em produção e pede CNPJ e contrato. Ele também traz dados financeiros e o CPF do usuário, o que aumenta as exigências da LGPD e conflita com "não pedir CPF no MVP". Começar pelo manual permite testar o jogo inteiro sem essas dependências.
- **Alternativa:** Open Finance desde o início. Foi descartada por custo, burocracia e risco regulatório nesta etapa.
- **Observação:** a linha 31 de `docs/PROMPT.md` cita o Open Finance como a forma de obter os valores reais. Essa continua sendo a meta de longo prazo.

## 002: Stack base (2026-11-15)

- **Decisão:** Next.js 16 (App Router) + TypeScript + Tailwind CSS 4, com npm.
- **Por quê:** é a stack sugerida no PROMPT. O npm já vem com o Node e é o mais simples para quem está começando.
- **Alternativas:** pnpm (mais rápido e econômico em disco, mas é mais uma ferramenta para aprender) e Vite + React puro (sem as rotas e o servidor que o Next já traz).
- **Atenção:** o Next 16 mudou bastante em relação a versões anteriores. A documentação da versão instalada fica em `node_modules/next/dist/docs/` (veja `AGENTS.md`).

## 003: Phaser 4 como motor do jogo (2026-11-15, atualizada em 2026-11-16)

- **Decisão:** usar o Phaser, que entrou na Fase 1. Na hora de instalar, o **Phaser 4** (4.2.1) já era a versão estável e o 3 tinha virado legado, então usamos o 4. A API que usamos (cenas, Graphics, câmera, entrada) é praticamente igual à do 3.
- **Por quê:** ele já traz câmera (zoom e arrastar), entrada de mouse e toque, cenas, animações e carregamento de sprites.
- **Alternativa:** PixiJS, que é mais leve mas só desenha. Câmera, entrada e cenas teriam que ser feitas por nós.
- **Diferença notada:** no Phaser 4, `fillPoints` e `strokePoints` exigem `Vector2`. Convertemos nossos pontos simples com `toVec()` na cena. O pacote traz guias em `node_modules/phaser/skills/`.

## 004: TypeScript no modo mais estrito (2026-11-15)

- **Decisão:** além de `strict`, ligamos `noUncheckedIndexedAccess` e `exactOptionalPropertyTypes`.
- **Por quê:** num app que lida com valores de investimento, é melhor o compilador apontar "este valor pode não existir" do que descobrir o erro com o usuário. Exemplo: ler `lista[5]` passa a ter o tipo `item | undefined`.
- **Custo:** um pouco mais de código para tratar esses casos.

## 005: Ferramentas de qualidade (2026-11-15)

- **Decisão:** ESLint (regras do Next) + Prettier (formatação, com ordenação das classes do Tailwind) + Husky e lint-staged (checagem antes de cada commit) + Vitest (testes unitários) + Playwright (testes no navegador, com tela de celular primeiro) + GitHub Actions (CI).
- **Por quê:** é o que o PROMPT pede (seção 4). O lint-staged checa só os arquivos alterados, então o commit continua rápido.

## 006: i18n mínimo, sem biblioteca (2026-11-15)

- **Decisão:** os textos ficam em `locales/pt-BR.ts`, acessados com `t("chave")`.
- **Por quê:** só temos um idioma. Uma biblioteca completa (como next-intl) seria complexidade sem uso agora. Como toda tela já usa `t()`, trocar por uma biblioteca depois é simples.

## 007: Banco de desenvolvimento no Supabase na nuvem, sem Docker (2026-11-16)

- **Decisão:** em vez do Supabase local (que exige Docker), usamos um projeto gratuito na nuvem, o `patrimonio-city-dev`, na região de São Paulo. O Supabase CLI continua como dependência do projeto (`npx supabase`) e envia as migrations com `supabase db push`. Para produção, criaremos um projeto separado.
- **Por quê:** o Docker foi desinstalado desta máquina para liberar espaço. Ele também pesa vários GB. Na nuvem temos o Supabase completo (Auth, Realtime, RLS, Edge Functions) sem instalar nada.
- **Alternativas:** Podman no lugar do Docker (também pesado, e o suporte do CLI não é oficial) e Postgres puro (perderíamos Auth, Realtime e Storage).
- **Cuidados:** só dados de teste no projeto dev. O plano gratuito pausa o projeto depois de alguns dias sem uso (basta reativar no painel). Precisa de internet para desenvolver.
- **RLS desde o início:** até a tabela de teste (`app_meta`) nasce com Row Level Security ligado.

## 008: Ambiente de desenvolvimento no disco E: (2026-11-15)

- **Decisão:** o cache do npm e os arquivos temporários de desenvolvimento ficam em `E:\dev-cache`.
- **Por quê:** o disco C: desta máquina está sem espaço livre. Não afeta o projeto nem o CI, é só uma configuração local.
- **Como usar no PowerShell**, antes de instalar pacotes ou rodar testes e2e:
  ```powershell
  $env:npm_config_cache="E:\dev-cache\npm"; $env:TEMP="E:\dev-cache\tmp"; $env:TMP="E:\dev-cache\tmp"
  $env:PLAYWRIGHT_BROWSERS_PATH="E:\dev-cache\playwright"
  ```

## 009: Separação entre jogo (Phaser) e regras (funções puras) (2026-11-16)

- **Decisão:** o Phaser só **desenha** e **avisa os toques**. Quem decide se dá para construir, mover ou mudar de nível são funções puras em `lib/city/` (`canPlace`, `addBuilding`, `moveBuilding`…), chamadas pelo React. O React guarda o estado e manda o jogo redesenhar (`setView`).
- **Por quê:** funções puras são fáceis de testar (31 testes rodam em ~2 s) e não dependem da tela. Também dá para trocar o motor gráfico no futuro sem reescrever as regras.
- **Arte:** formas geométricas desenhadas por código (caixas isométricas). Nenhum asset de terceiros por enquanto.

## 010: Login anônimo do Supabase para salvar a cidade antes do cadastro (2026-11-16)

- **Decisão:** na Fase 1 a cidade é salva com **login anônimo**, que cria um usuário real no Supabase, sem e-mail. Na Fase 2 esse usuário poderá ser **convertido** em conta com e-mail ou Google, mantendo a cidade.
- **Por quê:** permite salvar no banco com RLS de verdade (cada um só vê a própria cidade) antes de existir tela de cadastro.
- **Plano B:** sem as variáveis do Supabase, com `NEXT_PUBLIC_CITY_STORAGE=local` ou se a conexão falhar, a cidade é salva no navegador ("modo offline"). Os testes e2e usam esse modo para não criar usuários no banco.
- **Atenção para produção:** o login anônimo pode ser abusado por robôs. Antes de publicar, ativar CAPTCHA (Turnstile/hCaptcha) no Supabase Auth. Hoje o limite é de 30 logins anônimos por hora por IP.
- **Configuração:** ligado via `supabase/config.toml` + `supabase config push`. Antes do push, alinhamos o arquivo local aos valores mais seguros que já estavam no projeto (confirmação de e-mail ligada, MFA TOTP ligado etc.), para o push não enfraquecer nada. **Sempre rode `npx supabase config diff` antes de um `config push`.**

## 011: Tipo da construção guardado como texto (slug) (2026-11-16)

- **Decisão:** `city_buildings.building_type` guarda o slug do catálogo (`"house"`), em vez de um id da tabela `building_types` (como sugeria o PROMPT, seção 9).
- **Por quê:** o catálogo mora em `config/buildings.ts` (arquivo editável). Um slug é estável e legível. O banco valida o formato (`^[a-z0-9_]{1,64}$`).
- **Futuro:** se as carreiras forem para o banco, o slug pode virar chave estrangeira sem perder dados.

## 012: Nível da construção ainda é gravado pelo navegador (2026-11-16) ⚠️

- **Situação:** na Fase 1, os botões "Subir/Baixar nível" (marcados como **modo teste**) gravam o nível direto do navegador. O RLS permite porque a linha é do próprio usuário.
- **Risco:** na Fase 3, o nível deve refletir os investimentos. Se o navegador puder gravá-lo, qualquer pessoa "infla" a própria cidade pelo console, o que estraga rankings e conquistas.
- **Plano (Fase 3):** remover os botões de teste e retirar do usuário a permissão de alterar `current_level` (via `grant update (colunas)` ou trigger). O nível passa a ser calculado só pelo servidor (Edge Function/job).
