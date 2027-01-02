/* Módulos operacionais relacionais do Portal de Pesquisa HDH */
(function(){
 const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const roles=['admin','coordination','secretary','member','rapporteur','manager'];
 const optionLabels={active:'Ativo',inactive:'Inativo',draft:'Rascunho',published:'Publicado',under_review:'Em análise',planned:'Planejada',called:'Convocada',held:'Realizada',minutes_pending:'Ata pendente',approved:'Aprovada',ordinary:'Ordinária',extraordinary:'Extraordinária',new:'Nova',in_discussion:'Em discussão',converted:'Convertida',archived:'Arquivada',true:'Sim',false:'Não'};
 const labels={workspaceProjects:'Pesquisas · ficha única',workspaceLines:'Linhas de pesquisa',workspaceProduction:'Produção científica',workspaceMeetings:'Reuniões e deliberações',workspaceIdeas:'Banco de ideias',workspaceAdmin:'Administração e auditoria'};
 const defs={
  workspaceLines:{table:'cep_research_lines',title:'Linhas de pesquisa',fields:[['name','Nome da linha','text',true],['description','Descrição','textarea'],['rationale','Justificativa','textarea'],['objectives','Objetivos','textarea'],['related_topics','Temas relacionados (separar por vírgula)','text'],['sectors','Setores envolvidos (separar por vírgula)','text'],['status','Situação','select',['active','inactive']]]},
  workspaceProduction:{table:'cep_productions',title:'Produção científica',fields:[['title','Título','text',true],['production_type','Tipo de produção','select',['Artigo científico','Trabalho em congresso','Resumo','Anais','Capítulo de livro','Livro','Dissertação','Tese','TCC','Relatório técnico','Produto técnico/tecnológico','Protocolo/material científico']],['authors','Autores (separar por vírgula)','text'],['journal_or_event','Revista ou evento','text'],['doi','DOI','text'],['issn','ISSN','text'],['isbn','ISBN','text'],['publication_date','Data de publicação','date'],['public_url','Link público','url'],['sector','Setor','text'],['institution','Instituição','text'],['status','Situação','select',['draft','published','under_review']]]},
  workspaceMeetings:{table:'cep_meetings',title:'Reuniões e deliberações',fields:[['title','Título da reunião','text',true],['meeting_type','Tipo','select',['ordinary','extraordinary']],['starts_at','Data e hora','datetime-local',true],['ends_at','Término','datetime-local'],['location','Local ou link','text'],['status','Situação','select',['planned','called','held','minutes_pending','approved']],['agenda','Pauta','textarea'],['minutes','Ata / registro','textarea']]},
  workspaceIdeas:{table:'cep_ideas',title:'Banco de ideias',fields:[['title','Título da ideia','text',true],['problem_statement','Problema ou oportunidade','textarea'],['proposed_question','Pergunta de pesquisa','textarea'],['sectors','Setores (separar por vírgula)','text'],['themes','Temas (separar por vírgula)','text'],['status','Situação','select',['new','in_discussion','converted','archived']]]}
 };
 function addShell(){
  const side=$('.sidebar'); if(side&&!$('#workspaceNav')){
   const group=document.createElement('div');group.id='workspaceNav';group.innerHTML='<div style="padding:18px 14px 6px;font-size:10px;font-weight:800;letter-spacing:.12em;color:#71869a">GESTÃO CIENTÍFICA</div>'+
   [['workspaceProjects','▤ Pesquisas · ficha única'],['workspaceLines','⌁ Linhas de pesquisa'],['workspaceProduction','▧ Produção científica'],['workspaceIdeas','✎ Banco de ideias'],['workspaceAdmin','⚙ Administração']].map(([id,t])=>'<button type="button" data-workspace="'+id+'" onclick="openWorkspace(\''+id+'\')" style="display:block;width:100%;text-align:left;padding:11px 16px;border:0;background:transparent;color:#29445d;cursor:pointer;border-radius:9px;font-size:13px">'+t+'</button>').join('');
   side.appendChild(group);
  }
  const adminMain=$('.admin-main');if(adminMain&&!$('#workspacePages'))adminMain.insertAdjacentHTML('beforeend','<div id="workspacePages" class="admin-content" style="display:none"><div id="workspaceBody"></div></div>');
 }
 function setPage(id,title){
  document.querySelectorAll('.admin-content').forEach(x=>x.classList.remove('active'));
  const p=$('#workspacePages');p.style.display='block';p.classList.add('active');
  document.querySelectorAll('.sidebar [data-tab],.sidebar [data-adv],.sidebar [data-workspace]').forEach(x=>x.classList.remove('active'));const selected=$('.sidebar [data-workspace="'+id+'"]');if(selected)selected.classList.add('active');
  const t=$('#adminTitle');if(t)t.textContent=title;
  const sub=$('#adminSubnav');if(sub){sub.style.display='none';sub.innerHTML=''}
  $('#workspaceBody').innerHTML='<div class="card"><p>Carregando dados institucionais...</p></div>';
 }
 function msg(t,err=false){const e=$('#workspaceMessage');if(e){e.textContent=t;e.style.color=err?'#b42318':'#26734d'}}
 async function rows(table,order='created_at'){
  const {data,error}=await sb.from(table).select('*').order(order,{ascending:false});
  if(error)throw error;return data||[];
 }
 function fieldHtml(f){
  const [key,label,type,extra]=f, req=extra===true?'required':'';
  if(type==='textarea')return '<label class="field" style="display:block;margin:10px 0">'+label+'<textarea id="wf_'+key+'" '+req+' rows="3" style="width:100%"></textarea></label>';
  if(type==='select')return '<label class="field" style="display:block;margin:10px 0">'+label+'<select id="wf_'+key+'" style="width:100%">'+extra.map(v=>'<option value="'+esc(v)+'">'+esc(optionLabels[v]||v)+'</option>').join('')+'</select></label>';
  return '<label class="field" style="display:block;margin:10px 0">'+label+'<input id="wf_'+key+'" type="'+type+'" '+req+' style="width:100%"></label>';
 }
 function formHtml(def){return '<form id="workspaceForm" class="card" style="margin:16px 0"><h3>Novo registro</h3><div class="grid grid-2">'+def.fields.map(fieldHtml).join('')+'</div><div style="display:flex;gap:8px;margin-top:12px"><button class="btn btn-primary" type="submit">Salvar registro</button><button class="btn btn-outline" type="reset">Limpar</button></div><div id="workspaceMessage" class="message"></div></form>'}
 function valOf(f){const [k,,type]=f;let v=$('#wf_'+k)?.value??'';if(type==='datetime-local'&&v)v=new Date(v).toISOString();if(k==='published')v=v==='true';if(['related_topics','sectors','authors','themes'].includes(k))v=v.split(',').map(x=>x.trim()).filter(Boolean);if(k==='authors')v=v.map(name=>({name}));return v||null}
 async function renderLines(){
  const id='workspaceLines',d=defs[id];setPage(id,d.title);
  const labelFor=k=>String(k).replace(/_/g,' ').replace(/\\b\\w/g,c=>c.toUpperCase());
  const displayValue=v=>{
   if(v===null||v===undefined||v==='')return '—';
   if(Array.isArray(v))return v.map(x=>typeof x==='object'?JSON.stringify(x):String(x)).join(', ');
   if(typeof v==='object')return JSON.stringify(v,null,2);
   if(typeof v==='boolean')return v?'Sim':'Não';
   return String(v);
  };
  try{
   const data=await rows(d.table,'name');
   const cards=data.map((r,index)=>{
    const all=Object.entries(r).map(([k,v])=>'<div style="padding:9px 0;border-bottom:1px solid #e8edf2"><strong>'+esc(labelFor(k))+'</strong><div style="white-space:pre-wrap;overflow-wrap:anywhere;margin-top:4px">'+esc(displayValue(v))+'</div></div>').join('');
    const summary=[r.name,r.description,r.objectives].filter(Boolean).map(esc).join(' · ');
    const searchable=Object.entries(r).map(([k,v])=>k+' '+(typeof v==='object'?JSON.stringify(v):String(v??''))).join(' ').toLocaleLowerCase('pt-BR');
    return '<article class="card line-record" data-line-search="'+esc(searchable)+'" style="margin:12px 0"><div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap"><div><h3 style="margin:0 0 6px">'+esc(r.name||'Linha sem nome')+'</h3><p style="margin:0;color:#61758a">'+(summary||'Sem descrição cadastrada')+'</p></div><span class="badge">'+esc(optionLabels[r.status]||r.status||'Sem situação')+'</span></div><details style="margin-top:14px"><summary style="cursor:pointer;font-weight:700;color:#315a78">Ver todas as informações cadastradas</summary><div style="margin-top:10px">'+all+'</div></details></article>';
   }).join('');
   $('#workspaceBody').innerHTML='<h2 class="section-title">Linhas de pesquisa</h2><p class="section-subtitle">Cadastro e consulta centralizados. A busca considera todos os campos e valores registrados em cada linha.</p>'+formHtml(d)+'<section class="card" style="margin-top:18px"><label class="field" for="lineSearch"><strong>Buscar linhas de pesquisa</strong><input id="lineSearch" type="search" placeholder="Pesquise por nome, descrição, objetivo, tema, setor, situação ou qualquer informação cadastrada..." style="width:100%;margin-top:8px"></label><p id="lineSearchCount" class="muted" aria-live="polite">'+data.length+' linha(s) cadastrada(s)</p><div id="lineRecords">'+(cards||'<p>Nenhuma linha de pesquisa cadastrada.</p>')+'</div></section>';
   const search=$('#lineSearch'),list=$('#lineRecords'),count=$('#lineSearchCount');
   search.addEventListener('input',()=>{
    const q=search.value.trim().toLocaleLowerCase('pt-BR');let visible=0;
    list.querySelectorAll('.line-record').forEach(card=>{const show=!q||(card.dataset.lineSearch||'').includes(q);card.style.display=show?'':'none';if(show)visible++});
    count.textContent=visible+' de '+data.length+' linha(s) encontrada(s)';
   });
   $('#workspaceForm').addEventListener('submit',async e=>{e.preventDefault();const payload={};d.fields.forEach(f=>{const v=valOf(f);if(['related_topics','sectors'].includes(f[0]))payload[f[0]]=String(v||'').split(',').map(x=>x.trim()).filter(Boolean);else payload[f[0]]=v});const {error}=await sb.from(d.table).insert(payload);if(error){msg('Não foi possível salvar: '+error.message,true);return}msg('Linha de pesquisa cadastrada com sucesso.');renderLines()});
  }catch(e){$('#workspaceBody').innerHTML='<div class="card"><h3>Não foi possível carregar Linhas de pesquisa</h3><p>'+esc(e.message)+'</p></div>'}
 }
 async function renderGeneric(id){
  const d=defs[id];setPage(id,d.title);
  try{
   const data=await rows(d.table);
   const heads=d.fields.slice(0,5).map(f=>'<th>'+f[1]+'</th>').join('');
   const body=data.map(r=>'<tr>'+d.fields.slice(0,5).map(f=>'<td>'+esc(Array.isArray(r[f[0]])?r[f[0]].join(', '):r[f[0]]??'—')+'</td>').join('')+'</tr>').join('');
   $('#workspaceBody').innerHTML='<h2 class="section-title">'+d.title+'</h2><p class="section-subtitle">Cadastro estruturado e integrado ao banco institucional.</p>'+formHtml(d)+'<div class="card"><h3>Registros cadastrados · '+data.length+'</h3><div class="table-wrap"><table><thead><tr>'+heads+'</tr></thead><tbody>'+body+'</tbody></table></div></div>';
   $('#workspaceForm').addEventListener('submit',async e=>{e.preventDefault();const payload={};d.fields.forEach(f=>{const v=valOf(f);if(['related_topics','sectors','themes'].includes(f[0])&&['workspaceLines','workspaceIdeas'].includes(id))payload[f[0]]=String(v||'').split(',').map(x=>x.trim()).filter(Boolean);else payload[f[0]]=v});if(id==='workspaceProduction'){payload.created_by=currentAdmin.id;payload.authors=String(payload.authors||'').split(',').map(x=>x.trim()).filter(Boolean).map(name=>({name}))}if(id==='workspaceIdeas')payload.submitted_by=currentAdmin.id;if(id==='workspaceMeetings')payload.created_by=currentAdmin.id;
    const {error}=await sb.from(d.table).insert(payload);if(error){msg('Não foi possível salvar: '+error.message,true);return}msg('Registro salvo com sucesso.');renderGeneric(id);
   });
  }catch(e){$('#workspaceBody').innerHTML='<div class="card"><h3>Não foi possível carregar '+d.title+'</h3><p>'+esc(e.message)+'</p></div>'}
 }
 async function renderProjects(){
  setPage('workspaceProjects','Pesquisas · ficha única');
  try{
   const [projects,lines,people]=await Promise.all([rows('cep_research_projects','created_at'),rows('cep_research_lines','name'),rows('cep_researchers','full_name')]);
   const options=lines.map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');
   $('#workspaceBody').innerHTML='<h2 class="section-title">Pesquisas · ficha única</h2><p class="section-subtitle">Registro central do projeto. Documentos, tramitação ética externa, autorização institucional, acompanhamento e encerramento ficam vinculados a este cadastro.</p>'+
   '<form id="projectCreate" class="card"><h3>Cadastrar pesquisa</h3><div class="grid grid-2"><label class="field">Título completo *<input id="p_title" required></label><label class="field">Pesquisador responsável<select id="p_res"><option value="">Selecione</option>'+people.map(p=>'<option value="'+p.id+'">'+esc(p.full_name)+'</option>').join('')+'</select></label><label class="field">Linha de pesquisa<select id="p_line"><option value="">Sem linha definida</option>'+options+'</select></label><label class="field">Tipo de estudo<input id="p_type"></label><label class="field">Área temática<input id="p_area"></label><label class="field">Setores envolvidos<input id="p_sectors" placeholder="Separar por vírgula"></label><label class="field">Instituição proponente<input id="p_inst"></label><label class="field">Protocolo Plataforma Brasil<input id="p_pb"></label><label class="field">CEP responsável<input id="p_cep"></label><label class="field">Início previsto<input id="p_start" type="date"></label><label class="field">Término previsto<input id="p_end" type="date"></label><label class="field">Financiamento<input id="p_fund"></label><label class="field">Orçamento previsto (R$)<input id="p_budget" type="number" min="0" step="0.01"></label><label class="field">Desenho do estudo<input id="p_design"></label><label class="field">População participante<input id="p_population"></label><label class="field">Instituições coparticipantes<input id="p_copart" placeholder="Separar por vírgula"></label><label class="field">Divulgação pública<select id="p_visibility"><option value="private">Restrita</option><option value="public_summary">Resumo público autorizado</option></select></label><label class="field">Comprovante de autorização para divulgação<input id="p_public_proof" type="file" accept=".pdf,.jpg,.jpeg,.png"></label><label class="field" style="grid-column:1/-1">Introdução<textarea id="p_intro" rows="3"></textarea></label><label class="field" style="grid-column:1/-1">Justificativa<textarea id="p_justification" rows="3"></textarea></label><label class="field" style="grid-column:1/-1">Resumo<textarea id="p_summary" rows="3"></textarea></label><label class="field" style="grid-column:1/-1">Objetivos<textarea id="p_objectives" rows="3"></textarea></label><label class="field" style="grid-column:1/-1">Objetivos específicos<textarea id="p_specific" rows="3"></textarea></label><label class="field" style="grid-column:1/-1">Metodologia<textarea id="p_method" rows="4"></textarea></label></div><button class="btn btn-primary" style="margin-top:14px">Criar ficha da pesquisa</button></form>'+
   '<div class="card"><h3>Pesquisas cadastradas · '+projects.length+'</h3><div class="table-wrap"><table><thead><tr><th>Título</th><th>Protocolo</th><th>Ética externa</th><th>Autorização HDH</th><th>Execução</th><th>Abrir</th></tr></thead><tbody>'+projects.map(p=>'<tr><td>'+esc(p.title)+'</td><td>'+esc(p.protocol||'—')+'</td><td>'+esc(p.ethics_status)+'</td><td>'+esc(p.institutional_status)+'</td><td>'+esc(p.execution_status)+'</td><td><button class="btn btn-outline btn-small" onclick="openProjectRecord(\''+p.id+'\')">Abrir ficha</button></td></tr>').join('')+'</tbody></table></div></div>';
   $('#projectCreate').addEventListener('submit',async e=>{e.preventDefault();const payload={title:$('#p_title').value.trim(),responsible_researcher_id:$('#p_res').value||null,research_line_id:$('#p_line').value||null,research_type:$('#p_type').value, thematic_area:$('#p_area').value,sectors:$('#p_sectors').value.split(',').map(x=>x.trim()).filter(Boolean),proposing_institution:$('#p_inst').value,platform_brasil_number:$('#p_pb').value,external_cep:$('#p_cep').value,planned_start:$('#p_start').value||null,planned_end:$('#p_end').value||null,funding_source:$('#p_fund').value,budget:$('#p_budget').value?Number($('#p_budget').value):null,study_design:$('#p_design').value,participant_population:$('#p_population').value,coparticipating_institutions:$('#p_copart').value.split(',').map(x=>x.trim()).filter(Boolean),visibility:'private',introduction:$('#p_intro').value,justification:$('#p_justification').value,summary:$('#p_summary').value,general_objectives:$('#p_objectives').value,specific_objectives:$('#p_specific').value,methodology:$('#p_method').value,owner_user_id:currentAdmin.id};
    const publicChoice=$('#p_visibility').value,proof=$('#p_public_proof').files[0];if(publicChoice==='public_summary'&&!proof){msg('Anexe o comprovante de autorização para divulgação pública.',true);return}const {data,error}=await sb.from('cep_research_projects').insert(payload).select().single();if(error){msg('Erro ao criar ficha: '+error.message,true);return}if(publicChoice==='public_summary'){const path=data.id+'/public-disclosure/'+Date.now()+'_'+proof.name.replace(/[^\\w.-]/g,'_');const up=await sb.storage.from('cep-private-documents').upload(path,proof,{upsert:false});if(up.error){msg('Pesquisa criada como restrita; falha ao enviar autorização: '+up.error.message,true);renderProjects();return}const pub=await sb.from('cep_research_projects').update({visibility:'public_summary',public_disclosure_document_path:path}).eq('id',data.id);if(pub.error){msg('Pesquisa criada como restrita; não foi possível registrar a autorização: '+pub.error.message,true);renderProjects();return}}renderProjects();
   });
  }catch(e){$('#workspaceBody').innerHTML='<div class="card"><h3>Erro ao carregar pesquisas</h3><p>'+esc(e.message)+'</p></div>'}
 }
 window.openProjectRecord=async function(id){
  const body=$('#workspaceBody');try{
   const [{data:p,error},{data:docs},{data:auths},{data:reviews},{data:updates},{data:milestones}]=await Promise.all([
    sb.from('cep_research_projects').select('*').eq('id',id).single(),
    sb.from('cep_project_documents').select('*').eq('project_id',id).order('uploaded_at',{ascending:false}),
    sb.from('cep_institutional_authorizations').select('*').eq('project_id',id).order('requested_at',{ascending:false}),
    sb.from('cep_external_reviews').select('*').eq('project_id',id).order('created_at',{ascending:false}),
    sb.from('cep_project_updates').select('*').eq('project_id',id).order('created_at',{ascending:false}),
    sb.from('cep_project_milestones').select('*').eq('project_id',id).order('due_date')
   ]);if(error)throw error;
   body.innerHTML='<button class="btn btn-outline btn-small" onclick="openWorkspace(\'workspaceProjects\')">← Voltar às pesquisas</button><h2 class="section-title">'+esc(p.title)+'</h2><p class="section-subtitle">Ficha permanente · '+esc(p.protocol||p.id)+'</p><div class="grid grid-3"><div class="card"><small>Tramitação ética externa</small><h3>'+esc(p.ethics_status)+'</h3></div><div class="card"><small>Autorização institucional HDH</small><h3>'+esc(p.institutional_status)+'</h3></div><div class="card"><small>Execução</small><h3>'+esc(p.execution_status)+'</h3></div></div>'+
   '<div class="grid grid-2"><section class="card"><h3>Documentos e versões</h3><form id="docUpload"><label class="field">Tipo documental<input id="docType" required></label><label class="field">Arquivo<input id="docFile" type="file" required></label><button class="btn btn-primary">Enviar documento</button></form><div>'+docs.map(d=>'<p>'+esc(d.document_type)+' · v'+d.version+' · '+esc(d.status)+' <button type="button" class="btn btn-outline btn-small" onclick="openProjectDocument('+JSON.stringify(d.storage_path).replace(/'/g,'&#39;')+')">Visualizar arquivo</button></p>').join('')+'</div></section>'+
   '<section class="card"><h3>Tramitação ética externa</h3><form id="externalForm"><label class="field">Número Plataforma Brasil<input id="extNumber" value="'+esc(p.platform_brasil_number||'')+'"></label><label class="field">CEP responsável<input id="extCep" value="'+esc(p.external_cep||'')+'"></label><label class="field">Situação<input id="extStatus" value="'+esc(p.ethics_status)+'"></label><label class="field">Parecer / observações<textarea id="extNotes"></textarea></label><button class="btn btn-primary">Registrar tramitação</button></form><p>Registros: '+reviews.length+'</p></section>'+
   '<section class="card"><h3>Autorização institucional HDH</h3><form id="authForm"><label class="field">Setor<input id="authSector"></label><label class="field">Gestor responsável<input id="authManager"></label><label class="field">Situação<select id="authStatus"><option value="requested">Solicitada</option><option value="in_analysis">Em análise</option><option value="adjustments">Ajustes</option><option value="authorized">Autorizada</option><option value="denied">Indeferida</option></select></label><label class="field">Parecer / justificativa<textarea id="authOpinion"></textarea></label><button class="btn btn-primary">Registrar autorização</button></form><p>Registros: '+auths.length+'</p></section>'+
   '<section class="card"><h3>Acompanhamento e cronograma</h3><form id="milestoneForm"><label class="field">Etapa / marco<input id="mileTitle" required></label><label class="field">Prazo<input id="mileDate" type="date"></label><label class="field">Descrição<textarea id="mileDesc"></textarea></label><button class="btn btn-primary">Adicionar marco</button></form><div>'+milestones.map(m=>'<p>'+esc(m.title)+' · '+esc(m.status)+' · '+esc(m.due_date||'Sem prazo')+'</p>').join('')+'</div><p>Atualizações registradas: '+updates.length+'</p></section></div>';
   $('#docUpload').onsubmit=async e=>{e.preventDefault();const file=$('#docFile').files[0];const path=id+'/'+Date.now()+'_'+file.name.replace(/[^\\w.-]/g,'_');const up=await sb.storage.from('cep-private-documents').upload(path,file,{upsert:false});if(up.error){msg(up.error.message,true);return}const previous=docs.filter(x=>x.document_type===$('#docType').value).sort((a,b)=>b.version-a.version)[0];const old=previous?.version||0;const ins=await sb.from('cep_project_documents').insert({project_id:id,document_type:$('#docType').value,title:file.name,storage_path:path,version:old+1,supersedes_id:previous?.id||null,uploaded_by:currentAdmin.id});if(ins.error){msg(ins.error.message,true);return}if(previous){const supersede=await sb.from('cep_project_documents').update({status:'superseded'}).eq('id',previous.id);if(supersede.error){msg('Documento salvo, mas a versão anterior não foi marcada como substituída: '+supersede.error.message,true);return}}openProjectRecord(id)};
   $('#externalForm').onsubmit=async e=>{e.preventDefault();const patch=await sb.from('cep_research_projects').update({platform_brasil_number:$('#extNumber').value,external_cep:$('#extCep').value,ethics_status:$('#extStatus').value}).eq('id',id);if(patch.error){msg(patch.error.message,true);return}const ins=await sb.from('cep_external_reviews').insert({project_id:id,platform_protocol:$('#extNumber').value,responsible_cep:$('#extCep').value,status:$('#extStatus').value,notes:$('#extNotes').value,created_by:currentAdmin.id});if(ins.error){msg(ins.error.message,true);return}openProjectRecord(id)};
   $('#authForm').onsubmit=async e=>{e.preventDefault();const status=$('#authStatus').value;const ins=await sb.from('cep_institutional_authorizations').insert({project_id:id,sector:$('#authSector').value,responsible_manager:$('#authManager').value,status,technical_opinion:$('#authOpinion').value,created_by:currentAdmin.id,decided_by:['authorized','denied'].includes(status)?currentAdmin.id:null,decided_at:['authorized','denied'].includes(status)?new Date().toISOString():null});if(ins.error){msg(ins.error.message,true);return}const upd=await sb.from('cep_research_projects').update({institutional_status:status}).eq('id',id);if(upd.error){msg(upd.error.message,true);return}openProjectRecord(id)};
   $('#milestoneForm').onsubmit=async e=>{e.preventDefault();const ins=await sb.from('cep_project_milestones').insert({project_id:id,title:$('#mileTitle').value,due_date:$('#mileDate').value||null,description:$('#mileDesc').value,responsible_user_id:currentAdmin.id});if(ins.error){msg(ins.error.message,true);return}openProjectRecord(id)};
  }catch(e){body.innerHTML='<div class="card">Erro ao abrir ficha: '+esc(e.message)+'</div>'}
 };
 async function renderAdmin(){
  setPage('workspaceAdmin','Administração e auditoria');
  const {data:members,error}=await sb.from('cep_committee_members').select('*').order('full_name');
  const {data:logs}=await sb.from('cep_audit_log').select('*').order('created_at',{ascending:false}).limit(50);
  $('#workspaceBody').innerHTML='<h2 class="section-title">Administração institucional</h2><p class="section-subtitle">Composição, mandatos, perfis de acesso e rastreabilidade.</p><div class="grid grid-2"><form id="memberForm" class="card"><h3>Composição da Comissão</h3><label class="field">Nome completo<input id="mName" required></label><label class="field">E-mail<input id="mEmail" type="email"></label><label class="field">Função na Comissão<input id="mRole" required></label><label class="field">Início do mandato<input id="mStart" type="date"></label><label class="field">Fim do mandato<input id="mEnd" type="date"></label><button class="btn btn-primary">Cadastrar membro</button></form><div class="card"><h3>Membros cadastrados</h3>'+(!members?.length?'Nenhum membro cadastrado.':members.map(m=>'<p><b>'+esc(m.full_name)+'</b> · '+esc(m.role)+' · '+esc(m.status)+'</p>').join(''))+'</div></div><div class="card"><h3>Auditoria recente</h3>'+((logs||[]).map(l=>'<p>'+esc(l.created_at)+' · '+esc(l.action)+' · '+esc(l.table_name)+' · '+esc(l.record_id)+'</p>').join('')||'Nenhuma ação registrada ainda.')+'</div>';
  $('#memberForm').onsubmit=async e=>{e.preventDefault();const r=await sb.from('cep_committee_members').insert({full_name:$('#mName').value,email:$('#mEmail').value,role:$('#mRole').value,term_start:$('#mStart').value||null,term_end:$('#mEnd').value||null});if(r.error){msg(r.error.message,true);return}renderAdmin()};
 }
 window.openWorkspace=async function(id){
  if(!currentAdmin||!roles.includes(currentAdmin.app_metadata?.cep_role)){alert('Acesso restrito a perfis autorizados.');return}
  addShell();
  if(id==='workspaceProjects')return renderProjects();
  if(id==='workspaceLines')return renderLines();
  if(id==='workspaceAdmin')return renderAdmin();
  if(!defs[id])return;
  return renderGeneric(id);
 };
 const old=window.showAdmin;
 if(typeof old==='function')window.showAdmin=function(id,b){$('#workspacePages')?.classList.remove('active');if($('#workspacePages'))$('#workspacePages').style.display='none';document.querySelectorAll('.sidebar [data-adv],.sidebar [data-workspace]').forEach(x=>x.classList.remove('active'));old(id,b)};
 document.addEventListener('DOMContentLoaded',addShell);
 const observer=new MutationObserver(()=>{if($('#admin')?.classList.contains('active'))addShell()});
 observer.observe(document.documentElement,{childList:true,subtree:true});
})();