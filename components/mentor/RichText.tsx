import { Fragment } from "react";

/**
 * Texto da IA com o mínimo de formatação: parágrafos e **negrito**.
 * Nada de HTML vindo da IA (só texto), então não há risco de injeção.
 */
export function RichText({ text }: { text: string }) {
  const paragraphs = text.split(/\n{2,}/).filter((p) => p.trim());
  return (
    <>
      {paragraphs.map((p, i) => (
        <p key={i} className={i > 0 ? "mt-2" : undefined}>
          {p
            .split(/\*\*(.+?)\*\*/g)
            .map((part, j) =>
              j % 2 === 1 ? (
                <strong key={j}>{part}</strong>
              ) : (
                <Fragment key={j}>{part.replace(/\*\*/g, "")}</Fragment>
              ),
            )}
        </p>
      ))}
    </>
  );
}
