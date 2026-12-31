// Supabase Edge Function: encaminha mensagens do portal para a Comissão.
const DESTINO = "hdh.pesquisa@hdh.fghsaude.org.br";
Deno.serve(async (req) => {
  const segredo = Deno.env.get("WEBHOOK_SECRET");
  if (!segredo || req.headers.get("x-webhook-secret") !== segredo) return new Response("Não autorizado", { status: 401 });
  const { record } = await req.json();
  const resposta = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: "Portal de Pesquisas HDH <onboarding@resend.dev>", to: [DESTINO], reply_to: record.email, subject: "Nova mensagem pelo Portal de Pesquisas", text: `Nome: ${record.name}\nE-mail: ${record.email}\n\n${record.message}` })
  });
  return new Response(await resposta.text(), { status: resposta.status });
});
