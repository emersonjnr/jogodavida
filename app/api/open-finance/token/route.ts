import {
  openFinanceConfigured,
  pluggy,
  requestUser,
} from "@/lib/open-finance/server";

// Cria o Connect Token que abre o widget da Pluggy no navegador.
// Só para jogador logado, e o token fica ligado ao id dele (clientUserId).
export async function POST(req: Request) {
  if (!openFinanceConfigured())
    return Response.json({ error: "disabled" }, { status: 503 });
  const user = await requestUser(req);
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  try {
    const { accessToken } = await pluggy<{ accessToken: string }>(
      "/connect_token",
      {
        method: "POST",
        // o id do jogador vai em options; fora dele a Pluggy ignora e o item volta sem dono
        body: JSON.stringify({ options: { clientUserId: user.id } }),
      },
    );
    return Response.json({ accessToken });
  } catch (e) {
    console.error("open-finance token:", e);
    return Response.json({ error: "provider" }, { status: 502 });
  }
}
