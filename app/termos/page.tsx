import type { Metadata } from "next";

import { GAME_NAME } from "@/config/constants";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: `${t("terms.title")} · ${GAME_NAME}`,
};

// RASCUNHO dos termos de uso e da política de privacidade.
// Precisa de revisão jurídica antes do lançamento (PROMPT, seção 3).

export default function TermsPage() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-8 text-sm leading-relaxed">
      <h1 className="text-2xl font-extrabold">{t("terms.title")}</h1>
      <p className="rounded-xl bg-amber-50 p-3 font-semibold text-amber-800">
        {t("terms.draft")}
      </p>

      <h2 className="text-lg font-bold">1. O que é o {GAME_NAME}</h2>
      <p>
        Um jogo <strong>educativo</strong> em que sua cidade cresce de acordo
        com os investimentos que você declara ter feito na sua própria corretora
        ou banco. O jogo{" "}
        <strong>não constitui recomendação de investimento</strong>, não é
        consultoria e não é instituição financeira. Rentabilidade passada não
        garante rentabilidade futura, e investimentos envolvem risco de perda.
      </p>

      <h2 className="text-lg font-bold">2. Dinheiro</h2>
      <p>
        O jogo <strong>nunca recebe, guarda ou movimenta dinheiro</strong>. Não
        há depósito, carteira em reais nem pagamento para investir. Nada pago
        acelera o crescimento da cidade.
      </p>

      <h2 className="text-lg font-bold">3. Dados que coletamos (LGPD)</h2>
      <ul className="list-disc pl-5">
        <li>
          Conta: um identificador gerado pelo sistema e, se você escolher, seu
          e-mail.
        </li>
        <li>
          Perfil: nome no jogo, aparência do avatar, carreira e preferências de
          privacidade.
        </li>
        <li>Cidade: as construções que você posiciona.</li>
        <li>
          A partir da Fase 3: os investimentos que você declarar (tipo,
          quantidade e valores).
        </li>
      </ul>
      <p>
        Não pedimos CPF. Usamos os dados só para o jogo funcionar. Por padrão,
        outros jogadores <strong>nunca veem valores em reais</strong>, apenas
        percentuais, nível e conquistas.
      </p>

      <h2 className="text-lg font-bold">4. Seus direitos</h2>
      <p>
        Na página &quot;Minha conta&quot; você pode baixar todos os seus dados e
        excluir sua conta a qualquer momento. A exclusão apaga perfil e cidade
        de forma definitiva.
      </p>

      <h2 className="text-lg font-bold">5. Onde os dados ficam</h2>
      <p>
        Usamos o Supabase (banco de dados e login) como operador dos dados. As
        regras de acesso do banco (RLS) garantem que cada pessoa só leia os
        próprios dados.
      </p>
    </main>
  );
}
