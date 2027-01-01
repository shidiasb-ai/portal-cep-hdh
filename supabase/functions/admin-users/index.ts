import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
  try {
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Sessão ausente." }, 401);

    const url = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    if (!url || !anonKey || !serviceKey) return json({ error: "Configuração segura indisponível." }, 500);

    const authClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: { user }, error: authError } = await authClient.auth.getUser(token);
    if (authError || !user || user.app_metadata?.cep_role !== "admin") return json({ error: "Apenas administradores podem gerenciar acessos." }, 403);

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const body = await req.json();
    if (body.action === "list") {
      const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      if (error) return json({ error: error.message }, 400);
      return json({ users: (data.users || []).map(u => ({ id: u.id, email: u.email, created_at: u.created_at, last_sign_in_at: u.last_sign_in_at, cep_role: u.app_metadata?.cep_role || "" })) });
    }
    if (body.action === "invite") {
      const email = String(body.email || "").trim().toLowerCase();
      const role = String(body.role || "researcher");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "E-mail inválido." }, 400);
      if (!["researcher", "collaborator"].includes(role)) return json({ error: "Convites por esta tela são restritos aos perfis de pesquisador e colaborador." }, 400);
      const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email);
      if (inviteError) return json({ error: inviteError.message }, 400);
      if (!invited.user) return json({ error: "O convite não retornou usuário." }, 500);
      const metadata = { ...(invited.user.app_metadata || {}), cep_role: role };
      const { error: updateError } = await admin.auth.admin.updateUserById(invited.user.id, { app_metadata: metadata });
      if (updateError) return json({ error: "Convite enviado, mas não foi possível aplicar o perfil: " + updateError.message }, 500);
      const { error: roleError } = await admin.from("cep_user_roles").upsert({ user_id: invited.user.id, role, active: true, assigned_by: user.id }, { onConflict: "user_id" });
      if (roleError) return json({ error: "Convite enviado, mas houve falha ao sincronizar o perfil: " + roleError.message }, 500);
      return json({ success: true, user_id: invited.user.id, email, role });
    }
    if (body.action === "assign") {
      const userId = String(body.user_id || "");
      const role = String(body.role || "");
      const allowed = ["admin", "coordination", "secretary", "member", "rapporteur", "manager", "researcher", "collaborator", ""];
      if (!userId || !allowed.includes(role)) return json({ error: "Usuário ou perfil inválido." }, 400);
      if (userId === user.id && role !== "admin") return json({ error: "Não é permitido remover o próprio perfil de administrador nesta tela." }, 400);
      const { data: target, error: targetError } = await admin.auth.admin.getUserById(userId);
      if (targetError || !target.user) return json({ error: "Usuário não encontrado." }, 404);
      const appMetadata = { ...(target.user.app_metadata || {}) };
      if (role) appMetadata.cep_role = role; else delete appMetadata.cep_role;
      const { error: updateError } = await admin.auth.admin.updateUserById(userId, { app_metadata: appMetadata });
      if (updateError) return json({ error: updateError.message }, 400);
      if (role) {
        const { error: roleError } = await admin.from("cep_user_roles").upsert({ user_id: userId, role, active: true, assigned_by: user.id }, { onConflict: "user_id" });
        if (roleError) return json({ error: "Perfil aplicado no Auth, mas houve falha ao sincronizar o cadastro: " + roleError.message }, 500);
      } else {
        const { error: roleError } = await admin.from("cep_user_roles").update({ active: false }).eq("user_id", userId);
        if (roleError) return json({ error: "Perfil removido no Auth, mas houve falha ao atualizar o cadastro: " + roleError.message }, 500);
      }
      return json({ success: true, user_id: userId, role });
    }
    return json({ error: "Ação não reconhecida." }, 400);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Erro interno." }, 500);
  }
});