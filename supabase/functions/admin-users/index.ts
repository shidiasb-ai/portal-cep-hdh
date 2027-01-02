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
    if (body.action === "create") {
      const email = String(body.email || "").trim().toLowerCase();
      const fullName = String(body.full_name || "").trim();
      const password = String(body.password || "");
      const role = String(body.role || "");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "E-mail institucional inválido." }, 400);
      if (!fullName) return json({ error: "Informe o nome completo." }, 400);
      if (password.length < 10) return json({ error: "A senha inicial deve conter pelo menos 10 caracteres." }, 400);
      const internalRoles = ["coordination", "secretary", "member", "rapporteur", "manager"];
      if (!internalRoles.includes(role)) return json({ error: "Perfil inválido. Pesquisadores e convidados não recebem acesso ao portal." }, 400);
      if (role === "coordination" && actorRole !== "admin") return json({ error: "Somente a administradora principal pode cadastrar outro usuário com perfil de coordenação." }, 403);
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email, password, email_confirm: true,
        user_metadata: { full_name: fullName },
        app_metadata: { cep_role: role }
      });
      if (createError) return json({ error: createError.message }, 400);
      if (!created.user) return json({ error: "O cadastro não retornou uma conta válida." }, 500);
      const { error: roleError } = await admin.from("cep_user_roles").upsert({
        user_id: created.user.id, role, active: true, assigned_by: user.id
      }, { onConflict: "user_id" });
      if (roleError) {
        await admin.auth.admin.deleteUser(created.user.id);
        return json({ error: "Não foi possível concluir o vínculo do perfil. O cadastro foi revertido. Detalhe: " + roleError.message }, 500);
      }
      return json({ success: true, user_id: created.user.id, email, role });
    }

    if (body.action === "update") {
      const userId = String(body.user_id || "");
      const email = String(body.email || "").trim().toLowerCase();
      const fullName = String(body.full_name || "").trim();
      const password = body.password == null ? "" : String(body.password);
      if (!userId) return json({ error: "Conta não informada." }, 400);
      if (userId === PRIMARY_ADMIN_ID) return json({ error: "A conta da administradora principal é protegida e não pode ser editada por esta tela." }, 403);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "E-mail institucional inválido." }, 400);
      if (!fullName) return json({ error: "Informe o nome completo." }, 400);
      if (password && password.length < 10) return json({ error: "A nova senha deve conter pelo menos 10 caracteres." }, 400);
      const { data: target, error: targetError } = await admin.auth.admin.getUserById(userId);
      if (targetError || !target.user) return json({ error: "Usuário não encontrado." }, 404);
      const attributes: any = {
        email,
        user_metadata: { ...(target.user.user_metadata || {}), full_name: fullName }
      };
      if (password) attributes.password = password;
      if (body.role !== undefined) {
        if (actorRole !== "admin") return json({ error: "A coordenação pode editar nome, e-mail e senha, mas não pode alterar perfis." }, 403);
        const role = String(body.role || "");
        const internalRoles = ["coordination", "secretary", "member", "rapporteur", "manager"];
        if (!internalRoles.includes(role)) return json({ error: "Perfil inválido. Pesquisadores e convidados não recebem acesso ao portal." }, 400);
        attributes.app_metadata = { ...(target.user.app_metadata || {}), cep_role: role };
        const { error: updateError } = await admin.auth.admin.updateUserById(userId, attributes);
        if (updateError) return json({ error: updateError.message }, 400);
        const { error: roleError } = await admin.from("cep_user_roles").upsert({
          user_id: userId, role, active: true, assigned_by: user.id
        }, { onConflict: "user_id" });
        if (roleError) return json({ error: "Cadastro atualizado no Auth, mas houve falha ao sincronizar o perfil: " + roleError.message }, 500);
      } else {
        const { error: updateError } = await admin.auth.admin.updateUserById(userId, attributes);
        if (updateError) return json({ error: updateError.message }, 400);
      }
      return json({ success: true, user_id: userId, email, message: "Cadastro atualizado." });
    }

    if (body.action === "assign") {
      const userId = String(body.user_id || "");
      const role = String(body.role || "");
      const allowed = ["coordination", "secretary", "member", "rapporteur", "manager"];
      if (!userId || !allowed.includes(role)) return json({ error: "Usuário ou perfil inválido." }, 400);
      if (userId === user.id && role !== "admin") return json({ error: "Não é permitido remover o próprio perfil de administrador nesta tela." }, 400);
      const { data: target, error: targetError } = await admin.auth.admin.getUserById(userId);
      if (targetError || !target.user) return json({ error: "Usuário não encontrado." }, 404);
      const appMetadata = { ...(target.user.app_metadata || {}) };
      appMetadata.cep_role = role;
      const { error: updateError } = await admin.auth.admin.updateUserById(userId, { app_metadata: appMetadata });
      if (updateError) return json({ error: updateError.message }, 400);
      const { error: roleError } = await admin.from("cep_user_roles").upsert({ user_id: userId, role, active: true, assigned_by: user.id }, { onConflict: "user_id" });
      if (roleError) return json({ error: "Perfil aplicado no Auth, mas houve falha ao sincronizar o cadastro: " + roleError.message }, 500);
      return json({ success: true, user_id: userId, role });
    }
    return json({ error: "Ação não reconhecida." }, 400);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Erro interno." }, 500);
  }
});