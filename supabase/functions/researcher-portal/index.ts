import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!url || !anonKey || !serviceKey || !token) return json({ error: "Sessão não autenticada." }, 401);

    const auth = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: { user }, error: authError } = await auth.auth.getUser(token);
    if (authError || !user || !["researcher", "collaborator"].includes(String(user.app_metadata?.cep_role || ""))) return json({ error: "Acesso restrito a pesquisadores e colaboradores autenticados." }, 403);

    const body = await req.json();
    if (body.action !== "request-link") return json({ error: "Ação não reconhecida." }, 400);
    const protocol = String(body.protocol || "").trim().toUpperCase();
    const role = String(body.role || "").trim();
    const proofPath = String(body.proof_path || "");
    if (!protocol || protocol.length > 80 || !role || role.length > 120) return json({ error: "Informe protocolo e papel na pesquisa." }, 400);
    const expectedPrefix = "team-requests/" + user.id + "/";
    if (!proofPath.startsWith(expectedPrefix) || proofPath.length > 500) return json({ error: "Comprovante inválido." }, 400);

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: researcher, error: researcherError } = await admin.from("cep_researchers").select("id").eq("email", user.email).maybeSingle();
    if (researcherError || !researcher) return json({ error: "Seu cadastro de pesquisador ainda não está vinculado a esta conta. Contate a Secretaria." }, 403);

    const folder = "team-requests/" + user.id;
    const filename = proofPath.split("/").pop() || "";
    const { data: files, error: fileError } = await admin.storage.from("cep-private-documents").list(folder, { search: filename });
    if (fileError || !(files || []).some((f: any) => f.name === filename)) return json({ error: "O comprovante não foi localizado. Anexe o arquivo novamente." }, 400);

    const { data: project, error: projectError } = await admin.from("cep_research_projects").select("id").eq("protocol", protocol).maybeSingle();
    if (projectError || !project) return json({ error: "Não foi possível localizar uma pesquisa com esse protocolo. Confira os dados ou solicite apoio à Secretaria." }, 404);

    const { data: existing, error: existingError } = await admin.from("cep_project_team").select("id,status").eq("project_id", project.id).eq("researcher_id", researcher.id).in("status", ["pending", "active"]).maybeSingle();
    if (existingError) return json({ error: "Não foi possível verificar os vínculos existentes." }, 503);
    if (existing) return json({ error: existing.status === "active" ? "Você já possui vínculo ativo com esta pesquisa." : "Já existe uma solicitação de vínculo aguardando análise." }, 409);

    const { error: insertError } = await admin.from("cep_project_team").insert({
      project_id: project.id, researcher_id: researcher.id, role, status: "pending",
      requested_by: user.id, proof_document_path: proofPath
    });
    if (insertError) return json({ error: "Não foi possível registrar a solicitação de vínculo." }, 500);
    return json({ success: true, message: "Solicitação encaminhada para análise institucional." });
  } catch (_error) {
    return json({ error: "Não foi possível concluir a solicitação. Tente novamente." }, 500);
  }
});