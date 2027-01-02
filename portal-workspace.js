/* Módulos operacionais relacionais do Portal de Pesquisa HDH */
(function(){
 const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const roles=['admin','coordination','secretary','member','rapporteur','manager'];
 const optionLabels={active:'Ativo',inactive:'Inativo',draft:'Rascunho',published:'Publicado',under_review:'Em análise',planned:'Planejada',called:'Convocada',held:'Realizada',minutes_pending:'Ata pendente',approved:'Aprovada',ordinary:'Ordinária',extraordinary:'Extraordinária',new:'Nova',in_discussion:'Em discussão',converted:'Convertida',archived:'Arquivada',true:'Sim',false:'Não'};
 const labels={workspaceProjects:'Pesquisas · ficha única',workspaceLines:'Linhas de pesquisa',workspaceProduction:'Produção científica',workspaceMeetings:'Reuniões e deliberações',workspaceIdeas:'Banco de ideias',workspaceAdmin:'Administração e auditoria'};
 const defs={
  workspaceLines:{table:'cep_research_lines',title:'Linhas de pesquisa',fields:[['name','Nome da linha','text',true],['area','Área','text',true],['concentration_area','Área de concentração da pesquisa','text',true],['description','Descrição','textarea'],['rationale','Justificativa','textarea'],['objectives','Objetivos','textarea'],['related_topics','Temas relacionados (separar por vírgula)','text'],['sectors','Setores envolvidos (separar por vírgula)','text'],['status','Situação','select',['active','inactive']]]},
  workspaceProduction:{table:'cep_productions',title:'Produção científica',fields:[['title','Título','text',true],['production_type','Tipo de produção','select',['Artigo científico','Trabalho em congresso','Resumo','Anais','Capítulo de livro','Livro','Dissertação','Tese','TCC','Relatório técnico','Produto técnico/tecnológico','Protocolo/material científico']],['authors','Autores (separar por vírgula)','text'],['journal_or_event','Revista ou evento','text'],['doi','DOI','text'],['issn','ISSN','text'],['isbn','ISBN','text'],['publication_date','Data de publicação','date'],['public_url','Link público','url'],['sector','Setor','text'],['institution','Instituição','text'],['status','Situação','select',['draft','published','under_review']]]},
  workspaceMeetings:{table:'cep_meetings',title:'Reuniões e deliberações',fields:[['title','Título da reunião','text',true],['meeting_type','Tipo','select',['ordinary','extraordinary']],['starts_at','Data e hora','datetime-local',true],['ends_at','Término','datetime-local'],['location','Local ou link','text'],['status','Situação','select',['planned','called','held','minutes_pending','approved']],['agenda','Pauta','textarea'],['minutes','Ata / registro','textarea']]},
  workspaceIdeas:{table:'cep_ideas',title:'Banco de ideias',fields:[['title','Título da ideia','text',true],['problem_statement','Problema ou oportunidade','textarea'],['proposed_question','Pergunta de pesquisa','textarea'],['sectors','Setores (separar por vírgula)','text'],['themes','Temas (separar por vírgula)','text'],['status','Situação','select',['new','in_discussion','converted','archived']]]}
 };
 function addShell(){
  const side=$('.sidebar'); if(side&&!$('#workspaceNav')){
   const group=document.createElement('div');group.id='workspaceNav';group.innerHTML='<div style="padding:18px 14px 6px;font-size:10px;font-weight:800;letter-spacing:.12em;color:#71869a">GESTÃO CIENTÍFICA</div>'+
   [['workspaceProjects','▤ Cadastro de pesquisas'],['workspaceResearchers','♙ Pesquisadores'],['workspaceLines','⌁ Linhas de pesquisa'],['workspaceAnalysis','☑ Análise documental'],['workspaceTeam','♧ Equipe e vínculos'],['workspaceMonthlyTracking','◷ Gestão e acompanhamento das pesquisas'],['workspaceProduction','▧ Produção científica'],['workspaceMeetings','▣ Reuniões e deliberações'],['workspaceIdeas','✎ Banco de ideias'],['workspaceCommittee','♧ Composição da Comissão'],['workspaceAdmin','⚙ Auditoria institucional'],['workspacePublic','▤ Conteúdo do portal'],['workspaceUsers','♙ Usuários e acessos'],['workspaceNotifications','♧ Notificações'],['workspaceMessages','✉ Caixa de mensagens']].map(([id,t])=>'<button type="button" data-workspace="'+id+'" onclick="openWorkspace(\''+id+'\')" style="display:block;width:100%;text-align:left;padding:11px 16px;border:0;background:transparent;color:#29445d;cursor:pointer;border-radius:9px;font-size:13px">'+t+'</button>').join('');
   side.appendChild(group);
  }
  const legacyNav=$('#advNav');if(legacyNav){['advResearchers','advReviews','advTeam','advFollow','advMeetings'].forEach(id=>{const el=legacyNav.querySelector('[data-adv="'+id+'"]');if(el)el.style.display='none'})}
  document.querySelectorAll('.sidebar [data-tab]:not([data-tab="dashboard"]),.sidebar [data-workspace="workspaceResearchCatalog"]').forEach(el=>el.style.display='none');const oldControlNav=$('#advNav');if(oldControlNav)oldControlNav.remove();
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
  const labelFor=k=>String(k).replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
  const displayValue=v=>{
   if(v===null||v===undefined||v==='')return '—';
   if(Array.isArray(v))return v.map(x=>typeof x==='object'?JSON.stringify(x):String(x)).join(', ');
   if(typeof v==='object')return JSON.stringify(v,null,2);
   if(typeof v==='boolean')return v?'Sim':'Não';
   return String(v);
  };
  try{
   const data=(await rows(d.table,'name')).sort((a,b)=>String(a.area||'Área não informada').localeCompare(String(b.area||'Área não informada'),'pt-BR',{sensitivity:'base'})||String(a.name||'').localeCompare(String(b.name||''),'pt-BR',{sensitivity:'base'}));
   const groups=[...new Set(data.map(r=>String(r.area||'Área não informada').trim()||'Área não informada'))];
   const cards=groups.map(area=>{const items=data.filter(r=>(String(r.area||'Área não informada').trim()||'Área não informada')===area);return '<section class="line-area-group" data-line-area-group="'+esc(area.toLocaleLowerCase('pt-BR'))+'" style="margin:18px 0"><h3 style="padding:10px 12px;border-left:4px solid #7895a9;background:#f3f6f8;border-radius:6px">'+esc(area)+' <small style="font-weight:500;color:#61758a">('+items.length+')</small></h3>'+items.map((r,index)=>{
    const all=Object.entries(r).map(([k,v])=>'<div style="padding:9px 0;border-bottom:1px solid #e8edf2"><strong>'+esc(labelFor(k))+'</strong><div style="white-space:pre-wrap;overflow-wrap:anywhere;margin-top:4px">'+esc(displayValue(v))+'</div></div>').join('');
    const summary=[r.name,r.description,r.objectives].filter(Boolean).map(esc).join(' · ');
    const searchable=Object.entries(r).map(([k,v])=>k+' '+(typeof v==='object'?JSON.stringify(v):String(v??''))).join(' ').toLocaleLowerCase('pt-BR');
    return '<article class="card line-record" data-line-search="'+esc(searchable)+'" style="margin:12px 0"><div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap"><div><h3 style="margin:0 0 6px">'+esc(r.name||'Linha sem nome')+'</h3><p style="margin:0;color:#61758a">'+(summary||'Sem descrição cadastrada')+'</p></div><span class="badge">'+esc(optionLabels[r.status]||r.status||'Sem situação')+'</span></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button type="button" class="btn btn-outline btn-small" onclick="editWorkspaceLine('+JSON.stringify(r.id)+')">Editar linha</button></div><div style="margin-top:10px">'+all+'</div></article>';
   }).join('')+'</section>'}).join('');
   $('#workspaceBody').innerHTML='<h2 class="section-title">Linhas de pesquisa</h2><p class="section-subtitle">Cadastro e consulta centralizados. A busca considera todos os campos e valores registrados em cada linha.</p>'+formHtml(d)+'<section class="card" style="margin-top:18px"><label class="field" for="lineSearch"><strong>Buscar linhas de pesquisa</strong><input id="lineSearch" type="search" placeholder="Pesquise por nome, descrição, objetivo, tema, setor, situação ou qualquer informação cadastrada..." style="width:100%;margin-top:8px"></label><p id="lineSearchCount" class="muted" aria-live="polite">'+data.length+' linha(s) cadastrada(s)</p><div id="lineRecords">'+(cards||'<p>Nenhuma linha de pesquisa cadastrada.</p>')+'</div></section>';
   window.editWorkspaceLine=async recordId=>{const row=data.find(x=>x.id===recordId);if(!row)return;const patch={};for(const [key,label] of [['name','Nome da linha'],['area','Área'],['concentration_area','Área de concentração'],['description','Descrição'],['rationale','Justificativa'],['objectives','Objetivos'],['related_topics','Temas relacionados (separados por vírgula)'],['sectors','Setores envolvidos (separados por vírgula)']]){const value=prompt(label,String(Array.isArray(row[key])?row[key].join(', '):row[key]??''));if(value===null)return;patch[key]=['related_topics','sectors'].includes(key)?value.split(',').map(x=>x.trim()).filter(Boolean):value.trim()||null}const status=prompt('Situação (active ou inactive)',row.status||'active');if(status===null)return;if(!['active','inactive'].includes(status.trim())){msg('Situação inválida. Use active ou inactive.',true);return}patch.status=status.trim();patch.updated_at=new Date().toISOString();if(!patch.name||!patch.area||!patch.concentration_area){msg('Nome, área e área de concentração são obrigatórios.',true);return}const saved=await sb.from('cep_research_lines').update(patch).eq('id',recordId);if(saved.error){msg('Não foi possível atualizar a linha: '+saved.error.message,true);return}msg('Linha de pesquisa atualizada; a publicação pública foi sincronizada.');renderLines()};
   const search=$('#lineSearch'),list=$('#lineRecords'),count=$('#lineSearchCount');
   search.addEventListener('input',()=>{
    const q=search.value.trim().toLocaleLowerCase('pt-BR');let visible=0;
    list.querySelectorAll('.line-record').forEach(card=>{const show=!q||(card.dataset.lineSearch||'').includes(q);card.style.display=show?'':'none';if(show)visible++});
    list.querySelectorAll('.line-area-group').forEach(group=>{group.style.display=group.querySelector('.line-record:not([style*="display: none"])')?'':'none'});
    count.textContent=visible+' de '+data.length+' linha(s) encontrada(s)';
   });
   $('#workspaceForm').addEventListener('submit',async e=>{e.preventDefault();const payload={};d.fields.forEach(f=>{const v=valOf(f);if(['related_topics','sectors'].includes(f[0]))payload[f[0]]=String(v||'').split(',').map(x=>x.trim()).filter(Boolean);else payload[f[0]]=v});const {error}=await sb.from(d.table).insert(payload);if(error){msg('Não foi possível salvar: '+error.message,true);return}msg('Linha de pesquisa cadastrada com sucesso.');renderLines()});
  }catch(e){$('#workspaceBody').innerHTML='<div class="card"><h3>Não foi possível carregar Linhas de pesquisa</h3><p>'+esc(e.message)+'</p></div>'}
 }
 async function renderGeneric(id){
  const d=defs[id];setPage(id,d.title);
  try{
   const data=await rows(d.table);
   const heads=d.fields.slice(0,5).map(f=>'<th>'+f[1]+'</th>').join('')+(id==='workspaceProduction'?'<th>Publicação e ações</th>':'');
   const body=data.map(r=>'<tr>'+d.fields.slice(0,5).map(f=>'<td>'+esc(Array.isArray(r[f[0]])?r[f[0]].map(x=>typeof x==='object'?x.name||'':x).join(', '):r[f[0]]??'—')+'</td>').join('')+(id==='workspaceProduction'?'<td>'+esc(optionLabels[r.status]||r.status||'Rascunho')+'<br><button type="button" class="btn btn-outline btn-small" onclick="editWorkspaceProduction('+JSON.stringify(r.id)+')">Editar</button> <button type="button" class="btn btn-outline btn-small" onclick="toggleWorkspaceProduction('+JSON.stringify(r.id)+','+JSON.stringify(r.status)+')">'+(r.status==='published'?'Despublicar':'Publicar')+'</button></td>':'')+'</tr>').join('');
   $('#workspaceBody').innerHTML='<h2 class="section-title">'+d.title+'</h2><p class="section-subtitle">'+(id==='workspaceProduction'?'Fonte única de cadastro e atualização da produção científica. A publicação na área pública é controlada neste módulo.':'Cadastro estruturado e integrado ao banco institucional.')+'</p>'+formHtml(d)+'<div class="card"><h3>Registros cadastrados · '+data.length+'</h3><div class="table-wrap"><table><thead><tr>'+heads+'</tr></thead><tbody>'+body+'</tbody></table></div></div>';
   if(id==='workspaceProduction'){
    window.editWorkspaceProduction=async recordId=>{const row=data.find(x=>x.id===recordId);if(!row)return;const patch={};for(const [key,label] of [['title','Título'],['production_type','Tipo de produção'],['journal_or_event','Revista / evento'],['doi','DOI'],['issn','ISSN'],['isbn','ISBN'],['publication_date','Data de publicação (AAAA-MM-DD)'],['public_url','Link público'],['sector','Setor'],['institution','Instituição']]){const value=prompt(label,String(row[key]??''));if(value===null)return;patch[key]=value.trim()||null}const authors=prompt('Autores (separados por vírgula)',(row.authors||[]).map(x=>typeof x==='object'?x.name||'':x).join(', '));if(authors===null)return;patch.authors=authors.split(',').map(x=>x.trim()).filter(Boolean).map(name=>({name}));patch.updated_at=new Date().toISOString();const saved=await sb.from('cep_productions').update(patch).eq('id',recordId);if(saved.error){msg('Não foi possível atualizar a produção: '+saved.error.message,true);return}msg('Produção científica atualizada.');renderGeneric('workspaceProduction')};
    window.toggleWorkspaceProduction=async(recordId,status)=>{const saved=await sb.from('cep_productions').update({status:status==='published'?'draft':'published',updated_at:new Date().toISOString()}).eq('id',recordId);if(saved.error){msg('Não foi possível alterar a publicação: '+saved.error.message,true);return}msg(status==='published'?'Produção despublicada.':'Produção publicada.');renderGeneric('workspaceProduction')};
   }
   $('#workspaceForm').addEventListener('submit',async e=>{e.preventDefault();const payload={};d.fields.forEach(f=>{const v=valOf(f);if(['related_topics','sectors','themes'].includes(f[0])&&['workspaceLines','workspaceIdeas'].includes(id))payload[f[0]]=String(v||'').split(',').map(x=>x.trim()).filter(Boolean);else payload[f[0]]=v});if(id==='workspaceProduction'){payload.created_by=currentAdmin.id;payload.authors=String(payload.authors||'').split(',').map(x=>x.trim()).filter(Boolean).map(name=>({name}))}if(id==='workspaceIdeas')payload.submitted_by=currentAdmin.id;if(id==='workspaceMeetings')payload.created_by=currentAdmin.id;
    const {error}=await sb.from(d.table).insert(payload);if(error){msg('Não foi possível salvar: '+error.message,true);return}msg('Registro salvo com sucesso.');renderGeneric(id);
   });
  }catch(e){$('#workspaceBody').innerHTML='<div class="card"><h3>Não foi possível carregar '+d.title+'</h3><p>'+esc(e.message)+'</p></div>'}
 }
 async function renderResearchCatalog(){
  setPage('workspaceResearchCatalog','Pesquisas cadastradas');
  try{
   const [projects,lines]=await Promise.all([rows('cep_research_projects','title'),rows('cep_research_lines','name')]);
   const lineNames=new Map(lines.map(line=>[line.id,line.name]));
   const sorted=projects.slice().sort((a,b)=>String(a.title||'').localeCompare(String(b.title||''),'pt-BR',{sensitivity:'base'}));
   const renderRows=list=>list.map(p=>'<tr data-research-item data-search="'+esc([p.title,p.protocol,p.ethics_status,p.institutional_status,p.execution_status,lineNames.get(p.research_line_id)||'Sem linha de pesquisa'].join(' ').toLocaleLowerCase('pt-BR'))+'"><td><strong>'+esc(p.title||'Pesquisa sem título')+'</strong></td><td>'+esc(p.protocol||'—')+'</td><td>'+esc(lineNames.get(p.research_line_id)||'Sem linha de pesquisa')+'</td><td>'+esc(optionLabels[p.ethics_status]||p.ethics_status||'—')+'</td><td>'+esc(optionLabels[p.institutional_status]||p.institutional_status||'—')+'</td><td><button type="button" class="btn btn-outline btn-small" onclick="openProjectRecord('+JSON.stringify(p.id)+')">Abrir ficha</button></td></tr>').join('');
   const groups=[...new Set(sorted.map(p=>p.research_line_id||'__none__'))].sort((a,b)=>String(a==='__none__'?'Sem linha de pesquisa':lines.find(x=>x.id===a)?.name||'').localeCompare(String(b==='__none__'?'Sem linha de pesquisa':lines.find(x=>x.id===b)?.name||''),'pt-BR',{sensitivity:'base'}));
   const grouped=groups.map(key=>{const items=sorted.filter(p=>(p.research_line_id||'__none__')===key);return '<section class="card research-line-group" style="margin:14px 0"><h3>'+esc(key==='__none__'?'Sem linha de pesquisa':lines.find(x=>x.id===key)?.name||'Linha não identificada')+' <small style="font-weight:500;color:#718296">('+items.length+')</small></h3><div class="table-wrap"><table><thead><tr><th>Pesquisa</th><th>Protocolo HDH</th><th>Linha de pesquisa</th><th>Tramitação ética</th><th>Autorização HDH</th><th>Ficha</th></tr></thead><tbody>'+renderRows(items)+'</tbody></table></div></section>'}).join('');
   $('#workspaceBody').innerHTML='<h2 class="section-title">Pesquisas cadastradas</h2><p class="section-subtitle">Consulta centralizada de todas as pesquisas registradas. A listagem é organizada alfabeticamente pelo título e pode ser agrupada por linha de pesquisa. Abra a ficha para consultar os dados e o acompanhamento de cada projeto.</p><section class="card"><div class="toolbar"><input id="researchCatalogSearch" type="search" placeholder="Buscar por título, protocolo ou situação..." aria-label="Buscar pesquisas"><select id="researchCatalogGrouping" aria-label="Organização da lista" style="padding:11px;border:1px solid #e3eaf0;border-radius:9px"><option value="alpha">Ordem alfabética</option><option value="line">Agrupar por linha de pesquisa</option></select></div><p id="researchCatalogCount" class="muted">'+projects.length+' pesquisa(s) cadastrada(s)</p><div id="researchCatalogList">'+(projects.length?'<div class="table-wrap" id="researchAlpha"><table><thead><tr><th>Pesquisa</th><th>Protocolo HDH</th><th>Linha de pesquisa</th><th>Tramitação ética</th><th>Autorização HDH</th><th>Ficha</th></tr></thead><tbody>'+renderRows(sorted)+'</tbody></table></div><div id="researchGrouped" style="display:none">'+grouped+'</div>':'<div class="empty">Nenhuma pesquisa cadastrada até o momento.</div>')+'</div></section>';
   const search=$('#researchCatalogSearch'),mode=$('#researchCatalogGrouping'),list=$('#researchCatalogList'),count=$('#researchCatalogCount');
   const apply=()=>{const q=search.value.trim().toLocaleLowerCase('pt-BR'),groupedMode=mode.value==='line',alpha=$('#researchAlpha'),groupsBox=$('#researchGrouped');if(alpha)alpha.style.display=groupedMode?'none':'';if(groupsBox)groupsBox.style.display=groupedMode?'':'none';let visible=0;list.querySelectorAll('[data-research-item]').forEach(row=>{const show=!q||(row.dataset.search||'').includes(q);row.style.display=show?'':'none';if(show)visible++});list.querySelectorAll('.research-line-group').forEach(group=>{group.style.display=group.querySelector('[data-research-item]:not([style*="display: none"])')?'':'none'});count.textContent=visible+' de '+projects.length+' pesquisa(s) encontrada(s)';};
   search.addEventListener('input',apply);mode.addEventListener('change',apply);
  }catch(e){$('#workspaceBody').innerHTML='<div class="card"><h3>Não foi possível carregar as pesquisas cadastradas</h3><p>'+esc(e.message)+'</p></div>'}
 }
 async function renderProjects(){
  setPage('workspaceProjects','Pesquisas · ficha única');
  try{
   const [projects,lines,people]=await Promise.all([rows('cep_research_projects','created_at'),rows('cep_research_lines','name'),rows('cep_researchers','full_name')]);
   const options=lines.map(x=>'<option value="'+x.id+'">'+esc(x.name)+'</option>').join('');
   $('#workspaceBody').innerHTML='<h2 class="section-title">Pesquisas · ficha única</h2><p class="section-subtitle">Registro central do projeto. Documentos, tramitação ética externa, autorização institucional, acompanhamento e encerramento ficam vinculados a este cadastro.</p>'+
   '<form id="projectCreate" class="card"><h3>Cadastrar pesquisa</h3><p class="section-subtitle">O protocolo institucional HDH será gerado automaticamente ao salvar a pesquisa. O número da Plataforma Brasil permanece como identificador externo, em campo separado.</p><div class="grid grid-2"><label class="field">Título completo *<input id="p_title" required></label><label class="field">Pesquisador responsável<select id="p_res"><option value="">Selecione</option>'+people.map(p=>'<option value="'+p.id+'">'+esc(p.full_name)+'</option>').join('')+'</select></label><label class="field">Linha de pesquisa<select id="p_line"><option value="">Sem linha definida</option>'+options+'</select></label><label class="field">Tipo de estudo<input id="p_type"></label><label class="field">Área temática<input id="p_area"></label><label class="field">Setores envolvidos<input id="p_sectors" placeholder="Separar por vírgula"></label><label class="field">Instituição proponente<input id="p_inst"></label><label class="field">Protocolo Plataforma Brasil<input id="p_pb"></label><label class="field">CEP responsável<input id="p_cep"></label><label class="field">Início previsto<input id="p_start" type="date"></label><label class="field">Término previsto<input id="p_end" type="date"></label><label class="field">Financiamento<input id="p_fund"></label><label class="field">Orçamento previsto (R$)<input id="p_budget" type="number" min="0" step="0.01"></label><label class="field">Desenho do estudo<input id="p_design"></label><label class="field">População participante<input id="p_population"></label><label class="field">Instituições coparticipantes<input id="p_copart" placeholder="Separar por vírgula"></label><label class="field">Divulgação pública<select id="p_visibility"><option value="private">Restrita</option><option value="public_summary">Resumo público autorizado</option></select></label><label class="field">Comprovante de autorização para divulgação<input id="p_public_proof" type="file" accept=".pdf,.jpg,.jpeg,.png"></label><label class="field" style="grid-column:1/-1">Introdução<textarea id="p_intro" rows="3"></textarea></label><label class="field" style="grid-column:1/-1">Justificativa<textarea id="p_justification" rows="3"></textarea></label><label class="field" style="grid-column:1/-1">Resumo<textarea id="p_summary" rows="3"></textarea></label><label class="field" style="grid-column:1/-1">Objetivos<textarea id="p_objectives" rows="3"></textarea></label><label class="field" style="grid-column:1/-1">Objetivos específicos<textarea id="p_specific" rows="3"></textarea></label><label class="field" style="grid-column:1/-1">Metodologia<textarea id="p_method" rows="4"></textarea></label></div><button class="btn btn-primary" style="margin-top:14px">Criar ficha da pesquisa</button></form>'+
   '<div class="card"><h3>Pesquisas cadastradas · '+projects.length+'</h3><div class="table-wrap"><table><thead><tr><th>Título</th><th>Protocolo</th><th>Ética externa</th><th>Autorização HDH</th><th>Execução</th><th>Abrir</th></tr></thead><tbody>'+projects.map(p=>'<tr><td>'+esc(p.title)+'</td><td>'+esc(p.protocol||'—')+'</td><td>'+esc(p.ethics_status)+'</td><td>'+esc(p.institutional_status)+'</td><td>'+esc(p.execution_status)+'</td><td><button class="btn btn-outline btn-small" onclick="openProjectRecord(\''+p.id+'\')">Abrir ficha</button></td></tr>').join('')+'</tbody></table></div></div>';
   $('#projectCreate').addEventListener('submit',async e=>{e.preventDefault();const payload={title:$('#p_title').value.trim(),responsible_researcher_id:$('#p_res').value||null,research_line_id:$('#p_line').value||null,research_type:$('#p_type').value, thematic_area:$('#p_area').value,sectors:$('#p_sectors').value.split(',').map(x=>x.trim()).filter(Boolean),proposing_institution:$('#p_inst').value,platform_brasil_number:$('#p_pb').value,external_cep:$('#p_cep').value,planned_start:$('#p_start').value||null,planned_end:$('#p_end').value||null,funding_source:$('#p_fund').value,budget:$('#p_budget').value?Number($('#p_budget').value):null,study_design:$('#p_design').value,participant_population:$('#p_population').value,coparticipating_institutions:$('#p_copart').value.split(',').map(x=>x.trim()).filter(Boolean),visibility:'private',introduction:$('#p_intro').value,justification:$('#p_justification').value,summary:$('#p_summary').value,general_objectives:$('#p_objectives').value,specific_objectives:$('#p_specific').value,methodology:$('#p_method').value,owner_user_id:currentAdmin.id};
    const publicChoice=$('#p_visibility').value,proof=$('#p_public_proof').files[0];if(publicChoice==='public_summary'&&!proof){msg('Anexe o comprovante de autorização para divulgação pública.',true);return}const {data,error}=await sb.from('cep_research_projects').insert(payload).select('id,protocol').single();if(error){msg('Erro ao criar ficha: '+error.message,true);return}if(publicChoice==='public_summary'){const path=data.id+'/public-disclosure/'+Date.now()+'_'+proof.name.replace(/[^\\w.-]/g,'_');const up=await sb.storage.from('cep-private-documents').upload(path,proof,{upsert:false});if(up.error){msg('Pesquisa criada como restrita; falha ao enviar autorização: '+up.error.message,true);renderProjects();return}const pub=await sb.from('cep_research_projects').update({visibility:'public_summary',public_disclosure_document_path:path}).eq('id',data.id);if(pub.error){msg('Pesquisa criada como restrita; não foi possível registrar a autorização: '+pub.error.message,true);renderProjects();return}}msg('Pesquisa cadastrada. Protocolo institucional: '+(data.protocol||'gerado pelo sistema')+'.');renderProjects();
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
  setPage('workspaceAdmin','Auditoria institucional');
  try{
   const {data:logs,error}=await sb.from('cep_audit_log').select('*').order('created_at',{ascending:false}).limit(100);
   if(error)throw error;
   $('#workspaceBody').innerHTML='<h2 class="section-title">Auditoria institucional</h2><p class="section-subtitle">Consulta de rastreabilidade das ações registradas no portal. A composição da Comissão é gerenciada exclusivamente em Controle e Conteúdo → Composição da Comissão; este módulo não cadastra integrantes.</p><div class="card"><h3>Registros recentes · '+(logs||[]).length+'</h3>'+((logs||[]).map(l=>'<p style="padding:9px 0;border-bottom:1px solid #e8edf2">'+esc(l.created_at)+' · <strong>'+esc(l.action)+'</strong> · '+esc(l.table_name)+' · '+esc(l.record_id)+'</p>').join('')||'<p>Nenhuma ação registrada ainda.</p>')+'</div>';
  }catch(e){$('#workspaceBody').innerHTML='<div class="card"><h3>Não foi possível carregar a auditoria</h3><p>'+esc(e.message)+'</p></div>'}
 }

 async function renderMonthlyTracking(){
  setPage('workspaceMonthlyTracking','Acompanhamento mensal');
  const escHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const localNow=new Date(),monthNow=localNow.getFullYear()+'-'+String(localNow.getMonth()+1).padStart(2,'0');
  $('#workspaceBody').innerHTML='<h2 class="section-title">Acompanhamento mensal das pesquisas</h2><p class="section-subtitle">Rotina operacional para registrar, por competência, contatos, retornos e mudanças de cada pesquisa. Abra uma pesquisa para editar os campos e salvar a atualização; o histórico das outras competências é preservado.</p><div class="card"><label class="field">Competência<input id="monthlyWorkCompetence" type="month" value="'+monthNow+'"></label><p class="muted">Selecione o mês. Em seguida, expanda a pesquisa desejada para preencher e salvar o acompanhamento.</p><div id="monthlyWorkSummary" class="grid grid-4"></div><div id="monthlyWorkMessage" class="message" aria-live="polite"></div></div><div class="card"><label class="field">Buscar pesquisa<input id="monthlyWorkSearch" type="search" placeholder="Protocolo, título, pesquisador ou situação"></label><div id="monthlyWorkRows">Carregando...</div></div>';
  const summary=$('#monthlyWorkSummary'),rowsBox=$('#monthlyWorkRows'),message=$('#monthlyWorkMessage');
  const setMessage=(t,bad=false)=>{message.textContent=t;message.style.color=bad?'#b42318':'#26734d'};
  let projects=[],records=[];
  const statusLabels={pending:'Pendente',contacted:'Contato realizado',responded:'Respondeu',no_response:'Sem retorno'};
  async function load(){
   const competence=$('#monthlyWorkCompetence').value;
   if(!/^\d{4}-\d{2}$/.test(competence)){rowsBox.innerHTML='<p class="notice warning">Selecione uma competência válida.</p>';return}
   rowsBox.innerHTML='<p>Carregando registros...</p>';
   const nextMonth=new Date(Number(competence.slice(0,4)),Number(competence.slice(5,7)),1).toISOString().slice(0,10);
   const [pRes,mRes,rRes]=await Promise.all([
    sb.from('cep_research_projects').select('id,title,protocol,execution_status,ethics_status,institutional_status,responsible_researcher_id').order('title'),
    sb.from('cep_monthly_research_tracking').select('*').gte('competence',competence+'-01').lt('competence',nextMonth).order('created_at'),
    sb.from('cep_researchers').select('id,full_name,email')
   ]);
   if(pRes.error||mRes.error||rRes.error){rowsBox.innerHTML='<p class="notice warning">Não foi possível carregar os dados: '+escHtml((pRes.error||mRes.error||rRes.error).message)+'</p>';return}
   projects=pRes.data||[];records=mRes.data||[];
   const researcherMap=new Map((rRes.data||[]).map(x=>[x.id,x]));
   projects.forEach(p=>p._responsible=researcherMap.get(p.responsible_researcher_id)||null);
   const counts={pending:0,contacted:0,responded:0,no_response:0};
   projects.forEach(p=>{const row=records.find(r=>r.project_id===p.id);const st=row?.contact_status||'pending';counts[st]=(counts[st]||0)+1});
   const done=counts.contacted+counts.responded+counts.no_response;
   summary.innerHTML=[['Pesquisas',projects.length],['Registros realizados',done],['Pendentes',counts.pending],['Sem retorno',counts.no_response]].map(x=>'<div class="card"><small>'+x[0]+'</small><h2 style="font-size:25px;margin:8px 0">'+x[1]+'</h2></div>').join('');
   renderRows();
  }
  function renderRows(){
   const q=$('#monthlyWorkSearch').value.trim().toLocaleLowerCase('pt-BR');
   rowsBox.innerHTML=projects.filter(p=>[p.title,p.protocol,p._responsible?.full_name].join(' ').toLocaleLowerCase('pt-BR').includes(q)).map(p=>{
    const record=records.find(r=>r.project_id===p.id)||null;
    const val=k=>record?.[k]??'';
    const status=val('contact_status')||'pending';
    return '<details class="card monthly-tracking-item" style="margin:12px 0"><summary style="cursor:pointer"><strong>'+escHtml(p.title||'Pesquisa sem título')+'</strong> · '+escHtml(p.protocol||'Sem protocolo')+' · '+escHtml(p._responsible?.full_name||'Pesquisador não vinculado')+' <span class="tag">'+escHtml(statusLabels[status]||status)+'</span><small style="display:block;color:#61758a;margin-top:5px">Clique para abrir o formulário de atualização mensal</small></summary><div style="padding-top:14px"><form class="monthlyWorkForm" data-project="'+escHtml(p.id)+'" data-record="'+escHtml(record?.id||'')+'"><div class="grid grid-2"><label class="field">Situação do contato<select name="contact_status">'+Object.entries(statusLabels).map(([k,v])=>'<option value="'+k+'" '+(status===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label class="field">Data do contato<input name="contacted_at" type="date" value="'+escHtml(String(val('contacted_at')).slice(0,10))+'"></label><label class="field">Data da resposta<input name="response_at" type="date" value="'+escHtml(String(val('response_at')).slice(0,10))+'"></label><label class="field"><span>Sem mudanças neste mês?</span><input name="no_change" type="checkbox" '+(val('no_change')?'checked':'')+'></label><label class="field">Atividades do mês<textarea name="monthly_activities">'+escHtml(val('monthly_activities'))+'</textarea></label><label class="field">Atualização do cronograma<textarea name="timeline_update">'+escHtml(val('timeline_update'))+'</textarea></label><label class="field">Atualização ética<textarea name="ethics_update">'+escHtml(val('ethics_update'))+'</textarea></label><label class="field">Atualização institucional<textarea name="institutional_update">'+escHtml(val('institutional_update'))+'</textarea></label><label class="field">Produção científica<textarea name="scientific_production">'+escHtml(val('scientific_production'))+'</textarea></label><label class="field">Dificuldades / pendências<textarea name="issues">'+escHtml(val('issues'))+'</textarea></label><label class="field">Próximos passos<textarea name="next_steps">'+escHtml(val('next_steps'))+'</textarea></label><label class="field" style="grid-column:1/-1">Observações<textarea name="notes">'+escHtml(val('notes'))+'</textarea></label></div><div class="form-actions"><button class="btn btn-primary btn-small" type="submit">Salvar acompanhamento</button></div></form></div></details>';
   }).join('')||(projects.length?'<p class="empty">Nenhuma pesquisa corresponde à busca. Limpe o campo de busca para ver a lista completa.</p>':'<div class="notice warning"><strong>Não há pesquisas cadastradas na base institucional.</strong><p>Por isso, ainda não existem formulários de acompanhamento para editar nesta competência. Cadastre primeiro a pesquisa em Cadastro de pesquisas; depois ela aparecerá automaticamente aqui para atualização mensal.</p><button type="button" class="btn btn-primary btn-small" onclick="openWorkspace(\'workspaceProjects\')">Ir para Cadastro de pesquisas</button></div>');
   rowsBox.querySelectorAll('.monthlyWorkForm').forEach(form=>form.addEventListener('submit',saveRecord));
  }
  async function saveRecord(e){
   e.preventDefault();const form=e.currentTarget,fd=new FormData(form),projectId=form.dataset.project,recordId=form.dataset.record;
   const competence=$('#monthlyWorkCompetence').value,project=projects.find(x=>x.id===projectId),researcher=project?._responsible;
   const payload={project_id:projectId,competence:competence+'-01',project_title_snapshot:project?.title||'Pesquisa sem título',protocol_snapshot:project?.protocol||null,researcher_name_snapshot:researcher?.full_name||null,researcher_email_snapshot:researcher?.email||null,ethics_status:project?.ethics_status||null,institutional_status:project?.institutional_status||null,execution_status:project?.execution_status||null,contact_status:String(fd.get('contact_status')||'pending'),contacted_at:fd.get('contacted_at')?new Date(fd.get('contacted_at')+'T12:00:00').toISOString():null,response_at:fd.get('response_at')?new Date(fd.get('response_at')+'T12:00:00').toISOString():null,no_change:fd.get('no_change')==='on',updated_by:currentAdmin?.id||null,updated_at:new Date().toISOString()};
   ['monthly_activities','timeline_update','ethics_update','institutional_update','scientific_production','issues','next_steps','notes'].forEach(k=>payload[k]=String(fd.get(k)||'').trim()||null);
   if(!payload.contacted_at&&['contacted','responded','no_response'].includes(payload.contact_status))payload.contacted_at=new Date().toISOString();
   if(!payload.response_at&&payload.contact_status==='responded')payload.response_at=new Date().toISOString();
   const result=recordId?await sb.from('cep_monthly_research_tracking').update(payload).eq('id',recordId):await sb.from('cep_monthly_research_tracking').insert(payload);
   if(result.error){setMessage('Não foi possível salvar: '+result.error.message,true);return}
   setMessage('Acompanhamento salvo. O histórico das demais competências foi preservado.');
   await load();
  }
  $('#monthlyWorkCompetence').addEventListener('change',load);
  $('#monthlyWorkSearch').addEventListener('input',renderRows);
  await load();
 }

 window.openWorkspace=async function(id){
  if(!currentAdmin||!roles.includes(currentAdmin.app_metadata?.cep_role)){alert('Acesso restrito a perfis autorizados.');return}
  if(id){try{localStorage.setItem('cep_last_admin_page',id)}catch(e){}}
  addShell();
  if(id==='workspaceMonthlyTracking'||id==='workspaceFollowup')return renderMonthlyTracking();
  if(id==='workspaceUsers')return window.openAdvanced?.('advUsers');
  if(id==='workspaceCommittee')return window.openAdvanced?.('advCommittee');
  if(id==='workspacePublic')return window.openAdvanced?.('advPublic');
  if(id==='workspaceNotifications')return window.openAdvanced?.('advNotifications');
  if(id==='workspaceMessages')return window.openAdvanced?.('advMessages');
  if(id==='workspaceResearchers')return window.openAdvanced?.('advResearchers');
  if(id==='workspaceAnalysis')return window.openAdvanced?.('advReviews');
  if(id==='workspaceTeam')return window.openAdvanced?.('advTeam');
  if(id==='workspaceCommittee')return window.openAdvanced?.('advCommittee');
  if(id==='workspaceFollowup')return window.openAdvanced?.('advFollow');
  if(id==='workspaceMeetings')return window.openAdvanced?.('advMeetings');
  if(id==='workspaceProjects')return renderProjects();
  if(id==='workspaceResearchCatalog')return renderProjects();
  if(id==='workspaceLines')return renderLines();
  if(id==='workspaceAdmin')return renderAdmin();
  if(!defs[id])return;
  return renderGeneric(id);
 };
 const old=window.showAdmin;
 if(typeof old==='function')window.showAdmin=function(id,b){
  const routes={researches:'workspaceProjects',researchForm:'workspaceProjects',researchers:'workspaceResearchers',lines:'workspaceLines',production:'workspaceProduction',meetings:'workspaceMeetings',analysis:'workspaceAnalysis',followup:'workspaceMonthlyTracking',team:'workspaceCommittee',monthlyTracking:'workspaceMonthlyTracking'};
  if(routes[id])return window.openWorkspace(routes[id]);
  $('#workspacePages')?.classList.remove('active');if($('#workspacePages'))$('#workspacePages').style.display='none';
  document.querySelectorAll('.sidebar [data-adv],.sidebar [data-workspace]').forEach(x=>x.classList.remove('active'));old(id,b)
 };
 document.addEventListener('DOMContentLoaded',addShell);
 const observer=new MutationObserver(()=>{if($('#admin')?.classList.contains('active'))addShell()});
 observer.observe(document.documentElement,{childList:true,subtree:true});
})();