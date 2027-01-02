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
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) return json({ error: "Serviço temporariamente indisponível." }, 503);
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const body = await req.json();

    if (body.action === "submit") {
      const p = body.payload || {};
      const requestType = String(p.request_type || "project");
      const name = String(p.researcher_name || "").trim();
      const email = String(p.researcher_email || "").trim().toLowerCase();
      const title = String(p.title || "").trim();
      const attachments = Array.isArray(p.attachments) ? p.attachments : null;
      if (!["project", "initial"].includes(requestType)) return json({ error: "Tipo de solicitação inválido." }, 400);
      if (!name || name.length > 200) return json({ error: "Informe um nome válido." }, 400);
      if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email) || email.length > 254) return json({ error: "Informe um e-mail válido." }, 400);
      if (requestType === "project" && !title) return json({ error: "O título da pesquisa é obrigatório." }, 400);
      if (title.length > 500 || String(p.summary || "").length > 12000 || String(p.objective || "").length > 6000 || String(p.initial_question || "").length > 6000) return json({ error: "Um dos campos excede o limite permitido." }, 400);
      if (!attachments || attachments.length > 10 || attachments.some((a: any) => !/^public-intake\/[A-Za-z0-9._/-]+$/.test(String(a?.path || "")) || !String(a?.name || "").trim() || String(a.name).length > 255)) return json({ error: "Lista de anexos inválida." }, 400);
      const cleanupAttachments = async () => { const paths = attachments.map((a: any) => String(a.path)); if (paths.length) await admin.storage.from("cep-private-documents").remove(paths); };
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { count, error: countError } = await admin.from("cep_submissions").select("id", { count: "exact", head: true }).eq("researcher_email", email).gte("created_at", since);
      if (countError) { await cleanupAttachments(); return json({ error: "Não foi possível validar o limite de solicitações." }, 503); }
      if ((count || 0) >= 5) { await cleanupAttachments(); return json({ error: "Limite diário de solicitações atingido. Entre em contato com a Comissão." }, 429); }
      const { data, error } = await admin.from("cep_submissions").insert({
        request_type: requestType, title: title || null, researcher_name: name, researcher_email: email,
        phone: String(p.phone || "").slice(0, 80) || null,
        institutional_link: String(p.institutional_link || "").slice(0, 160) || null,
        institution: String(p.institution || "").slice(0, 250) || null,
        sectors: String(p.sectors || "").slice(0, 1000) || null,
        research_type: String(p.research_type || "").slice(0, 160) || null,
        objective: String(p.objective || "").slice(0, 6000) || null,
        ethics_status: String(p.ethics_status || "").slice(0, 160) || null,
        ethics_number: String(p.ethics_number || "").slice(0, 160) || null,
        summary: String(p.summary || "").slice(0, 12000) || null,
        initial_question: String(p.initial_question || "").slice(0, 6000) || null,
        attachments
      }).select("protocol").single();
      if (error || !data?.protocol) { await cleanupAttachments(); return json({ error: "Não foi possível registrar a solicitação." }, 500); }
      return json({ success: true, protocol: data.protocol });
    }

    if (body.action === "lookup") {
      const protocol = String(body.protocol || "").trim().toUpperCase();
      const email = String(body.email || "").trim().toLowerCase();
      if (!protocol || protocol.length > 80 || !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email)) return json({ error: "Informe um protocolo e e-mail válidos." }, 400);
      const { data, error } = await admin.from("cep_submissions").select("protocol,status,created_at,documentary_status,researcher_message,documentary_completed_at").eq("protocol", protocol).eq("researcher_email", email).maybeSingle();
      if (error) return json({ error: "Não foi possível consultar o protocolo." }, 503);
      if (!data) return json({ record: null });
      // A ficha administrativa do projeto é a fonte atual para tramitação ética,
      // autorização institucional e execução. O status da submissão permanece como
      // fallback para solicitações ainda não convertidas em projeto cadastrado.
      const { data: project, error: projectError } = await admin.from("cep_research_projects")
        .select("protocol,title,ethics_status,institutional_status,execution_status,updated_at")
        .eq("protocol", protocol).maybeSingle();
      if (projectError) return json({ error: "Não foi possível consultar a situação atual da pesquisa." }, 503);
      return json({ record: {
        ...data,
        title: project?.title || null,
        ethics_status: project?.ethics_status || null,
        institutional_status: project?.institutional_status || null,
        execution_status: project?.execution_status || null,
        project_updated_at: project?.updated_at || null,
        has_project_record: !!project
      } });
    }
    if (body.action === "contact") {
      const name = String(body.name || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const message = String(body.message || "").trim();
      if (!name || name.length > 200) return json({ error: "Informe um nome válido." }, 400);
      if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}$/i.test(email) || email.length > 254) return json({ error: "Informe um e-mail válido." }, 400);
      if (message.length < 5 || message.length > 5000) return json({ error: "A mensagem deve ter entre 5 e 5.000 caracteres." }, 400);
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { count, error: countError } = await admin.from("cep_messages").select("id", { count: "exact", head: true }).eq("email", email).gte("created_at", since);
      if (countError) return json({ error: "Não foi possível validar o limite de mensagens." }, 503);
      if ((count || 0) >= 5) return json({ error: "Limite diário de mensagens atingido. Tente novamente amanhã." }, 429);
      const { error } = await admin.from("cep_messages").insert({ name, email, message, status: "Nova" });
      if (error) return json({ error: "Não foi possível registrar a mensagem." }, 500);
      return json({ success: true });
    }
    return json({ error: "Ação não reconhecida." }, 400);
  } catch (_error) {
    return json({ error: "Não foi possível concluir a solicitação. Tente novamente." }, 500);
  }
});