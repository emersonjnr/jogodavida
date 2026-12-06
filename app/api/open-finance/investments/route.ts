import { mapInvestments, type PluggyInvestment } from "@/lib/open-finance/map";
import {
  openFinanceConfigured,
  pluggy,
  requestUser,
} from "@/lib/open-finance/server";

// Lê os investimentos de uma conexão recém-feita e devolve no formato do
// extrato, para o jogador revisar. Depois apaga a conexão na Pluggy: o jogo
// não guarda acesso contínuo ao banco/corretora de ninguém.
export async function POST(req: Request) {
  if (!openFinanceConfigured())
    return Response.json({ error: "disabled" }, { status: 503 });
  const user = await requestUser(req);
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { itemId } = (await req.json().catch(() => ({}))) as {
    itemId?: unknown;
  };
  if (typeof itemId !== "string" || !/^[0-9a-f-]{36}$/i.test(itemId))
    return Response.json({ error: "bad request" }, { status: 400 });

  try {
    // a conexão precisa ser deste jogador
    const item = await pluggy<{ clientUserId?: string | null }>(
      `/items/${itemId}`,
    );
    if (item.clientUserId !== user.id)
      return Response.json({ error: "forbidden" }, { status: 403 });

    const all: PluggyInvestment[] = [];
    for (let page = 1; page <= 10; page++) {
      const r = await pluggy<{
        results: PluggyInvestment[];
        totalPages?: number;
      }>(`/investments?itemId=${itemId}&pageSize=500&page=${page}`);
      all.push(...r.results);
      if (!r.totalPages || page >= r.totalPages) break;
    }
    await pluggy(`/items/${itemId}`, { method: "DELETE" }).catch((e) =>
      console.error("open-finance delete item:", e),
    );
    return Response.json(mapInvestments(all));
  } catch (e) {
    console.error("open-finance investments:", e);
    return Response.json({ error: "provider" }, { status: 502 });
  }
}
