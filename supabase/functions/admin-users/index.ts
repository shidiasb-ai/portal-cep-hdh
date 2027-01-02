import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const PRIMARY_ADMIN_ID="eb800dfb-fb57-4515-bbfb-2614170a622f";
const INTERNAL_ROLES=["coordination","secretary","member","rapporteur","manager"];
const REFERENCES=[
["cep_committee_members","researcher_id"],["cep_document_reviews","reviewer_id"],["cep_external_reviews","created_by"],
["cep_ideas","submitted_by"],["cep_institutional_authorizations","created_by"],["cep_meeting_attendance","user_id"],
["cep_meetings","approved_by"],["cep_meetings","created_by"],["cep_monthly_research_tracking","updated_by"],
["cep_notifications","user_id"],["cep_productions","created_by"],["cep_project_closures","submitted_by"],
["cep_project_team","approved_by"],["cep_project_team","researcher_id"],["cep_project_updates","submitted_by"],["cep_researcher_projects","researcher_id"]
];
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
 try{
  const token=(req.headers.get("Authorization")||"").replace(/^Bearer\\s+/i,"");
  if(!token)return json({error:"Sessão ausente."},401);
  const url=Deno.env.get("SUPABASE_URL")!,anonKey=Deno.env.get("SUPABASE_ANON_KEY")!,serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  if(!url||!anonKey||!serviceKey)return json({error:"Configuração segura indisponível."},500);
  const authClient=createClient(url,anonKey,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error:authError}=await authClient.auth.getUser(token);
  if(authError||!user)return json({error:"Sessão inválida."},401);
  const actorRole=user.app_metadata?.cep_role||"";
  if(!["admin","coordination"].includes(actorRole))return json({error:"Acesso restrito à administradora principal e à coordenação."},403);
  const admin=createClient(url,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}});
  const body=await req.json();
  if(body.action==="list"){
   const {data,error}=await admin.auth.admin.listUsers({page:1,perPage:1000});
   if(error)return json({error:error.message},400);
   return json({users:(data.users||[]).map(u=>({id:u.id,email:u.email,full_name:u.user_metadata?.full_name||u.user_metadata?.name||"",created_at:u.created_at,last_sign_in_at:u.last_sign_in_at,cep_role:u.app_metadata?.cep_role||"",is_primary_admin:u.id===PRIMARY_ADMIN_ID}))});
  }
  if(body.action==="create"){
   const email=String(body.email||"").trim().toLowerCase(),fullName=String(body.full_name||"").trim(),password=String(body.password||""),role=String(body.role||"");
   if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email))return json({error:"E-mail institucional inválido."},400);
   if(!fullName)return json({error:"Informe o nome completo."},400);
   if(password.length<10)return json({error:"A senha inicial deve conter pelo menos 10 caracteres."},400);
   if(!INTERNAL_ROLES.includes(role))return json({error:"Perfil inválido. Pesquisadores e convidados não recebem acesso ao portal."},400);
   const {data:created,error:createError}=await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{full_name:fullName},app_metadata:{cep_role:role}});
   if(createError)return json({error:createError.message},400);
   if(!created.user)return json({error:"O cadastro não retornou uma conta válida."},500);
   const {error:roleError}=await admin.from("cep_user_roles").upsert({user_id:created.user.id,role,active:true,assigned_by:user.id},{onConflict:"user_id"});
   if(roleError){await admin.auth.admin.deleteUser(created.user.id);return json({error:"Não foi possível concluir o vínculo do perfil. O cadastro foi revertido. Detalhe: "+roleError.message},500);}
   return json({success:true,user_id:created.user.id,email,role});
  }
  if(body.action==="update"){
   const userId=String(body.user_id||""),email=String(body.email||"").trim().toLowerCase(),fullName=String(body.full_name||"").trim(),password=body.password==null?"":String(body.password);
   if(!userId)return json({error:"Conta não informada."},400);
   if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email))return json({error:"E-mail institucional inválido."},400);
   if(!fullName)return json({error:"Informe o nome completo."},400);
   if(password&&password.length<10)return json({error:"A nova senha deve conter pelo menos 10 caracteres."},400);
   const {data:targetData,error:targetError}=await admin.auth.admin.getUserById(userId),target=targetData?.user;
   if(targetError||!target)return json({error:"Usuário não encontrado."},404);
   const changingRole=body.role!==undefined&&body.role!=="";
   if(userId===PRIMARY_ADMIN_ID&&changingRole)return json({error:"O perfil da administradora principal é protegido e não pode ser alterado."},403);
   if(changingRole&&!INTERNAL_ROLES.includes(String(body.role)))return json({error:"Perfil inválido. Pesquisadores e convidados não recebem acesso ao portal."},400);
   const attributes:any={email,user_metadata:{...(target.user_metadata||{}),full_name:fullName}};
   if(password)attributes.password=password;
   if(changingRole)attributes.app_metadata={...(target.app_metadata||{}),cep_role:String(body.role)};
   const {error:updateError}=await admin.auth.admin.updateUserById(userId,attributes);
   if(updateError)return json({error:updateError.message},400);
   if(changingRole){
    const {error:roleError}=await admin.from("cep_user_roles").upsert({user_id:userId,role:String(body.role),active:true,assigned_by:user.id},{onConflict:"user_id"});
    if(roleError)return json({error:"Cadastro atualizado no Auth, mas houve falha ao sincronizar o perfil: "+roleError.message},500);
   }
   return json({success:true,user_id:userId,email,message:"Cadastro atualizado."});
  }
  if(body.action==="assign"){
   const userId=String(body.user_id||""),role=String(body.role||"");
   if(!userId||!INTERNAL_ROLES.includes(role))return json({error:"Usuário ou perfil inválido."},400);
   if(userId===PRIMARY_ADMIN_ID)return json({error:"O perfil da administradora principal é protegido."},403);
   const {data:targetData,error:targetError}=await admin.auth.admin.getUserById(userId);
   if(targetError||!targetData.user)return json({error:"Usuário não encontrado."},404);
   const {error:updateError}=await admin.auth.admin.updateUserById(userId,{app_metadata:{...(targetData.user.app_metadata||{}),cep_role:role}});
   if(updateError)return json({error:updateError.message},400);
   const {error:roleError}=await admin.from("cep_user_roles").upsert({user_id:userId,role,active:true,assigned_by:user.id},{onConflict:"user_id"});
   if(roleError)return json({error:"Perfil aplicado no Auth, mas houve falha ao sincronizar o cadastro: "+roleError.message},500);
   return json({success:true,user_id:userId,role});
  }
  if(body.action==="delete"){
   const userId=String(body.user_id||"");
   if(!userId)return json({error:"Conta não informada."},400);
   if(userId===PRIMARY_ADMIN_ID)return json({error:"A conta da administradora principal é protegida e não pode ser excluída."},403);
   if(userId===user.id)return json({error:"Não é permitido excluir a própria conta durante a sessão."},403);
   const {data:targetData,error:targetError}=await admin.auth.admin.getUserById(userId);
   if(targetError||!targetData.user)return json({error:"Usuário não encontrado."},404);
   for(const [table,column] of REFERENCES){
    const {data:rows,error}=await admin.from(table).select("*").eq(column,userId).limit(1);
    if(error)return json({error:"Não foi possível verificar vínculos institucionais em "+table+". A conta foi preservada. Detalhe: "+error.message},500);
    if(rows?.length)return json({error:"A conta possui registros institucionais vinculados em "+table+". O histórico foi preservado e a exclusão definitiva foi bloqueada."},409);
   }
   const {error:deleteError}=await admin.auth.admin.deleteUser(userId);
   if(deleteError)return json({error:deleteError.message},400);
   const {error:roleDeleteError}=await admin.from("cep_user_roles").delete().eq("user_id",userId);
   if(roleDeleteError)return json({error:"A conta foi removida do Auth, mas houve falha ao limpar o perfil associado: "+roleDeleteError.message},500);
   const {data:verifyData,error:verifyError}=await admin.auth.admin.getUserById(userId);
   if(!verifyError&&verifyData?.user)return json({error:"A exclusão não foi confirmada pelo Auth."},409);
   return json({success:true,user_id:userId,message:"Conta excluída."});
  }
  return json({error:"Ação não reconhecida."},400);
 }catch(e){return json({error:e instanceof Error?e.message:"Erro interno."},500);}
});