const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  return new Response(JSON.stringify({
    error: "O acesso autenticado de pesquisadores e convidados ao ambiente restrito não está disponível. Utilize as consultas e os serviços públicos do portal."
  }), {
    status: 403,
    headers: { ...cors, "Content-Type": "application/json" }
  });
});