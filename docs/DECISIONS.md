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

## 003: Phaser 3 como motor do jogo (2026-11-15)

- **Decisão:** usar Phaser 3, que entra na Fase 1.
- **Por quê:** ele já traz câmera (zoom e arrastar), entrada de mouse e toque, cenas, animações e carregamento de sprites.
- **Alternativa:** PixiJS, que é mais leve mas só desenha. Câmera, entrada e cenas teriam que ser feitas por nós.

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
