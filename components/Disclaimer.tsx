import { t } from "@/lib/i18n";

// Aviso obrigatório (PROMPT.md, seção 3, regra 3).
// Aparece no rodapé de todas as páginas e será reutilizado no onboarding e na lista de ativos.
export function Disclaimer({ className = "" }: { className?: string }) {
  return (
    <p role="note" className={`text-xs leading-relaxed ${className}`}>
      {t("disclaimer.text")}
    </p>
  );
}
