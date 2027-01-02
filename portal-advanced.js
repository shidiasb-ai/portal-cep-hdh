/* Extensão operacional: dashboard, pesquisadores, revisão, equipe, encerramento e conteúdo público. */
(function(){
 const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), href=u=>/^https?:[/][/]/i.test(String(u||''))?esc(u):'';
 const role=()=>currentAdmin?.app_metadata?.cep_role||'';
 const staff=()=>['admin','coordination','secretary','member','rapporteur','manager'].includes(role());
 const admin=()=>['admin','coordination'].includes(role()); const canManagePublic=()=>['admin','coordination','secretary','manager'].includes(role());
 const optionLabels={
  admin:'Administrador',coordination:'Coordenação',secretary:'Secretaria',member:'Membro',rapporteur:'Relator(a)',manager:'Gestor(a)',researcher:'Pesquisador(a)',collaborator:'Colaborador(a)',
  active:'Ativo',inactive:'Inativo',draft:'Rascunho',published:'Publicado',under_review:'Em análise',
  planned:'Planejada',called:'Convocada',held:'Realizada',minutes_pending:'Ata pendente',approved:'Aprovada',
  ordinary:'Ordinária',extraordinary:'Extraordinária',new:'Nova',in_discussion:'Em discussão',converted:'Convertida',archived:'Arquivada',
  pending:'Pendente',ok:'Conforme',correction_required:'Necessita de ajuste',missing:'Ausente',not_applicable:'Não se aplica',
  requested:'Solicitada',in_analysis:'Em análise',adjustments:'Aguardando ajustes',authorized:'Autorizada',denied:'Indeferida',
  progress_report:'Relatório parcial',amendment:'Emenda / alteração',incident:'Intercorrência',extension:'Prorrogação',suspension:'Suspensão',resumption:'Retomada',deviation:'Desvio de protocolo',other:'Outro',
  submitted:'Enviada',accepted:'Aceito',rejected:'Rejeitado',deferred:'Adiado',return_for_adjustments:'Diligência / ajustes',present:'Presente',absent:'Ausente',excused:'Justificada',superseded:'Substituído',ended:'Encerrado',closed:'Encerrada',completed:'Concluída',
  private:'Restrita',public_summary:'Resumo público autorizado',document:'Documento / orientação / comunicado',event:'Evento científico',production:'Produção científica',
  true:'Sim',false:'Não'
 };
 const roleLabels={admin:'Administrador',coordination:'Coordenação',secretary:'Secretaria',member:'Membro',rapporteur:'Relator(a)',manager:'Gestor(a)',researcher:'Pesquisador(a)',collaborator:'Colaborador(a)'};
 function translateSelects(root=document){
  if(!root)return;root.querySelectorAll('select option').forEach(o=>{const key=String(o.value||'').trim().toLowerCase();const label=optionLabels[key]||(o.textContent.trim().toLowerCase()==='undefined'?'—':null);if(label&&o.textContent!==label)o.textContent=label;});
 }
 function cleanUndefined(root=document){
  if(!root)return;const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let node;while((node=walker.nextNode())){if(node.parentElement?.closest('script,style'))continue;if(/\bundefined\b/i.test(node.nodeValue)){node.nodeValue=node.nodeValue.replace(/\bundefined\b/gi,'').replace(/\s*[·|–—-]\s*(?=[·|–—-]|$)/g,' ').replace(/\s{2,}/g,' ').trim();if(!node.nodeValue)node.nodeValue='—';}}
 }
 function installSectionSearch(){
  const body=$('#workspaceBody');if(!body||body.querySelector('#sectionSearchWrap'))return;
  const wrap=document.createElement('div');wrap.id='sectionSearchWrap';wrap.className='section-search-wrap';
  wrap.innerHTML='<label class="section-search-label" for="sectionSearchInput">Buscar nesta seção</label><input id="sectionSearchInput" type="search" class="section-search-input" placeholder="Digite para localizar registros, nomes ou informações..." autocomplete="off"><span id="sectionSearchCount" class="section-search-count" aria-live="polite"></span>';
  body.insertBefore(wrap,body.firstChild);
  const input=wrap.querySelector('input');
  input.addEventListener('input',()=>{
   const term=input.value.trim().toLocaleLowerCase('pt-BR');let total=0,shown=0;
   body.querySelectorAll('tbody tr').forEach(el=>{if(el.closest('#sectionSearchWrap'))return;const match=!term||el.innerText.toLocaleLowerCase('pt-BR').includes(term);el.hidden=!match;total++;if(match)shown++});
   body.querySelectorAll('.card').forEach(card=>{
    if(card.querySelector('form')||card.querySelector('table')||card.closest('#sectionSearchWrap'))return;
    const candidates=[...card.children].filter(el=>['P','LI'].includes(el.tagName)||el.classList.contains('notice')||el.classList.contains('message-item'));
    if(candidates.length){candidates.forEach(el=>{const match=!term||el.innerText.toLocaleLowerCase('pt-BR').includes(term);el.hidden=!match;total++;if(match)shown++})}
    else if(term){card.hidden=!card.innerText.toLocaleLowerCase('pt-BR').includes(term)}else card.hidden=false;
   });
   const count=$('#sectionSearchCount');if(count)count.textContent=term?(shown+' de '+total+' resultados'):'A busca considera os registros exibidos nesta seção.';
  });
 }
 const note=(m,bad=false)=>{let e=$('#advMsg');if(e){e.textContent=m;e.style.color=bad?'#b42318':'#26734d'}};

 const notificationStyle=()=>{if($('#cepNotificationStyles'))return;const s=document.createElement('style');s.id='cepNotificationStyles';s.textContent='.cep-notif-wrap{position:relative;display:inline-flex;align-items:center;vertical-align:middle;margin-left:auto;flex:0 0 auto}.topbar .cep-notif-wrap{margin-left:auto}.topbar .cep-notif-panel{z-index:10000}.cep-notif-trigger{position:relative;width:28px;height:32px;padding:0;border:0;border-radius:0;background:transparent;color:inherit;display:grid;place-items:center;font-size:16px;line-height:1;cursor:pointer}.cep-notif-trigger:hover{background:transparent;opacity:.82}.cep-notif-count{position:absolute;right:-7px;top:-4px;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:#dc2626;color:#fff;font-size:9px;line-height:1;font-weight:800;display:grid;place-items:center;border:1px solid #fff;box-shadow:0 0 0 1px #dc2626}.cep-notif-count[hidden]{display:none}.cep-notif-panel{position:absolute;right:0;top:calc(100% + 10px);width:min(390px,calc(100vw - 28px));max-height:min(560px,72vh);overflow:auto;background:#fff;border:1px solid #dce5ed;border-radius:15px;box-shadow:0 18px 48px #102b4630;z-index:100;display:none;color:#243b50}.cep-notif-panel.open{display:block}.cep-notif-head{position:sticky;top:0;background:#fff;padding:15px 16px;border-bottom:1px solid #e7edf2;display:flex;justify-content:space-between;align-items:center;gap:10px;z-index:1}.cep-notif-head strong{font-size:14px;color:#173b5a}.cep-notif-head button,.cep-notif-item button{border:0;background:transparent;color:#286d9d;font-size:11px;font-weight:700;cursor:pointer;padding:5px}.cep-notif-item{padding:13px 16px;border-bottom:1px solid #edf1f5;background:#fff}.cep-notif-item.unread{background:#f2f7fc}.cep-notif-item strong{display:block;font-size:12px;color:#183b58;line-height:1.4}.cep-notif-item p{font-size:12px;line-height:1.5;color:#53697c;margin:6px 0}.cep-notif-item small{font-size:10px;color:#8796a4}.cep-notif-item .cep-notif-actions{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:7px}.cep-notif-empty{padding:28px 18px;text-align:center;color:#788b9c;font-size:12px}@media(max-width:520px){.cep-notif-panel{position:fixed;top:68px;right:12px;left:12px;width:auto;max-height:calc(100dvh - 88px)}.admin-account{gap:6px}}';document.head.appendChild(s)};
 const notificationDate=v=>{const d=new Date(v);return Number.isNaN(d.getTime())?'':d.toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})};
 async function refreshNotificationBell(){if(!currentAdmin?.id)return;const badge=$('#cepNotifCount'),list=$('#cepNotifList');if(!badge)return;const [count,items]=await Promise.all([sb.from('cep_notifications').select('id',{count:'exact',head:true}).eq('user_id',currentAdmin.id).is('read_at',null),list?sb.from('cep_notifications').select('id,title,body,category,target_url,read_at,created_at').eq('user_id',currentAdmin.id).order('created_at',{ascending:false}).limit(12):Promise.resolve({data:null,error:null})]);if(count.error){console.warn(count.error);return}badge.textContent=count.count>99?'99+':String(count.count||'');badge.hidden=!(count.count>0);if(list&&!items.error)list.innerHTML=(items.data||[]).length?items.data.map(n=>'<article class="cep-notif-item '+(!n.read_at?'unread':'')+'"><strong>'+esc(n.title)+'</strong><p>'+esc(n.body)+'</p><div class="cep-notif-actions"><small>'+esc(notificationDate(n.created_at))+'</small>'+(n.read_at?'<small>Lida</small>':'<button type="button" data-notif-read="'+esc(n.id)+'">Marcar como lida</button>')+'</div>'+(href(n.target_url)?'<a class="card-link" target="_blank" rel="noopener" href="'+href(n.target_url)+'">Acessar referência</a>':'')+'</article>').join(''):'<div class="cep-notif-empty">Você não tem notificações.</div>'}
 function installNotificationBell(){if(!currentAdmin?.id)return;const access=$('#accessButton');if(!access?.closest('.topbar'))return;const host=access.parentElement;notificationStyle();let w=$('#cepNotificationWrap');if(!w){w=document.createElement('div');w.id='cepNotificationWrap';w.className='cep-notif-wrap';w.innerHTML='<button type="button" class="cep-notif-trigger" id="cepNotifToggle" aria-label="Abrir notificações" aria-expanded="false" title="Notificações">&#128276;<span id="cepNotifCount" class="cep-notif-count" hidden></span></button><section class="cep-notif-panel" id="cepNotifPanel" aria-label="Notificações"><header class="cep-notif-head"><strong>Notificações</strong><button type="button" id="cepNotifMarkAll">Marcar todas como lidas</button></header><div id="cepNotifList"><div class="cep-notif-empty">Carregando…</div></div></section>';}if(w.parentElement!==host||w.nextElementSibling!==access)access.insertAdjacentElement('beforebegin',w);if(!window.__cepNotificationHandlers){window.__cepNotificationHandlers=true;window.addEventListener('focus',refreshNotificationBell);document.addEventListener('click',async e=>{const t=e.target.closest?.('#cepNotifToggle');if(t){const p=$('#cepNotifPanel'),open=!p.classList.contains('open');p.classList.toggle('open',open);t.setAttribute('aria-expanded',String(open));if(open)await refreshNotificationBell();return}const m=e.target.closest?.('[data-notif-read]');if(m){m.disabled=true;const r=await sb.from('cep_notifications').update({read_at:new Date().toISOString()}).eq('id',m.dataset.notifRead).eq('user_id',currentAdmin.id);if(r.error){m.disabled=false;alert(r.error.message);return}await refreshNotificationBell();return}if(e.target.closest?.('#cepNotifMarkAll')){const r=await sb.from('cep_notifications').update({read_at:new Date().toISOString()}).eq('user_id',currentAdmin.id).is('read_at',null);if(r.error)alert(r.error.message);await refreshNotificationBell();return}if(!e.target.closest?.('#cepNotificationWrap'))$('#cepNotifPanel')?.classList.remove('open')})}if(window.__cepNotificationUser!==currentAdmin.id){window.__cepNotificationUser=currentAdmin.id;refreshNotificationBell()}}

 // Mantém o sino no cabeçalho institucional superior, ao lado do botão de e-mail e saída.
 function observeAdminHeaderForNotifications(){
  if(window.__cepNotificationHeaderObserver)return;
  const start=()=>{
   if(!document.body)return;
   const observer=new MutationObserver(()=>{
    if(!currentAdmin?.id){
     const stale=document.querySelector('#cepNotificationWrap');
     if(stale)stale.remove();
     return;
    }
    if(document.querySelector('.topbar #accessButton')&&document.querySelector('#cepNotificationWrap')?.nextElementSibling!==document.querySelector('.topbar #accessButton'))installNotificationBell();
   });
   observer.observe(document.body,{childList:true,subtree:true,attributes:true,characterData:true});
   window.__cepNotificationHeaderObserver=observer;
   if(currentAdmin?.id)installNotificationBell();
  };
  if(document.body)start();else document.addEventListener('DOMContentLoaded',start,{once:true});
 }
 observeAdminHeaderForNotifications();


 const shell=()=>{
  installNotificationBell();
  if(['researcher','collaborator'].includes(role()))return;
  const nav=$('#workspaceNav'); if(nav&&!$('#advNav')){
   const d=document.createElement('div');d.id='advNav';d.innerHTML='<div style="padding:18px 14px 6px;font-size:10px;font-weight:800;letter-spacing:.12em;color:#71869a">CONTROLE E CONTEÚDO</div>'+
   [['advResearchers','♙ Cadastro de pesquisadores'],['advCommittee','♧ Composição da Comissão'],['advReviews','☑ Análise documental'],['advTeam','♧ Equipe e vínculos'],['advFollow','◷ Acompanhamento e encerramento'],['advPublic','▤ Conteúdo do portal'],['advMeetings','▣ Pautas e deliberações'],['advUsers','♙ Cadastro de usuários'],['advNotifications','♧ Notificações'],['advMessages','✉ Caixa de mensagens']].map(([id,t])=>'<button type="button" data-adv="'+id+'" onclick="openAdvanced(\''+id+'\')" style="display:block;width:100%;text-align:left;padding:11px 16px;border:0;background:transparent;color:#29445d;cursor:pointer;border-radius:9px;font-size:13px">'+t+'</button>').join('');
   nav.appendChild(d);
  }
  ['advUsers','advCommittee'].forEach(id=>{const el=$('#advNav [data-adv="'+id+'"]');if(el)el.style.display=admin()?'block':'none'});['advMessages'].forEach(id=>{const el=$('#advNav [data-adv="'+id+'"]');if(el)el.style.display=admin()?'block':'none'});const pub=$('#advNav [data-adv="advPublic"]');if(pub)pub.style.display=canManagePublic()?'block':'none';
 };
 function ensureWorkspaceMount(){
  let host=$('.admin-main');
  if(!host)host=$('#admin');
  if(!host)return null;
  let pages=$('#workspacePages');
  if(!pages){pages=document.createElement('div');pages.id='workspacePages';pages.className='admin-content';pages.style.display='none';const body=document.createElement('div');body.id='workspaceBody';pages.appendChild(body);host.appendChild(pages)}
  if(!document.getElementById('workspaceBody')){const body=document.createElement('div');body.id='workspaceBody';pages.appendChild(body)}
  return pages;
 }
 function page(id,title,html){const researcherMode=['researcher','collaborator'].includes(role());if(!currentAdmin||(!staff()&&!(researcherMode&&id==='advResearcherPortal'))){document.getElementById('admin')?.classList.remove('active');if(typeof window.showPublic==='function')window.showPublic('inicio');if(typeof window.openLogin==='function')window.openLogin();return}ensureWorkspaceMount();const side=$('.sidebar');if(side)side.style.display=researcherMode?'none':'';const layout=$('.admin-layout');if(layout)layout.style.gridTemplateColumns=researcherMode?'1fr':'';document.querySelectorAll('.admin-content').forEach(x=>x.classList.remove('active'));const p=$('#workspacePages');if(p){p.style.display='block';p.classList.add('active')}const workspaceBody=$('#workspaceBody');if(workspaceBody){workspaceBody.setAttribute('aria-busy','true');workspaceBody.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><div><h2 class="section-title">'+(title||'Área de trabalho')+'</h2></div><div id="advMsg" class="message" aria-live="polite"></div></div>'+html;workspaceBody.setAttribute('aria-busy','false')}translateSelects($('#workspaceBody'));if(id!=='advDashboard')installSectionSearch();document.querySelectorAll('.sidebar [data-tab],.sidebar [data-adv],.sidebar [data-workspace]').forEach(x=>x.classList.remove('active'));const selected=$('.sidebar [data-adv="'+id+'"]');if(selected)selected.classList.add('active');let t=$('#adminTitle');if(t)t.textContent=title;let sub=$('#adminSubnav');if(sub){sub.style.display='none';sub.innerHTML=''}const resetWorkspaceScroll=()=>{const main=$('.admin-main'),body=$('#workspaceBody'),pages=$('#workspacePages'),layout=$('.admin-layout');window.scrollTo({top:0,left:0,behavior:'auto'});if(document.scrollingElement)document.scrollingElement.scrollTop=0;[main,body,pages,layout,document.querySelector('#admin .admin-main')].filter(Boolean).forEach(el=>{el.scrollTop=0;el.scrollLeft=0});};resetWorkspaceScroll();requestAnimationFrame(()=>{resetWorkspaceScroll();requestAnimationFrame(resetWorkspaceScroll)})}
 async function q(table,select='*',order='created_at'){let r=await sb.from(table).select(select).order(order,{ascending:false});if(r.error)throw r.error;return r.data||[]}
 const err=e=>'<div class="card"><strong>Não foi possível carregar esta área.</strong><p>'+esc(e.message||e)+'</p></div>';
 window.openAdvanced=async id=>{if(id){try{localStorage.setItem('cep_last_admin_page',id)}catch(e){}}if(typeof window.closeAdminMenu==='function')window.closeAdminMenu();const researcherMode=['researcher','collaborator'].includes(role());if(researcherMode&&id!=='advResearcherPortal'){alert('Este perfil acessa apenas o ambiente do pesquisador.');return}if(id==='advPublic'&&!canManagePublic()){alert('A publicação institucional é restrita aos perfis autorizados.');return}if(id==='advCommittee'&&!admin()){alert('A gestão da composição da Comissão é restrita ao administrador e à coordenação.');return}if(!staff()&&!researcherMode){alert('Acesso restrito.');return}shell();try{
  if(id==='advResearcherPortal')return researcherPortal();
  if(id==='advDashboard')return dashboard();
  if(id==='advResearchers')return researchers();
  if(id==='advCommittee')return committeeManagement();
  if(id==='advReviews')return reviews();
  if(id==='advTeam')return team();
  if(id==='advFollow')return follow();
  if(id==='advPublic')return publicContent();
  if(id==='advMeetings')return meetings();
  if(id==='advUsers')return users();
  if(id==='advNotifications')return notifications();
  if(id==='advMessages')return messages();
 }catch(e){const body=$('#workspaceBody');if(body)body.innerHTML=err(e);else console.error('Falha ao montar painel gerencial:',e)}};
 async function dashboard(){
  page('advDashboard','Painel gerencial');
  const safeQ=async(table,select='*',order='created_at')=>{try{return await q(table,select,order)}catch(e){console.warn('Dados do painel indisponíveis em '+table,e);return []}};
  const [projects,researchers,docs,reviews,updates,monthlyHistory,closures,meet,productions]=await Promise.all([safeQ('cep_research_projects','*','created_at'),safeQ('cep_researchers','*','created_at'),safeQ('cep_project_documents','*','uploaded_at'),safeQ('cep_document_reviews','*','created_at'),safeQ('cep_project_updates','*','created_at'),safeQ('cep_monthly_research_tracking','*','competence'),safeQ('cep_project_closures','*','created_at'),safeQ('cep_meetings','*','starts_at'),safeQ('cep_productions','*','created_at')]);
  const labels=['Pesquisas cadastradas','Pesquisadores','Documentos enviados','Itens de análise documental','Atualizações de pesquisa','Registros mensais','Solicitações de encerramento','Reuniões registradas','Produções científicas'];
  const collections=[projects,researchers,docs,reviews,updates,monthlyHistory,closures,meet,productions];
  const cards=labels.map((l,i)=>'<div class="card"><small>'+l+'</small><h2 data-dashboard-count="'+i+'" style="font-size:28px;margin:8px 0">'+collections[i].length+'</h2></div>').join('');
  const now=new Date(), monthValue=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0');
  $('#workspaceBody').insertAdjacentHTML('beforeend',
   '<section class="card" id="dashboardDateFilter" style="margin-bottom:16px"><div style="display:grid;grid-template-columns:repeat(2,minmax(180px,1fr)) auto auto;align-items:end;gap:12px"><label class="field" style="margin:0!important;margin-bottom:0!important;padding:0;min-width:0;display:flex;flex-direction:column;gap:7px;align-self:end">Data inicial<input id="dashboardDateStart" type="date" style="width:100%;box-sizing:border-box;min-height:43px"></label><label class="field" style="margin:0!important;margin-bottom:0!important;padding:0;min-width:0;display:flex;flex-direction:column;gap:7px;align-self:end">Data final<input id="dashboardDateEnd" type="date" style="width:100%;box-sizing:border-box;min-height:43px"></label><button type="button" class="btn btn-primary btn-small" id="dashboardDateApply" style="height:43px;min-height:43px;white-space:nowrap;margin:0;align-self:end">Aplicar período</button><button type="button" class="btn btn-outline btn-small" id="dashboardDateClear" style="height:43px;min-height:43px;white-space:nowrap;margin:0;align-self:end">Limpar filtro</button></div><p id="dashboardDateMessage" style="margin:9px 0 0;color:#718296;font-size:12px">Sem período selecionado: exibindo todos os registros disponíveis.</p></section>'+
   '<div class="grid grid-4" id="dashboardMetricCards">'+cards+'</div>'+
   '<section class="grid grid-2" style="margin-top:16px">'+
    '<div class="card"><h3>Pesquisas cadastradas por mês</h3><div class="chart" id="cepChartMonths"></div></div>'+
    '<div class="card"><h3>Pesquisas por setor</h3><div class="chart" id="cepChartSectors"></div></div>'+
    '<div class="card"><h3>Distribuição por situação ética</h3><div class="chart" id="cepChartEthics"></div></div>'+
    '<div class="card"><h3>Autorizações institucionais</h3><div class="chart" id="cepChartInstitution"></div></div>'+
    '<div class="card"><h3>Situação da execução dos projetos</h3><div class="chart" id="cepChartExecution"></div></div>'+
    '<div class="card"><h3>Documentos por situação</h3><div class="chart" id="cepChartDocuments"></div></div>'+
    '<div class="card"><h3>Acompanhamentos mensais registrados</h3><div class="chart" id="cepChartMonthly"></div></div>'+
    '<div class="card"><h3>Produção científica por tipo</h3><div class="chart" id="cepChartProduction"></div></div>'+
   '</section>'+
   '<section class="card" id="monthlyTrackingPanel" style="margin-top:18px;border:1px solid #D6E3F0">'+
    '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap">'+
     '<div><span class="tag">ROTINA MENSAL</span><h3 style="font-size:19px;margin:9px 0 5px">Acompanhamento mensal das pesquisas</h3><p>Registre os contatos, os retornos dos pesquisadores e as mudanças de cada projeto. O histórico de cada competência será preservado.</p></div>'+
     '<label class="field" style="min-width:175px;margin:0">Competência<input id="monthlyCompetence" type="month" value="'+monthValue+'" data-monthly-change="competence"></label>'+
    '</div>'+
    '<div style="display:flex;gap:9px;flex-wrap:wrap;margin:15px 0"><button class="btn btn-primary btn-small" id="monthlyPrepare" data-monthly-action="prepare">Preparar lista do mês</button><button class="btn btn-outline btn-small" data-monthly-action="refresh">Atualizar painel</button><span id="monthlyCycleState" class="tag">Competência ainda não preparada</span></div>'+
    '<div id="monthlySummary" class="grid grid-4" style="margin:12px 0"></div>'+
    '<div id="monthlyEntry" style="margin:12px 0"></div>'+
    '<div id="monthlySearchPanel" style="margin:14px 0;padding:14px;border:1px solid #DCE6EF;border-radius:12px;background:#FAFCFE"><div style="font-weight:700;margin-bottom:8px">Busca de pesquisas</div><input id="monthlySearchInput" type="search" placeholder="Buscar por código, protocolo, título, pesquisador ou qualquer informação..." autocomplete="off" style="width:100%;box-sizing:border-box;min-height:44px;padding:10px 12px;border:1px solid #C9D5E2;border-radius:8px"><div id="monthlySearchCount" style="font-size:12px;color:#718296;margin-top:7px" aria-live="polite">A busca considera todos os dados dos registros desta competência.</div></div>'+
    '<div id="monthlyList"><div class="notice">Selecione a competência e prepare a lista para iniciar a coleta mensal.</div></div>'+
    '<div id="monthlyCycleActions" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"></div>'+
    '<div id="monthlyMessage" class="message" aria-live="polite"></div>'+
   '</section>'+
   '<div class="grid grid-2" style="margin-top:16px"><div class="card"><h3>Pesquisas com movimentação recente</h3><div id="dashboardRecentProjects">'+projects.slice(0,8).map(p=>'<p><b>'+esc(p.title)+'</b><br><small>'+esc(p.protocol||'Sem protocolo')+' · '+esc(p.execution_status||'Situação não informada')+' · ética: '+esc(p.ethics_status||'Não informada')+'</small></p>').join('')+'</div></div><div class="card"><h3>Documentos aguardando análise</h3><div id="dashboardPendingDocs">'+docs.filter(d=>['submitted','pending','under_review'].includes(d.status)).slice(0,8).map(d=>'<p>'+esc(d.title)+' · '+esc(d.document_type)+'</p>').join('')+'</div><h3 style="margin-top:18px">Próximas reuniões</h3><div id="dashboardUpcomingMeetings">'+meet.filter(m=>new Date(m.starts_at)>=new Date()).slice(0,5).map(m=>'<p>'+esc(m.title)+' · '+new Date(m.starts_at).toLocaleString('pt-BR')+'</p>').join('')+'</div></div></div>');
     if(!window.__cepMonthlyHandlersBound){
    window.__cepMonthlyHandlersBound=true;
    document.addEventListener('click',async event=>{
     const target=event.target instanceof Element?event.target:null;
     if(!target)return;
     const action=target.closest('[data-monthly-action]');
     const record=target.closest('[data-monthly-record]');
     if(!action&&!record)return;
     event.preventDefault();
     const message=$('#monthlyMessage');if(message)message.textContent='';
     try{
      if(record)window.openMonthlyEntry(record.dataset.monthlyRecord);
      else if(action.dataset.monthlyAction==='prepare')await window.prepareMonthlyTracking();
      else if(action.dataset.monthlyAction==='refresh')await window.loadMonthlyTracking();
      else if(action.dataset.monthlyAction==='close')await window.closeMonthlyCycle();
      else if(action.dataset.monthlyAction==='reopen')await window.reopenMonthlyCycle();
     }catch(error){
      console.error('Falha na rotina de acompanhamento mensal:',error);
      if(message){message.textContent='Não foi possível concluir a ação: '+(error?.message||String(error));message.style.color='#b42318'}
      else note('Não foi possível concluir a ação: '+(error?.message||String(error)),true);
     }
    },true);
    document.addEventListener('change',async event=>{
     const target=event.target instanceof Element?event.target:null;
     if(target?.matches('[data-monthly-change="competence"]')){
      try{await window.loadMonthlyTracking()}catch(error){const message=$('#monthlyMessage');if(message){message.textContent='Falha ao carregar a competência: '+(error?.message||String(error));message.style.color='#b42318'}}
     }
    },true);
    document.addEventListener('input',event=>{
     const target=event.target instanceof Element?event.target:null;
     if(!target||target.id!=='monthlySearchInput')return;
     const term=target.value.trim().toLocaleLowerCase('pt-BR');
     const rows=[...document.querySelectorAll('#monthlyList tbody tr[data-monthly-search]')];
     let shown=0;
     rows.forEach(row=>{const match=!term||row.dataset.monthlySearch.toLocaleLowerCase('pt-BR').includes(term);row.hidden=!match;if(match)shown++});
     const count=$('#monthlySearchCount');
     if(count)count.textContent=term?(shown+' de '+rows.length+' pesquisa(s) encontrada(s).'):'A busca considera todos os dados dos registros desta competência.';
    },true);
   }
  const draw=(id,labels,values)=>{
   const el=$('#'+id);if(!el)return;
   if(!labels.length||!values.some(v=>v>0)){el.innerHTML='<div class="empty">Ainda não há dados suficientes para este indicador.</div>';return}
   const max=Math.max(1,...values);
   el.innerHTML='<div style="display:flex;align-items:flex-end;gap:10px;min-height:150px;overflow-x:auto;padding:12px 4px 4px">'+labels.map((label,i)=>'<div style="flex:1;min-width:48px;text-align:center;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:6px"><strong style="font-size:12px">'+values[i]+'</strong><div title="'+esc(label)+': '+values[i]+'" style="width:min(34px,80%);height:'+Math.max(5,Math.round(values[i]/max*100))+'px;background:linear-gradient(180deg,#5B8DB8,#173D60);border-radius:6px 6px 2px 2px"></div><small style="font-size:10px;line-height:1.2;overflow-wrap:anywhere">'+esc(label)+'</small></div>').join('')+'</div>';
  };
  const monthLabels=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  const dateOf=(row,fields)=>{for(const field of fields){if(row&&row[field])return new Date(row[field])}return null};
  const dateFields=[['created_at','submitted_at'],['created_at'],['uploaded_at','created_at'],['reviewed_at','created_at'],['created_at','updated_at'],['competence'],['created_at','requested_at'],['starts_at'],['created_at','published_at']];
  const allCollections=[projects,researchers,docs,reviews,updates,monthlyHistory,closures,meet,productions];
  let filteredCollections=allCollections;
  const applyDashboardDateFilter=()=>{
   const startValue=$('#dashboardDateStart')?.value||'',endValue=$('#dashboardDateEnd')?.value||'';
   const msg=$('#dashboardDateMessage');
   if(startValue&&endValue&&startValue>endValue){if(msg)msg.textContent='A data inicial não pode ser posterior à data final.';return}
   const start=startValue?new Date(startValue+'T00:00:00'):null,end=endValue?new Date(endValue+'T23:59:59.999'):null;
   filteredCollections=allCollections.map((rows,index)=>rows.filter(row=>{const date=dateOf(row,dateFields[index]);if(!date||Number.isNaN(date.getTime()))return !start&&!end;return (!start||date>=start)&&(!end||date<=end)}));
   document.querySelectorAll('[data-dashboard-count]').forEach(el=>{el.textContent=filteredCollections[Number(el.dataset.dashboardCount)]?.length??0});
   if(msg)msg.textContent=start||end?'Exibindo registros do período selecionado.':'Sem período selecionado: exibindo todos os registros disponíveis.';
   const [fp,fr,fd,frev,fu,fm,fc,fmeet,fprod]=filteredCollections;
   const monthCounts=monthLabels.map((_,i)=>fp.filter(p=>{const date=dateOf(p,['created_at','submitted_at']);return date&&date.getMonth()===i}).length);
   draw('cepChartMonths',monthLabels,monthCounts);
   const top=[...new Set(fp.map(p=>p.sector||p.hdh_sector).filter(Boolean))].map(v=>[v,fp.filter(p=>(p.sector||p.hdh_sector)===v).length]).sort((a,b)=>b[1]-a[1]).slice(0,6);
   draw('cepChartSectors',top.map(x=>x[0]),top.map(x=>x[1]));
   draw('cepChartEthics',['Não submetido','Submetido','Em avaliação','Aprovado','Não aprovado'],[fp.filter(p=>/not_submitted|não submetido/i.test(p.ethics_status||'')).length,fp.filter(p=>/submitted|submetido/i.test(p.ethics_status||'')).length,fp.filter(p=>/under_review|em avaliação/i.test(p.ethics_status||'')).length,fp.filter(p=>/approved|aprovado/i.test(p.ethics_status||'')).length,fp.filter(p=>/rejected|indeferido|não aprovado/i.test(p.ethics_status||'')).length]);
   draw('cepChartInstitution',['Solicitada','Em análise','Aguardando ajustes','Autorizada','Indeferida'],['requested','in_analysis','adjustments','authorized','denied'].map(v=>fp.filter(p=>p.institutional_status===v).length));
   draw('cepChartExecution',['Planejamento','Em execução','Suspensa','Concluída','Encerrada'],['draft','in_progress','suspended','completed','closed'].map(v=>fp.filter(p=>p.execution_status===v).length));
   draw('cepChartDocuments',['Enviado','Pendente','Em análise','Aprovado','Substituído'],['submitted','pending','under_review','approved','superseded'].map(v=>fd.filter(x=>x.status===v).length));
   const monthlyByPeriod=lastMonths.map(x=>fm.filter(row=>String(row.competence||'').slice(0,7)===x.key).length);
   draw('cepChartMonthly',lastMonths.map(x=>x.label),monthlyByPeriod);
   const types=[...new Set(fprod.map(p=>p.production_type||p.type||p.category).filter(Boolean))].map(v=>[v,fprod.filter(p=>(p.production_type||p.type||p.category)===v).length]).sort((a,b)=>b[1]-a[1]).slice(0,6);
   draw('cepChartProduction',types.map(x=>x[0]),types.map(x=>x[1]));
   const recent=$('#dashboardRecentProjects');if(recent)recent.innerHTML=fp.slice(0,8).map(p=>'<p><b>'+esc(p.title)+'</b><br><small>'+esc(p.protocol||'Sem protocolo')+' · '+esc(p.execution_status||'Situação não informada')+' · ética: '+esc(p.ethics_status||'Não informada')+'</small></p>').join('')||'<p>Não há pesquisas no período selecionado.</p>';
   const pending=$('#dashboardPendingDocs');if(pending)pending.innerHTML=fd.filter(x=>['submitted','pending','under_review'].includes(x.status)).slice(0,8).map(x=>'<p>'+esc(x.title)+' · '+esc(x.document_type)+'</p>').join('')||'<p>Não há documentos pendentes no período.</p>';
   const upcoming=$('#dashboardUpcomingMeetings');if(upcoming)upcoming.innerHTML=fmeet.filter(x=>x.starts_at&&new Date(x.starts_at)>=new Date()&&(!start||new Date(x.starts_at)>=start)&&(!end||new Date(x.starts_at)<=end)).slice(0,5).map(x=>'<p>'+esc(x.title)+' · '+new Date(x.starts_at).toLocaleString('pt-BR')+'</p>').join('')||'<p>Não há reuniões futuras no período.</p>';
  };
  const monthCounts=monthLabels.map((_,i)=>projects.filter(p=>{const d=p.created_at||p.submitted_at;return d&&new Date(d).getMonth()===i}).length);
  draw('cepChartMonths',monthLabels,monthCounts);
  const topSectors=[...new Set(projects.map(p=>p.sector||p.hdh_sector).filter(Boolean))].map(v=>[v,projects.filter(p=>(p.sector||p.hdh_sector)===v).length]).sort((a,b)=>b[1]-a[1]).slice(0,6);
  draw('cepChartSectors',topSectors.map(x=>x[0]),topSectors.map(x=>x[1]));
  draw('cepChartEthics',['Não submetido','Submetido','Em avaliação','Aprovado','Não aprovado'],[
   projects.filter(p=>/not_submitted|não submetido/i.test(p.ethics_status||'')).length,
   projects.filter(p=>/submitted|submetido/i.test(p.ethics_status||'')).length,
   projects.filter(p=>/under_review|em avaliação/i.test(p.ethics_status||'')).length,
   projects.filter(p=>/approved|aprovado/i.test(p.ethics_status||'')).length,
   projects.filter(p=>/rejected|indeferido|não aprovado/i.test(p.ethics_status||'')).length]);
  draw('cepChartInstitution',['Solicitada','Em análise','Aguardando ajustes','Autorizada','Indeferida'],['requested','in_analysis','adjustments','authorized','denied'].map(v=>projects.filter(p=>p.institutional_status===v).length));
  draw('cepChartExecution',['Planejamento','Em execução','Suspensa','Concluída','Encerrada'],['draft','in_progress','suspended','completed','closed'].map(v=>projects.filter(p=>p.execution_status===v).length));
  draw('cepChartDocuments',['Enviado','Pendente','Em análise','Aprovado','Substituído'],['submitted','pending','under_review','approved','superseded'].map(v=>docs.filter(d=>d.status===v).length));
  const lastMonths=Array.from({length:6},(_,i)=>{const d=new Date(now.getFullYear(),now.getMonth()-5+i,1);return {key:d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'),label:monthLabels[d.getMonth()]+'/'+String(d.getFullYear()).slice(-2)}});
  draw('cepChartMonthly',lastMonths.map(x=>x.label),lastMonths.map(x=>monthlyHistory.filter(row=>String(row.competence||'').slice(0,7)===x.key).length));
  const productionTypes=[...new Set(productions.map(p=>p.production_type||p.type||p.category).filter(Boolean))].map(v=>[v,productions.filter(p=>(p.production_type||p.type||p.category)===v).length]).sort((a,b)=>b[1]-a[1]).slice(0,6);
  draw('cepChartProduction',productionTypes.map(x=>x[0]),productionTypes.map(x=>x[1]));
  $('#dashboardDateApply')?.addEventListener('click',applyDashboardDateFilter);
  $('#dashboardDateClear')?.addEventListener('click',()=>{$('#dashboardDateStart').value='';$('#dashboardDateEnd').value='';applyDashboardDateFilter()});
  window.loadMonthlyTracking=async function(){
   const comp=$('#monthlyCompetence')?.value;if(!comp)return;
   const competence=comp+'-01';
   const [rowsResult,projectsResult]=await Promise.all([
    sb.from('cep_monthly_research_tracking').select('*').eq('competence',competence).order('project_title_snapshot'),
    sb.from('cep_research_projects').select('id,title,protocol,ethics_status,institutional_status,execution_status,responsible_researcher_id').order('title')
   ]);
   if(rowsResult.error)throw rowsResult.error;if(projectsResult.error)throw projectsResult.error;
   const records=rowsResult.data||[],allProjects=projectsResult.data||[];
   const closed=records.length>0&&records.every(x=>!!x.closed_at);
   const responded=records.filter(x=>x.contact_status==='responded').length;
   const noResponse=records.filter(x=>x.contact_status==='no_response').length;
   const pending=records.filter(x=>['pending','contacted'].includes(x.contact_status)).length;
   $('#monthlyCycleState').textContent=closed?'Competência fechada':records.length?'Coleta em andamento':'Competência ainda não preparada';
   $('#monthlyCycleState').style.background=closed?'#E6F4EC':'#EAF1F8';
   const monthlyStats=[
    ['Pesquisas na rotina',records.length],
    ['Retornos recebidos',responded],
    ['Aguardando contato/retorno',pending],
    ['Sem resposta',noResponse],
    ['Em avaliação ética',records.filter(x=>['submitted','under_review'].includes(x.ethics_status)).length],
    ['Autorizadas pelo HDH',records.filter(x=>x.institutional_status==='authorized').length],
    ['Em execução',records.filter(x=>['in_progress','active'].includes(x.execution_status)).length],
    ['Encerradas no mês',records.filter(x=>['completed','closed'].includes(x.execution_status)).length]
   ];
   $('#monthlySummary').innerHTML=monthlyStats.map(x=>'<div class="card" style="padding:13px"><small>'+x[0]+'</small><strong style="display:block;font-size:25px;color:#173D60;margin-top:5px">'+x[1]+'</strong></div>').join('');
   const prepare=$('#monthlyPrepare');if(prepare)prepare.disabled=closed;
   if(!records.length){
    $('#monthlyList').innerHTML=allProjects.length?'<div class="notice">A lista desta competência ainda não foi preparada. Ao iniciar, o portal criará uma linha de acompanhamento para cada pesquisa em atividade, sem alterar as fichas originais.</div>':'<div class="notice">Ainda não há pesquisas cadastradas para acompanhamento mensal.</div>';
   }else{
    const statusLabel={pending:'Aguardando contato',contacted:'Contato realizado',responded:'Retorno recebido',no_response:'Sem resposta'};
    const dateLabel=v=>v?new Date(v).toLocaleDateString('pt-BR'):'—';
    $('#monthlyList').innerHTML='<div class="table-wrap"><table style="min-width:900px"><thead><tr><th>Pesquisa / protocolo</th><th>Pesquisador responsável</th><th>Retorno</th><th>Ética externa</th><th>Autorização HDH</th><th>Execução</th><th>Atualização</th><th>Ação</th></tr></thead><tbody>'+
     records.map(x=>'<tr data-monthly-search="'+esc(Object.entries(x).map(([k,v])=>k+' '+(v??'')).join(' '))+'"><td><strong>'+esc(x.project_title_snapshot)+'</strong><br><small>'+esc(x.protocol_snapshot||'Sem protocolo')+'</small></td><td>'+esc(x.researcher_name_snapshot||'Não vinculado')+(x.researcher_email_snapshot?'<br><small>'+esc(x.researcher_email_snapshot)+'</small>':'')+'</td><td>'+esc(statusLabel[x.contact_status]||x.contact_status)+'</td><td>'+esc(({not_applicable:'Não se aplica',not_submitted:'Ainda não submetido',submitted:'Submetido',under_review:'Em avaliação',approved:'Aprovado',rejected:'Não aprovado',adjustments:'Aguardando ajustes'})[x.ethics_status]||x.ethics_status||'—')+'</td><td>'+esc(({not_requested:'Não solicitada',requested:'Solicitada',in_analysis:'Em análise',adjustments:'Aguardando ajustes',authorized:'Autorizada',denied:'Indeferida'})[x.institutional_status]||x.institutional_status||'—')+'</td><td>'+esc(({draft:'Planejamento',in_progress:'Em execução',active:'Em execução',suspended:'Suspensa',completed:'Concluída',closed:'Encerrada'})[x.execution_status]||x.execution_status||'—')+'</td><td>'+dateLabel(x.response_at||x.updated_at)+'</td><td><button class="btn btn-outline btn-small" data-monthly-record="'+esc(x.id)+'" '+(closed?'disabled':'')+'>Registrar retorno</button></td></tr>').join('')+
    '</tbody></table></div>';
   }
   const actions=$('#monthlyCycleActions');
   if(actions){
    if(!records.length)actions.innerHTML='';
    else if(closed)actions.innerHTML='<button class="btn btn-outline btn-small" data-monthly-action="reopen">Reabrir competência</button>';
    else actions.innerHTML='<button class="btn btn-primary btn-small" data-monthly-action="close">Conferir e fechar competência</button><span class="section-subtitle" style="margin:0;align-self:center">O fechamento exige que todos os projetos tenham retorno registrado ou tentativa sem resposta.</span>';
   }
   window._monthlyRecords=records;
   window._monthlyProjects=allProjects;
   window._monthlyClosed=closed;
   $('#monthlyEntry').innerHTML='';
  };
  window.prepareMonthlyTracking=async function(){
   const comp=$('#monthlyCompetence')?.value;if(!comp)return;
   const competence=comp+'-01';
   const [pRes,peopleRes,existingRes]=await Promise.all([
    sb.from('cep_research_projects').select('id,title,protocol,ethics_status,institutional_status,execution_status,responsible_researcher_id').order('title'),
    sb.from('cep_researchers').select('id,full_name,email'),
    sb.from('cep_monthly_research_tracking').select('project_id').eq('competence',competence)
   ]);
   if(pRes.error)throw pRes.error;if(peopleRes.error)throw peopleRes.error;if(existingRes.error)throw existingRes.error;
   const existing=new Set((existingRes.data||[]).map(x=>x.project_id));
   const people=new Map((peopleRes.data||[]).map(x=>[x.id,x]));
   const active=(pRes.data||[]).filter(p=>!['closed','completed','ended'].includes(String(p.execution_status||'').toLowerCase()));
   const rows=active.filter(p=>!existing.has(p.id)).map(p=>{
    const person=people.get(p.responsible_researcher_id)||{};
    return {project_id:p.id,competence,project_title_snapshot:p.title,protocol_snapshot:p.protocol,researcher_name_snapshot:person.full_name||null,researcher_email_snapshot:person.email||null,ethics_status:p.ethics_status,institutional_status:p.institutional_status,execution_status:p.execution_status,updated_by:currentAdmin.id};
   });
   if(rows.length){const ins=await sb.from('cep_monthly_research_tracking').insert(rows);if(ins.error)throw ins.error}
   note(rows.length?'Lista mensal preparada. '+rows.length+' pesquisa(s) incluída(s).':'A lista já estava preparada; nenhum registro foi duplicado.');
   await loadMonthlyTracking();
  };
  window.cancelMonthlyEntry=function(){const e=$('#monthlyEntry');if(e)e.innerHTML=''};
  window.openMonthlyEntry=function(id){
   const r=(window._monthlyRecords||[]).find(x=>x.id===id);if(!r)return;
   const opts=(items,current)=>items.map(x=>'<option value="'+x[0]+'" '+(x[0]===current?'selected':'')+'>'+x[1]+'</option>').join('');
   const statusEthics=[['not_applicable','Não se aplica'],['not_submitted','Ainda não submetido'],['submitted','Submetido ao CEP externo'],['under_review','Em avaliação'],['approved','Aprovado'],['rejected','Não aprovado'],['adjustments','Aguardando ajustes']];
   const statusInst=[['not_requested','Não solicitada'],['requested','Solicitada'],['in_analysis','Em análise'],['adjustments','Aguardando ajustes'],['authorized','Autorizada'],['denied','Indeferida']];
   const statusExec=[['draft','Não iniciada / planejamento'],['in_progress','Em execução'],['active','Em execução'],['suspended','Suspensa'],['completed','Concluída'],['closed','Encerrada']];
   const withCurrent=(a,v)=>a.some(x=>x[0]===v)?a:(v?[[v,v+' (situação atual)'],...a]:a);
   const email=r.researcher_email_snapshot;
   const subject=encodeURIComponent('Atualização mensal da pesquisa - '+r.project_title_snapshot+' - '+$('#monthlyCompetence').value);
   const body=encodeURIComponent('Prezada(o) pesquisadora(or),\n\nSolicitamos a atualização mensal das informações da pesquisa "'+r.project_title_snapshot+'", referente à competência '+$('#monthlyCompetence').value+'.\n\nPor gentileza, informe as atividades realizadas, eventuais mudanças de situação, dificuldades, produção científica e previsão das próximas etapas.\n\nAtenciosamente,\nComissão de Ética em Pesquisa - HDH');
   const mail=email?'<a class="btn btn-outline btn-small" href="mailto:'+encodeURIComponent(email)+'?subject='+subject+'&body='+body+'">Preparar e-mail de solicitação</a>':'<span class="tag">E-mail do responsável não cadastrado</span>';
   $('#monthlyEntry').innerHTML='<form id="monthlyEntryForm" class="card" style="border:1px solid #C9DCEC;background:#F8FBFE"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><h3 style="margin-bottom:5px">Atualização mensal · '+esc(r.project_title_snapshot)+'</h3><p>'+esc(r.protocol_snapshot||'Sem protocolo')+' · '+esc(r.researcher_name_snapshot||'Responsável não vinculado')+'</p></div>'+mail+'</div><div class="grid grid-3" style="margin-top:14px">'+
    '<label class="field">Situação do contato<select id="mt_contact">'+opts([['pending','Aguardando contato'],['contacted','Contato realizado'],['responded','Retorno recebido'],['no_response','Sem resposta']],r.contact_status)+'</select></label>'+
    '<label class="field">Tramitação ética externa<select id="mt_ethics">'+opts(withCurrent(statusEthics,r.ethics_status),r.ethics_status)+'</select></label>'+
    '<label class="field">Autorização institucional HDH<select id="mt_institution">'+opts(withCurrent(statusInst,r.institutional_status),r.institutional_status)+'</select></label>'+
    '<label class="field">Situação da execução<select id="mt_execution">'+opts(withCurrent(statusExec,r.execution_status),r.execution_status)+'</select></label>'+
    '<label class="field">Data do contato<input id="mt_contactDate" type="date" value="'+(r.contacted_at?String(r.contacted_at).slice(0,10):'')+'"></label>'+
    '<label class="field">Data do retorno<input id="mt_responseDate" type="date" value="'+(r.response_at?String(r.response_at).slice(0,10):'')+'"></label>'+
    '</div><label class="check"><input id="mt_noChange" type="checkbox" '+(r.no_change?'checked':'')+'> Sem alteração em relação ao mês anterior</label>'+
    '<div class="grid grid-2"><label class="field">Atividades realizadas no mês<textarea id="mt_activities" rows="3">'+esc(r.monthly_activities||'')+'</textarea></label><label class="field">Alterações no cronograma<textarea id="mt_timeline" rows="3">'+esc(r.timeline_update||'')+'</textarea></label><label class="field">Atualização da tramitação ética<textarea id="mt_ethicsUpdate" rows="3">'+esc(r.ethics_update||'')+'</textarea></label><label class="field">Atualização da autorização institucional<textarea id="mt_instUpdate" rows="3">'+esc(r.institutional_update||'')+'</textarea></label><label class="field">Produção científica no período<textarea id="mt_production" rows="3">'+esc(r.scientific_production||'')+'</textarea></label><label class="field">Dificuldades, pendências ou intercorrências<textarea id="mt_issues" rows="3">'+esc(r.issues||'')+'</textarea></label><label class="field">Próximas etapas / previsão<textarea id="mt_next" rows="3">'+esc(r.next_steps||'')+'</textarea></label><label class="field" style="grid-column:1/-1">Comentários do acompanhamento<textarea id="mt_notes" rows="4" placeholder="Registre comentários, contatos realizados, esclarecimentos, ocorrências relevantes ou observações da equipe gestora.">'+esc(r.notes||'')+'</textarea></label></div><div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap"><button type="button" class="btn btn-outline btn-small" onclick="cancelMonthlyEntry()">Cancelar</button><button class="btn btn-primary btn-small" type="submit">Salvar atualização mensal</button></div></form>';
   $('#monthlyEntryForm').onsubmit=async e=>{
    e.preventDefault();
    const contact=$('#mt_contact').value, today=new Date().toISOString();
    const contactDate=$('#mt_contactDate').value, responseDate=$('#mt_responseDate').value;
    const payload={contact_status:contact,contacted_at:contactDate?new Date(contactDate+'T12:00:00').toISOString():contact==='contacted'||contact==='responded'?today:r.contacted_at,response_at:responseDate?new Date(responseDate+'T12:00:00').toISOString():contact==='responded'?today:null,no_change:$('#mt_noChange').checked,ethics_status:$('#mt_ethics').value,institutional_status:$('#mt_institution').value,execution_status:$('#mt_execution').value,monthly_activities:$('#mt_activities').value,timeline_update:$('#mt_timeline').value,ethics_update:$('#mt_ethicsUpdate').value,institutional_update:$('#mt_instUpdate').value,scientific_production:$('#mt_production').value,issues:$('#mt_issues').value,next_steps:$('#mt_next').value,notes:$('#mt_notes').value,updated_by:currentAdmin.id,updated_at:today};
    const saved=await sb.from('cep_monthly_research_tracking').update(payload).eq('id',id).select().single();
    if(saved.error){note('Não foi possível salvar a atualização: '+saved.error.message,true);return}
    const patch=await sb.from('cep_research_projects').update({ethics_status:payload.ethics_status,institutional_status:payload.institutional_status,execution_status:payload.execution_status,updated_at:today}).eq('id',r.project_id);
    if(patch.error){note('Atualização mensal salva, mas não foi possível atualizar a situação atual da ficha: '+patch.error.message,true);await loadMonthlyTracking();return}
    note('Atualização mensal salva. A ficha atual da pesquisa foi sincronizada e o histórico da competência foi preservado.');
    await loadMonthlyTracking();
   };
   $('#monthlyEntry').scrollIntoView({behavior:'smooth',block:'nearest'});
  };
  window.closeMonthlyCycle=async function(){
   const records=window._monthlyRecords||[];
   if(!records.length)return;
   const unfinished=records.filter(x=>['pending','contacted'].includes(x.contact_status));
   if(unfinished.length){note('Ainda há '+unfinished.length+' pesquisa(s) sem retorno ou sem registro de tentativa de contato. Atualize essas situações antes de fechar o mês.',true);return}
   if(!confirm('Fechar a competência '+$('#monthlyCompetence').value+'? Os registros mensais ficarão preservados como histórico.'))return;
   const r=await sb.from('cep_monthly_research_tracking').update({closed_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('competence',$('#monthlyCompetence').value+'-01');
   if(r.error){note(r.error.message,true);return}note('Competência fechada. O histórico mensal foi preservado.');await loadMonthlyTracking();
  };
  window.reopenMonthlyCycle=async function(){
   if(!confirm('Reabrir esta competência para correções?'))return;
   const r=await sb.from('cep_monthly_research_tracking').update({closed_at:null,updated_at:new Date().toISOString()}).eq('competence',$('#monthlyCompetence').value+'-01');
   if(r.error){note(r.error.message,true);return}note('Competência reaberta.');await loadMonthlyTracking();
  };
  try{await loadMonthlyTracking()}catch(e){$('#monthlyList').innerHTML=err(e)}
 }
 async function researchers(){
  const data=await q('cep_researchers',role()==='admin'?'*':'id,full_name,researcher_type,institution,hdh_sector,public_profile,public_bio,orcid','full_name');
  page('advResearchers','Cadastro de pesquisadores');
  $('#workspaceBody').insertAdjacentHTML('beforeend','<p class="section-subtitle">Cadastro institucional de pesquisadores internos e externos. Dados pessoais permanecem restritos; somente mini currículo e identificadores expressamente autorizados podem ser exibidos publicamente.</p>'+
  (role()==='admin'?'<form id="researcherForm" class="card"><h3>Novo pesquisador</h3><div class="grid grid-3"><label class="field">Nome completo *<input id="r_name" required></label><label class="field">Tipo *<select id="r_type"><option value="Interno">Interno</option><option value="Externo">Externo</option></select></label><label class="field">Instituição de vínculo<input id="r_inst"></label><label class="field">E-mail *<input id="r_email" type="email" required></label><label class="field">CPF *<input id="r_cpf" required></label><label class="field">Matrícula<input id="r_reg"></label><label class="field">Conselho profissional<input id="r_council"></label><label class="field">Data de nascimento<input id="r_birth" type="date"></label><label class="field">Idade<input id="r_age" type="number" min="0"></label><label class="field">RG<input id="r_rg"></label><label class="field">Naturalidade<input id="r_nat"></label><label class="field">Nacionalidade<input id="r_national"></label><label class="field">Endereço<input id="r_address"></label><label class="field">CEP<input id="r_postal"></label><label class="field">Telefone<input id="r_phone"></label><label class="field">Formação / titulação<input id="r_education"></label><label class="field">Vínculo institucional<input id="r_employment"></label><label class="field">Setor HDH<input id="r_sector"></label><label class="field">ORCID<input id="r_orcid" placeholder="0000-0000-0000-0000"></label><label class="field">Perfil público autorizado?<select id="r_public"><option value="false">Não</option><option value="true">Sim, autorizado</option></select></label><label class="field" style="grid-column:1/-1">Mini currículo / apresentação pública<textarea id="r_bio" rows="3"></textarea></label><label class="field" style="grid-column:1/-1">Comprovante de autorização para divulgação pública<input id="r_consent" type="file" accept=".pdf,.jpg,.jpeg,.png"></label></div><button class="btn btn-primary" style="margin-top:12px">Cadastrar pesquisador</button></form>':'<div class="notice">Consulta de cadastro. A inclusão e alteração de dados pessoais é reservada ao administrador principal.</div>')+
  '<div class="card"><h3>Pesquisadores cadastrados · '+data.length+'</h3><div class="table-wrap"><table><thead><tr><th>Nome</th><th>Tipo</th><th>Instituição</th><th>Setor HDH</th><th>Divulgação pública</th><th>Ações</th></tr></thead><tbody>'+data.map(r=>'<tr><td>'+esc(r.full_name)+'</td><td>'+esc(r.researcher_type)+'</td><td>'+esc(r.institution||'—')+'</td><td>'+esc(r.hdh_sector||'—')+'</td><td>'+(r.public_profile?'Autorizado':'Privado')+'</td><td>'+(role()==='admin'?'<button type="button" class="btn btn-outline btn-small" onclick="editResearcherPublic('+JSON.stringify(r.id)+')">Editar perfil</button> '+(r.public_profile?'<button type="button" class="btn btn-outline btn-small" onclick="revokeResearcherPublic('+JSON.stringify(r.id)+')">Revogar divulgação</button>':'')+(r.public_consent_document_path?' <button type="button" class="btn btn-outline btn-small" onclick="openProjectDocument('+JSON.stringify(r.public_consent_document_path).replace(/'/g,'&#39;')+')">Comprovante</button>':'')+(role()==='admin'?' <button type="button" class="btn btn-outline btn-small" onclick="startResearcherConsentUpload('+JSON.stringify(r.id)+')">Atualizar comprovante / autorizar</button>':''):'—')+'</td></tr>').join('')+'</tbody></table></div></div>');
  if(role()==='admin')$('#researcherForm').onsubmit=async e=>{e.preventDefault();const p={full_name:$('#r_name').value.trim(),researcher_type:$('#r_type').value,institution:$('#r_inst').value,email:$('#r_email').value.trim(),cpf:$('#r_cpf').value.replace(/\D/g,''),registration_number:$('#r_reg').value,professional_council:$('#r_council').value,birth_date:$('#r_birth').value||null,age:$('#r_age').value?Number($('#r_age').value):null,identity_rg:$('#r_rg').value,naturality:$('#r_nat').value,nationality:$('#r_national').value,address:$('#r_address').value,postal_code:$('#r_postal').value,phone:$('#r_phone').value,course_education:$('#r_education').value,employment_link:$('#r_employment').value,hdh_sector:$('#r_sector').value,orcid:$('#r_orcid').value,public_profile:false,public_bio:$('#r_bio').value};const consent=$('#r_consent').files[0];if($('#r_public').value==='true'&&!consent){note('Anexe o comprovante de autorização antes de publicar o perfil.',true);return}const r=await sb.from('cep_researchers').insert(p).select('id').single();if(r.error){note(r.error.message,true);return}if($('#r_public').value==='true'){const path='researchers/'+r.data.id+'/public-consent/'+Date.now()+'_'+consent.name.replace(/[^\w.-]/g,'_');const up=await sb.storage.from('cep-private-documents').upload(path,consent,{upsert:false});if(up.error){note('Cadastro criado, mas o comprovante não foi enviado; o perfil permanece privado: '+up.error.message,true);researchers();return}const pub=await sb.from('cep_researchers').update({public_profile:true,public_consent_document_path:path}).eq('id',r.data.id);if(pub.error){note('Comprovante enviado, mas não foi possível publicar o perfil: '+pub.error.message,true);researchers();return}}note('Pesquisador cadastrado.');researchers()};
  window.editResearcherPublic=async id=>{const r=data.find(x=>x.id===id);if(!r)return;const bio=prompt('Mini currículo / apresentação pública:',r.public_bio||'');if(bio===null)return;const orcid=prompt('ORCID (opcional):',r.orcid||'');if(orcid===null)return;const consent=confirm('Deseja manter a autorização de divulgação pública atualmente registrada? Se ela já foi revogada pelo pesquisador, escolha Não.');if(consent&&r.public_profile&&!r.public_consent_document_path){note('Não é possível manter publicação sem comprovante de autorização.',true);return}const patch={public_bio:bio,orcid:orcid.trim()||null};if(consent&&r.public_profile)patch.public_profile=true;const up=await sb.from('cep_researchers').update(patch).eq('id',id);if(up.error){note('Não foi possível atualizar o perfil: '+up.error.message,true);return}note('Perfil público atualizado.');researchers()};
  window.startResearcherConsentUpload=id=>{if(role()!=='admin'){note('Somente o administrador principal pode alterar a autorização pública.',true);return}const input=document.createElement('input');input.type='file';input.accept='.pdf,.jpg,.jpeg,.png';input.onchange=async()=>{const file=input.files?.[0];if(!file)return;if(file.size>10*1024*1024){note('O comprovante deve ter até 10 MB.',true);return}const path='researchers/'+id+'/public-consent/'+Date.now()+'_'+file.name.replace(/[^\w.-]/g,'_');const up=await sb.storage.from('cep-private-documents').upload(path,file,{upsert:false});if(up.error){note('Falha ao enviar comprovante: '+up.error.message,true);return}const saved=await sb.from('cep_researchers').update({public_consent_document_path:path,public_profile:true}).eq('id',id);if(saved.error){note('Comprovante enviado, mas não foi possível atualizar o cadastro: '+saved.error.message,true);return}note('Comprovante atualizado e perfil autorizado para divulgação.');researchers()};input.click()};
  window.revokeResearcherPublic=async id=>{if(!confirm('Retirar este perfil da página pública? O cadastro e o comprovante serão preservados para histórico.'))return;const up=await sb.from('cep_researchers').update({public_profile:false}).eq('id',id);if(up.error){note('Não foi possível revogar a divulgação: '+up.error.message,true);return}note('Perfil retirado da área pública. Cadastro e comprovante preservados.');researchers()};
 }
  async function reviews(){
  const [projects,docs,checks]=await Promise.all([q('cep_research_projects','id,title,protocol','title'),q('cep_project_documents','*','uploaded_at'),q('cep_document_reviews')]);
  page('advReviews','Análise documental e checklist');
  $('#workspaceBody').insertAdjacentHTML('beforeend','<p class="section-subtitle">Checklist técnico-documental do HDH. Esta etapa é administrativa e não substitui a avaliação ética do CEP responsável/Plataforma Brasil.</p><div class="card"><form id="reviewForm"><div class="grid grid-2"><label class="field">Pesquisa<select id="rv_project" required>'+projects.map(p=>'<option value="'+p.id+'">'+esc(p.title)+' · '+esc(p.protocol||'sem protocolo')+'</option>').join('')+'</select></label><label class="field">Documento<select id="rv_doc"><option value="">Checklist geral</option>'+docs.map(d=>'<option value="'+d.id+'">'+esc(d.title)+' · v'+d.version+'</option>').join('')+'</select></label><label class="field">Item de verificação *<input id="rv_item" required placeholder="Ex.: TCLE contém contatos e riscos"></label><label class="field">Resultado<select id="rv_status"><option value="pending">Pendente</option><option value="ok">Conforme</option><option value="correction_required">Necessita ajuste</option><option value="missing">Ausente</option><option value="not_applicable">Não se aplica</option></select></label><label class="field" style="grid-column:1/-1">Observação / orientação<textarea id="rv_notes" rows="3"></textarea></label></div><button class="btn btn-primary" style="margin-top:12px">Registrar verificação</button></form></div><div class="card"><h3>Verificações registradas · '+checks.length+'</h3><div class="table-wrap"><table><thead><tr><th>Pesquisa</th><th>Item</th><th>Resultado</th><th>Observação</th><th>Data</th></tr></thead><tbody>'+checks.map(c=>'<tr><td>'+esc(projects.find(p=>p.id===c.project_id)?.title||c.project_id)+'</td><td>'+esc(c.checklist_item)+'</td><td>'+esc(c.status)+'</td><td>'+esc(c.notes||'—')+'</td><td>'+new Date(c.created_at).toLocaleDateString('pt-BR')+'</td></tr>').join('')+'</tbody></table></div></div>');
  $('#reviewForm').onsubmit=async e=>{e.preventDefault();const p={project_id:$('#rv_project').value,document_id:$('#rv_doc').value||null,checklist_item:$('#rv_item').value.trim(),status:$('#rv_status').value,notes:$('#rv_notes').value,reviewer_id:currentAdmin.id,reviewed_at:new Date().toISOString()};const r=await sb.from('cep_document_reviews').insert(p);if(r.error){note(r.error.message,true);return}if(p.document_id){const statusMap={ok:'accepted',correction_required:'rejected',missing:'rejected',not_applicable:'accepted'};const mapped=statusMap[p.status];if(mapped){const d=await sb.from('cep_project_documents').update({status:mapped,reviewed_by:currentAdmin.id,reviewed_at:new Date().toISOString(),notes:p.notes}).eq('id',p.document_id);if(d.error){note('Verificação salva, mas não foi possível atualizar a situação do documento: '+d.error.message,true);return}}}reviews()};
 }
 async function team(){
  const [projects,people,links]=await Promise.all([q('cep_research_projects','id,title,protocol','title'),q('cep_researchers','id,full_name,researcher_type','full_name'),q('cep_project_team')]);
  page('advTeam','Equipe de pesquisa e vínculos');
  $('#workspaceBody').insertAdjacentHTML('beforeend','<p class="section-subtitle">Vincule pesquisadores a projetos, registre a função e mantenha histórico de solicitações, aprovações e encerramentos de vínculo.</p><form id="teamForm" class="card"><div class="grid grid-3"><label class="field">Pesquisa<select id="tm_project" required>'+projects.map(p=>'<option value="'+p.id+'">'+esc(p.title)+'</option>').join('')+'</select></label><label class="field">Pesquisador<select id="tm_person" required>'+people.map(p=>'<option value="'+p.id+'">'+esc(p.full_name)+' · '+esc(p.researcher_type)+'</option>').join('')+'</select></label><label class="field">Papel na pesquisa<input id="tm_role" required placeholder="Pesquisador, orientador, colaborador..."></label><label class="field">Início<input id="tm_start" type="date"></label><label class="field">Fim previsto<input id="tm_end" type="date"></label><label class="field">Comprovante de vínculo<input id="tm_proof" type="file" accept=".pdf,.png,.jpg,.jpeg"></label></div><button class="btn btn-primary" style="margin-top:12px">Criar vínculo</button></form><div class="card"><h3>Vínculos e solicitações · '+links.length+'</h3><div class="table-wrap"><table><thead><tr><th>Projeto</th><th>Pesquisador</th><th>Função</th><th>Situação</th><th>Período</th><th>Ação</th></tr></thead><tbody>'+links.map(l=>'<tr><td>'+esc(projects.find(p=>p.id===l.project_id)?.title||l.project_id)+'</td><td>'+esc(people.find(p=>p.id===l.researcher_id)?.full_name||l.researcher_id)+'</td><td>'+esc(l.role)+'</td><td>'+esc(l.status)+'</td><td>'+esc(l.start_date||'—')+' a '+esc(l.end_date||'—')+'</td><td>'+(['pending','active'].includes(l.status)?'<button class="btn btn-outline btn-small" onclick="updateResearchLink(\''+l.id+'\',\''+(l.status==='pending'?'active':'ended')+'\')">'+(l.status==='pending'?'Aprovar':'Encerrar')+'</button>':'—')+'</td></tr>').join('')+'</tbody></table></div></div>');
  $('#teamForm').onsubmit=async e=>{e.preventDefault();let path=null,file=$('#tm_proof').files[0];if(file){path=$('#tm_project').value+'/vinculos/'+Date.now()+'_'+file.name.replace(/[^\w.-]/g,'_');let up=await sb.storage.from('cep-private-documents').upload(path,file,{upsert:false});if(up.error){note(up.error.message,true);return}}const r=await sb.from('cep_project_team').insert({project_id:$('#tm_project').value,researcher_id:$('#tm_person').value,role:$('#tm_role').value,status:'active',start_date:$('#tm_start').value||null,end_date:$('#tm_end').value||null,requested_by:currentAdmin.id,approved_by:currentAdmin.id,approved_at:new Date().toISOString(),proof_document_path:path});if(r.error){note(r.error.message,true);return}team()};
  window.updateResearchLink=async(id,status)=>{if(!admin()&&status==='active'){note('Somente administrador pode aprovar vínculos.',true);return}const r=await sb.from('cep_project_team').update({status,approved_by:currentAdmin.id,approved_at:new Date().toISOString()}).eq('id',id);if(r.error){note(r.error.message,true);return}team()};
 }
 async function follow(){
  const [projects,updates,closures,milestones]=await Promise.all([q('cep_research_projects','id,title,protocol,execution_status,closed_at','title'),q('cep_project_updates'),q('cep_project_closures','*','requested_at'),q('cep_project_milestones')]);
  page('advFollow','Acompanhamento, alterações e encerramento');
  $('#workspaceBody').insertAdjacentHTML('beforeend','<p class="section-subtitle">Registre relatórios parciais, alterações, intercorrências, prorrogações, suspensões e encerramentos, mantendo o histórico vinculado à pesquisa.</p><div class="grid grid-2"><form id="updateForm" class="card"><h3>Nova atualização / ocorrência</h3><label class="field">Pesquisa<select id="fu_project">'+projects.map(p=>'<option value="'+p.id+'">'+esc(p.title)+'</option>').join('')+'</select></label><label class="field">Tipo<select id="fu_type"><option value="progress_report">Relatório parcial</option><option value="amendment">Emenda / alteração</option><option value="incident">Intercorrência</option><option value="extension">Prorrogação</option><option value="suspension">Suspensão</option><option value="resumption">Retomada</option><option value="deviation">Desvio de protocolo</option><option value="other">Outro</option></select></label><label class="field">Título *<input id="fu_title" required></label><label class="field">Descrição<textarea id="fu_desc"></textarea></label><label class="field">Data de referência<input id="fu_date" type="date"></label><button class="btn btn-primary">Registrar atualização</button></form><form id="closureForm" class="card"><h3>Solicitar encerramento</h3><label class="field">Pesquisa<select id="cl_project">'+projects.map(p=>'<option value="'+p.id+'">'+esc(p.title)+'</option>').join('')+'</select></label><label class="field">Resumo dos resultados<textarea id="cl_results" rows="4"></textarea></label><label class="field">Relatório final<input id="cl_file" type="file" accept=".pdf,.doc,.docx"></label><label class="field">Observações<textarea id="cl_notes"></textarea></label><button class="btn btn-primary">Registrar solicitação de encerramento</button></form></div><div class="card"><h3>Histórico de atualizações · '+updates.length+'</h3>'+updates.map(u=>'<p><b>'+esc(u.title)+'</b> · '+esc(u.update_type)+' · '+esc(u.status)+'<br><small>'+esc(projects.find(p=>p.id===u.project_id)?.title||'')+' · '+esc(u.effective_date||'')+'</small><br>'+esc(u.description||'')+(u.document_path?' <button class="btn btn-outline btn-small" onclick="openProjectDocument('+JSON.stringify(u.document_path).replace(/'/g,'&#39;')+')">Abrir anexo</button>':'')+'</p>').join('')+'</div><div class="card"><h3>Encerramentos · '+closures.length+'</h3>'+closures.map(c=>'<p>'+esc(projects.find(p=>p.id===c.project_id)?.title||c.project_id)+' · '+esc(c.status)+' · '+esc(c.results_summary||'')+(c.final_report_path?' <button class="btn btn-outline btn-small" onclick="openProjectDocument('+JSON.stringify(c.final_report_path).replace(/'/g,'&#39;')+')">Abrir relatório final</button>':'')+(c.status!=='closed'&&admin()?' <button class="btn btn-outline btn-small" onclick="approveProjectClosure(\''+c.id+'\',\''+c.project_id+'\')">Concluir encerramento</button>':'')+'</p>').join('')+'</div><div class="card"><h3>Cronograma / marcos · '+milestones.length+'</h3>'+milestones.map(m=>'<p>'+esc(projects.find(p=>p.id===m.project_id)?.title||'')+' · '+esc(m.title)+' · '+esc(m.due_date||'sem prazo')+' · '+esc(m.status)+'</p>').join('')+'</div>');
  $('#updateForm').onsubmit=async e=>{e.preventDefault();const r=await sb.from('cep_project_updates').insert({project_id:$('#fu_project').value,update_type:$('#fu_type').value,title:$('#fu_title').value,description:$('#fu_desc').value,effective_date:$('#fu_date').value||null,submitted_by:currentAdmin.id,status:'submitted'});if(r.error){note(r.error.message,true);return}follow()};
  $('#closureForm').onsubmit=async e=>{e.preventDefault();let path=null,f=$('#cl_file').files[0];if(f){path=$('#cl_project').value+'/encerramento/'+Date.now()+'_'+f.name.replace(/[^\w.-]/g,'_');let up=await sb.storage.from('cep-private-documents').upload(path,f,{upsert:false});if(up.error){note(up.error.message,true);return}}const r=await sb.from('cep_project_closures').insert({project_id:$('#cl_project').value,final_report_path:path,results_summary:$('#cl_results').value,notes:$('#cl_notes').value,status:'submitted',submitted_by:currentAdmin.id});if(r.error){note(r.error.message,true);return}follow()};
  window.approveProjectClosure=async(id,pid)=>{if(!admin()){note('Somente administrador pode concluir o encerramento.',true);return}const now=new Date().toISOString();const pr=await sb.from('cep_research_projects').select('protocol').eq('id',pid).single();if(pr.error){note(pr.error.message,true);return}const a=await sb.from('cep_project_closures').update({status:'closed',closed_at:now,closed_by:currentAdmin.id}).eq('id',id);if(a.error){note(a.error.message,true);return}const b=await sb.from('cep_research_projects').update({execution_status:'completed',closed_at:now,closed_by:currentAdmin.id}).eq('id',pid);if(b.error){note(b.error.message,true);return}const active=await sb.from('cep_project_team').update({status:'ended',end_date:now.slice(0,10)}).eq('project_id',pid).eq('status','active');if(active.error){note('Pesquisa encerrada, mas houve falha ao encerrar vínculos ativos: '+active.error.message,true);return}const pending=await sb.from('cep_project_team').update({status:'denied'}).eq('project_id',pid).eq('status','pending');if(pending.error){note('Pesquisa encerrada, mas houve falha ao concluir solicitações pendentes: '+pending.error.message,true);return}if(pr.data.protocol){const legacy=await sb.from('cep_researcher_projects').update({status:'Encerrado',end_date:now.slice(0,10),updated_at:now}).eq('project_protocol',pr.data.protocol).eq('status','Ativo');if(legacy.error){note('Pesquisa encerrada; revisar vínculos legados: '+legacy.error.message,true);return}}follow()};
 }
 async function committeeManagement(){
  const [members,people]=await Promise.all([q('cep_committee_members','id,researcher_id,full_name,email,role,term_start,term_end,status','full_name'),q('cep_researchers','id,full_name','full_name')]);
  page('advCommittee','Composição da Comissão');
  const options='<option value="">Sem vínculo com cadastro de pesquisador</option>'+people.map(p=>'<option value="'+p.id+'">'+esc(p.full_name)+'</option>').join('');
  $('#workspaceBody').insertAdjacentHTML('beforeend','<p class="section-subtitle">Cadastro institucional da composição pública da Comissão. A publicação é sincronizada automaticamente com a área pública. Este cadastro não concede permissões de acesso ao portal.</p>'+
   '<form id="committeeForm" class="card"><h3 id="committeeFormTitle">Cadastrar integrante</h3><input id="cm_id" type="hidden"><div class="grid grid-3"><label class="field">Nome completo *<input id="cm_name" required maxlength="200"></label><label class="field">Função na Comissão *<input id="cm_role" required maxlength="160" placeholder="Coordenação, membro, representante..."></label><label class="field">E-mail institucional<input id="cm_email" type="email" maxlength="254"></label><label class="field">Vincular pesquisador cadastrado<select id="cm_researcher">'+options+'</select></label><label class="field">Início do mandato<input id="cm_start" type="date"></label><label class="field">Fim do mandato<input id="cm_end" type="date"></label><label class="field">Situação<select id="cm_status"><option value="active">Ativo e publicado</option><option value="inactive">Inativo / não publicado</option></select></label></div><div class="form-actions"><button class="btn btn-primary">Salvar integrante</button><button type="button" class="btn btn-outline" id="cm_cancel">Limpar formulário</button></div></form>'+
   '<div class="card"><h3>Integrantes cadastrados · '+members.length+'</h3><div class="table-wrap"><table><thead><tr><th>Nome</th><th>Função</th><th>Mandato</th><th>Situação</th><th>Ações</th></tr></thead><tbody>'+members.map(m=>'<tr><td>'+esc(m.full_name)+'</td><td>'+esc(m.role)+'</td><td>'+esc(m.term_start||'—')+' a '+esc(m.term_end||'—')+'</td><td>'+esc(m.status==='active'?'Ativo':'Inativo')+'</td><td><button type="button" class="btn btn-outline btn-small" onclick="editCommitteeMember('+JSON.stringify(m.id)+')">Editar</button> <button type="button" class="btn btn-outline btn-small" onclick="toggleCommitteeMember('+JSON.stringify(m.id)+','+JSON.stringify(m.status)+')">'+(m.status==='active'?'Retirar da página pública':'Publicar')+'</button></td></tr>').join('')+'</tbody></table></div></div>');
  const reset=()=>{const form=$('#committeeForm');form.reset();$('#cm_id').value='';$('#committeeFormTitle').textContent='Cadastrar integrante'};
  $('#cm_cancel').onclick=reset;
  window.editCommitteeMember=id=>{const m=members.find(x=>x.id===id);if(!m)return;$('#cm_id').value=m.id;$('#cm_name').value=m.full_name||'';$('#cm_role').value=m.role||'';$('#cm_email').value=m.email||'';$('#cm_researcher').value=m.researcher_id||'';$('#cm_start').value=m.term_start||'';$('#cm_end').value=m.term_end||'';$('#cm_status').value=m.status||'active';$('#committeeFormTitle').textContent='Editar integrante';$('#committeeForm').scrollIntoView({behavior:'smooth',block:'start'})};
  window.toggleCommitteeMember=async(id,status)=>{const r=await sb.from('cep_committee_members').update({status:status==='active'?'inactive':'active'}).eq('id',id);if(r.error){note('Não foi possível atualizar a publicação: '+r.error.message,true);return}note('Situação do integrante atualizada.');committeeManagement()};
  $('#committeeForm').onsubmit=async e=>{e.preventDefault();const id=$('#cm_id').value;const payload={full_name:$('#cm_name').value.trim(),role:$('#cm_role').value.trim(),email:$('#cm_email').value.trim()||null,researcher_id:$('#cm_researcher').value||null,term_start:$('#cm_start').value||null,term_end:$('#cm_end').value||null,status:$('#cm_status').value};if(payload.term_start&&payload.term_end&&payload.term_end<payload.term_start){note('O fim do mandato não pode anteceder o início.',true);return}const r=id?await sb.from('cep_committee_members').update(payload).eq('id',id):await sb.from('cep_committee_members').insert(payload);if(r.error){note('Não foi possível salvar integrante: '+r.error.message,true);return}note('Composição da Comissão atualizada.');committeeManagement()};
 }
 async function publicContent(){
  const [contents,faq,res,training]=await Promise.all([q('cep_public_content'),q('cep_faq','*','position'),q('cep_resources'),q('cep_trainings')]);
  page('advPublic','Conteúdo e serviços do portal público');
  const guide=contents.find(c=>c.content_type==='document'&&c.payload?.kind==='researcher_guide');
  const staticGuide=document.querySelector('#guideStaticContent');let initialGuideText='';if(staticGuide){const clone=staticGuide.cloneNode(true);clone.style.cssText='display:block;position:absolute;left:-100000px;top:0;width:900px';document.body.appendChild(clone);initialGuideText=clone.innerText||'';clone.remove()}const guideText=guide?.description||initialGuideText;
  const rows=(label,table,items,titleField,summary,fields)=>'<section class="card" style="margin:14px 0"><h3>'+label+' · '+items.length+'</h3><div class="table-wrap"><table><thead><tr><th>Registro</th><th>Situação</th><th>Ações</th></tr></thead><tbody>'+items.map(x=>'<tr><td><strong>'+esc(x[titleField])+'</strong><br><small>'+esc(summary(x))+'</small></td><td>'+(x.published?'Publicado':'Rascunho / arquivado')+'</td><td><button type="button" class="btn btn-outline btn-small" onclick="editPortalContent('+JSON.stringify(table)+','+JSON.stringify(x.id)+','+JSON.stringify(fields)+')">Editar</button> <button type="button" class="btn btn-outline btn-small" onclick="togglePortalContent('+JSON.stringify(table)+','+JSON.stringify(x.id)+','+JSON.stringify(!!x.published)+')">'+(x.published?'Despublicar':'Publicar')+'</button></td></tr>').join('')+'</tbody></table></div></section>';
  $('#workspaceBody').insertAdjacentHTML('beforeend','<p class="section-subtitle">Gerencie informações públicas, perguntas frequentes, biblioteca e capacitações. Registros retirados da publicação permanecem preservados no banco. A produção científica é cadastrada exclusivamente em Gestão Científica.</p>'+
   '<form id="guideForm" class="card"><h3>Guia do pesquisador</h3><p class="section-subtitle">Texto de orientação institucional. A edição será armazenada como conteúdo administrável, sem alterar o fluxo de submissão ou a tramitação ética.</p><label class="field">Texto do guia<textarea id="guideText" rows="12" required placeholder="Insira as orientações oficiais do Guia do Pesquisador...">'+esc(guideText)+'</textarea></label><label class="field">Publicar guia<select id="guidePublished"><option value="true" '+(guide?.published!==false?'selected':'')+'>Sim</option><option value="false" '+(guide?.published===false?'selected':'')+'>Não</option></select></label><button class="btn btn-primary">Salvar guia</button></form>'+
   '<form id="contentForm" class="card" style="margin:14px 0"><h3>Novo conteúdo institucional</h3><label class="field">Título *<input id="pc_title" required></label><label class="field">Descrição / conteúdo<textarea id="pc_desc" rows="4"></textarea></label><label class="field">Link público<input id="pc_url" type="url"></label><label class="field">Publicar<select id="pc_pub"><option value="false">Não</option><option value="true">Sim</option></select></label><button class="btn btn-primary">Cadastrar conteúdo</button></form>'+
   '<form id="faqForm" class="card" style="margin:14px 0"><h3>Nova pergunta frequente</h3><label class="field">Pergunta *<input id="faq_q" required></label><label class="field">Resposta *<textarea id="faq_a" required rows="4"></textarea></label><label class="field">Categoria<select id="faq_cat" required><option value="">Selecione uma categoria</option><option>Informações institucionais sobre o CEP</option><option>Competências e funcionamento da Comissão</option><option>Quem pode pesquisar no HDH</option><option>Cadastro e perfil de pesquisador</option><option>Vínculo institucional e equipe de pesquisa</option><option>Submissão de projetos</option><option>Plataforma Brasil</option><option>Documentação obrigatória</option><option>Projeto de pesquisa e protocolo</option><option>Termo de Consentimento Livre e Esclarecido (TCLE)</option><option>Termo de Assentimento e participação de menores</option><option>Riscos, benefícios e proteção dos participantes</option><option>Autorização institucional</option><option>Avaliação ética e pareceres</option><option>Pendências e respostas ao parecer</option><option>Emendas e alterações do projeto</option><option>Notificações e eventos adversos</option><option>Relatórios parciais e finais</option><option>Prazos e calendário de reuniões</option><option>Execução, acompanhamento e encerramento da pesquisa</option><option>Pesquisas multicêntricas e coparticipantes</option><option>Resultados e divulgação científica</option><option>Capacitações e eventos</option><option>Documentos, modelos e biblioteca</option><option>Acesso ao portal e suporte técnico</option><option>Contato e atendimento</option><option>Outros assuntos</option></select></label><label class="field">Publicar<select id="faq_pub"><option value="true">Sim</option><option value="false">Não</option></select></label><button class="btn btn-primary">Cadastrar FAQ</button></form>'+
   '<form id="resourceForm" class="card" style="margin:14px 0"><h3>Biblioteca / modelos</h3><label class="field">Título<input id="rs_title" required></label><label class="field">Descrição<textarea id="rs_desc"></textarea></label><label class="field">Tipo<select id="rs_type" required><option value="">Selecione o tipo</option><option>Formulário</option><option>Modelo de documento</option><option>Projeto de pesquisa – modelo</option><option>Termo de Consentimento Livre e Esclarecido (TCLE)</option><option>Termo de Assentimento</option><option>Termo de autorização institucional</option><option>Declaração</option><option>Ofício</option><option>Carta de anuência</option><option>Folha de rosto</option><option>Instrumento de coleta de dados</option><option>Questionário / roteiro de entrevista</option><option>Checklist</option><option>Manual</option><option>Guia / orientação</option><option>Fluxograma</option><option>Procedimento operacional padrão (POP)</option><option>Regimento / regulamento</option><option>Resolução / normativa</option><option>Legislação</option><option>Nota técnica</option><option>Comunicado institucional</option><option>Calendário / cronograma</option><option>Material de capacitação</option><option>Apresentação</option><option>Publicação científica</option><option>Relatório</option><option>Outro documento</option></select></label><label class="field">URL pública<input id="rs_url" type="url"></label><label class="field">Publicar<select id="rs_pub"><option value="false">Não</option><option value="true">Sim</option></select></label><button class="btn btn-primary">Cadastrar recurso</button></form>'+
   '<form id="trainingForm" class="card" style="margin:14px 0"><h3>Capacitação / evento</h3><label class="field">Título<input id="tr_title" required></label><label class="field">Descrição<textarea id="tr_desc"></textarea></label><label class="field">Formato<select id="tr_format" required><option value="">Selecione o formato</option><option value="Presencial">Presencial</option><option value="On-line">On-line</option><option value="Híbrido">Híbrido</option></select></label><label class="field">Data e hora<input id="tr_date" type="datetime-local"></label><label class="field">Mais informações (URL)<input id="tr_url" type="url"></label><label class="field">Publicar<select id="tr_pub"><option value="false">Não</option><option value="true">Sim</option></select></label><button class="btn btn-primary">Cadastrar capacitação</button></form>'+
'+
   rows('Conteúdo institucional','cep_public_content',contents.filter(x=>x.payload?.kind!=='researcher_guide'),'title',x=>x.content_type+' · '+(x.public_url||'sem link'),['title','description','public_url'])+
   rows('Perguntas frequentes','cep_faq',faq,'question',x=>x.category||'Sem categoria',['question','answer','category'])+
   rows('Biblioteca','cep_resources',res,'title',x=>x.resource_type||'Sem tipo',['title','description','resource_type','public_url'])+
   rows('Capacitações e agenda científica','cep_trainings',training,'title',x=>(x.format||'')+' · '+(x.starts_at||'sem data'),['title','description','format','starts_at','registration_url','materials_url']));
  $('#guideForm').onsubmit=async e=>{e.preventDefault();const payload={content_type:'document',title:'Guia do pesquisador',description:$('#guideText').value,published:$('#guidePublished').value==='true',payload:{kind:'researcher_guide'},updated_at:new Date().toISOString()};const r=guide?await sb.from('cep_public_content').update(payload).eq('id',guide.id):await sb.from('cep_public_content').insert(payload);if(r.error){note('Não foi possível salvar o Guia: '+r.error.message,true);return}note('Guia do pesquisador salvo.');publicContent()};
  $('#contentForm').onsubmit=async e=>{e.preventDefault();const r=await sb.from('cep_public_content').insert({content_type:'document',title:$('#pc_title').value.trim(),description:$('#pc_desc').value,public_url:$('#pc_url').value.trim()||null,published:$('#pc_pub').value==='true',payload:{}});if(r.error){note(r.error.message,true);return}note('Conteúdo cadastrado.');publicContent()};
  $('#faqForm').onsubmit=async e=>{e.preventDefault();const r=await sb.from('cep_faq').insert({question:$('#faq_q').value.trim(),answer:$('#faq_a').value,category:$('#faq_cat').value.trim()||null,published:$('#faq_pub').value==='true'});if(r.error){note(r.error.message,true);return}note('Pergunta frequente cadastrada.');publicContent()};
  $('#resourceForm').onsubmit=async e=>{e.preventDefault();const r=await sb.from('cep_resources').insert({title:$('#rs_title').value.trim(),description:$('#rs_desc').value,resource_type:$('#rs_type').value.trim(),public_url:$('#rs_url').value.trim()||null,published:$('#rs_pub').value==='true'});if(r.error){note(r.error.message,true);return}note('Recurso cadastrado.');publicContent()};
  $('#trainingForm').onsubmit=async e=>{e.preventDefault();const r=await sb.from('cep_trainings').insert({title:$('#tr_title').value.trim(),description:$('#tr_desc').value,format:$('#tr_format').value,starts_at:$('#tr_date').value?new Date($('#tr_date').value).toISOString():null,registration_url:$('#tr_url').value.trim()||null,materials_url:null,published:$('#tr_pub').value==='true'});if(r.error){note(r.error.message,true);return}note('Capacitação cadastrada.');publicContent()};
  window.togglePortalContent=async(table,id,published)=>{if(!['cep_public_content','cep_faq','cep_resources','cep_trainings'].includes(table))return;const r=await sb.from(table).update({published:!published}).eq('id',id);if(r.error){note('Não foi possível alterar a publicação: '+r.error.message,true);return}note('Situação de publicação atualizada.');publicContent()};
  window.editPortalContent=async(table,id,fields)=>{if(!['cep_public_content','cep_faq','cep_resources','cep_trainings'].includes(table))return;const collection=table==='cep_public_content'?contents:table==='cep_faq'?faq:table==='cep_resources'?res:training;const row=collection.find(x=>x.id===id);if(!row)return;const patch={};for(const field of fields){const labels={title:'Título',description:'Descrição',public_url:'Link público',question:'Pergunta',answer:'Resposta',category:'Categoria',resource_type:'Tipo do recurso',format:'Formato',starts_at:'Data/hora ISO (vazio para limpar)',registration_url:'Link de inscrição',materials_url:'Link dos materiais'};let current=row[field]??'';if(field==='starts_at'&&current)current=new Date(current).toISOString().slice(0,16);const value=prompt(labels[field]||field,String(current));if(value===null)return;if(field==='starts_at'){if(value){const parsed=new Date(value);if(Number.isNaN(parsed.getTime())){note('Informe uma data e hora válidas.',true);return}patch[field]=parsed.toISOString()}else patch[field]=null}else patch[field]=value.trim()||null;}if((table==='cep_faq'&&(!patch.question?.trim()||!patch.answer?.trim()))||(['cep_resources','cep_trainings','cep_public_content'].includes(table)&&!patch.title?.trim())||(table==='cep_resources'&&!patch.resource_type?.trim())){note('Preencha os campos obrigatórios antes de salvar.',true);return}if(table==='cep_public_content')patch.updated_at=new Date().toISOString();const r=await sb.from(table).update(patch).eq('id',id);if(r.error){note('Não foi possível editar o registro: '+r.error.message,true);return}note('Registro atualizado.');publicContent()};
 }
 async function meetings(){
  const [meet,projects,members,items,att]=await Promise.all([q('cep_meetings'),q('cep_research_projects','id,title,protocol','title'),q('cep_committee_members','id,full_name,role,status','full_name'),sb.from('cep_meeting_items').select('*').then(r=>{if(r.error)throw r.error;return r.data||[]}),sb.from('cep_meeting_attendance').select('*').then(r=>{if(r.error)throw r.error;return r.data||[]})]);
  page('advMeetings','Reuniões, pautas e deliberações');
  $('#workspaceBody').insertAdjacentHTML('beforeend','<p class="section-subtitle">Organize reuniões, vincule pesquisas, distribua relatorias, registre conflitos de interesse, presença, discussão, votação, decisão e encaminhamentos.</p><form id="meetingItemForm" class="card"><h3>Incluir item de pauta / deliberação</h3><div class="grid grid-3"><label class="field">Reunião<select id="mi_meeting">'+meet.map(m=>'<option value="'+m.id+'">'+esc(m.title)+' · '+new Date(m.starts_at).toLocaleDateString('pt-BR')+'</option>').join('')+'</select></label><label class="field">Pesquisa vinculada<select id="mi_project"><option value="">Sem pesquisa</option>'+projects.map(p=>'<option value="'+p.id+'">'+esc(p.title)+'</option>').join('')+'</select></label><label class="field">Relator<select id="mi_rapporteur"><option value="">A definir</option>'+members.filter(m=>m.status==='active').map(m=>'<option value="'+m.id+'">'+esc(m.full_name)+' · '+esc(m.role)+'</option>').join('')+'</select></label><label class="field">Item de pauta *<input id="mi_title" required></label><label class="field">Conflito de interesse declarado?<select id="mi_conflict"><option value="false">Não</option><option value="true">Sim</option></select></label><label class="field">Posição<input id="mi_position" type="number" value="1"></label><label class="field" style="grid-column:1/-1">Discussão<textarea id="mi_discussion"></textarea></label><label class="field">Decisão<select id="mi_decision"><option value="">Pendente</option><option value="approved">Aprovado</option><option value="pending">Pendente</option><option value="rejected">Não aprovado</option><option value="deferred">Adiado</option><option value="return_for_adjustments">Diligência / ajustes</option></select></label><label class="field">Resultado da votação<textarea id="mi_vote" placeholder="Ex.: 5 favoráveis, 1 contrário, 1 abstenção"></textarea></label><label class="field">Encaminhamentos<textarea id="mi_actions"></textarea></label></div><button class="btn btn-primary" style="margin-top:12px">Salvar item de pauta</button></form><div class="grid grid-2">'+meet.map(m=>'<div class="card"><h3>'+esc(m.title)+'</h3><p>'+new Date(m.starts_at).toLocaleString('pt-BR')+' · '+esc(m.status)+'</p><p>'+esc(m.agenda||'Pauta não informada')+'</p><h4>Itens</h4>'+items.filter(i=>i.meeting_id===m.id).map(i=>'<p><b>'+esc(i.title)+'</b> · '+esc(i.decision||'Sem decisão')+'<br>'+esc(i.action_items||'')+'</p>').join('')+'<h4>Presença e conflitos</h4>'+att.filter(a=>a.meeting_id===m.id).length+' registro(s) de presença <form class="attendanceForm" data-meeting="'+m.id+'"><label class="field">Membro<select class="att_member">'+members.map(x=>'<option value="'+x.id+'">'+esc(x.full_name)+'</option>').join('')+'</select></label><label class="field">Presença<select class="att_status"><option value="present">Presente</option><option value="absent">Ausente</option><option value="excused">Justificada</option></select></label><label class="field">Conflito / impedimento<textarea class="att_conflict"></textarea></label><button class="btn btn-outline btn-small">Registrar presença</button></form><form class="minutesForm" data-meeting="'+m.id+'"><h4>Ata e aprovação</h4><label class="field">Registro da ata<textarea class="minutes_text" rows="3">'+esc(m.minutes||'')+'</textarea></label><label class="field">Arquivo da ata<input class="minutes_file" type="file" accept=".pdf,.doc,.docx"></label><label class="field">Situação<select class="minutes_status"><option value="minutes_pending">Aguardando aprovação</option><option value="approved" '+(m.status==='approved'?'selected':'')+'>Aprovada</option></select></label><button class="btn btn-outline btn-small">Salvar ata</button>'+(m.minutes_document_path?'<button type="button" class="btn btn-outline btn-small" onclick="openProjectDocument('+JSON.stringify(m.minutes_document_path).replace(/'/g,'&#39;')+')">Visualizar ata</button>':'')+'</form></div>').join('')+'</div>');
  $('#meetingItemForm').onsubmit=async e=>{e.preventDefault();const r=await sb.from('cep_meeting_items').insert({meeting_id:$('#mi_meeting').value,project_id:$('#mi_project').value||null,rapporteur_user_id:null,rapporteur_member_id:$('#mi_rapporteur').value||null,title:$('#mi_title').value,conflict_declared:$('#mi_conflict').value==='true',position:Number($('#mi_position').value)||1,discussion:$('#mi_discussion').value,decision:$('#mi_decision').value||null,vote_result:{description:$('#mi_vote').value},action_items:$('#mi_actions').value});if(r.error){note(r.error.message,true);return}meetings()};
  document.querySelectorAll('.attendanceForm').forEach(f=>f.onsubmit=async e=>{e.preventDefault();const r=await sb.from('cep_meeting_attendance').insert({meeting_id:f.dataset.meeting,member_id:f.querySelector('.att_member').value,attendance_status:f.querySelector('.att_status').value,conflict_of_interest:f.querySelector('.att_conflict').value});if(r.error){note(r.error.message,true);return}meetings()});
  document.querySelectorAll('.minutesForm').forEach(f=>f.onsubmit=async e=>{e.preventDefault();const id=f.dataset.meeting,file=f.querySelector('.minutes_file').files[0],status=f.querySelector('.minutes_status').value;let path=null;if(file){path=id+'/minutes/'+Date.now()+'_'+file.name.replace(/[^\\w.-]/g,'_');const up=await sb.storage.from('cep-private-documents').upload(path,file,{upsert:false});if(up.error){note(up.error.message,true);return}}const patch={minutes:f.querySelector('.minutes_text').value,status,approved_at:status==='approved'?new Date().toISOString():null,approved_by:status==='approved'?currentAdmin.id:null};if(path)patch.minutes_document_path=path;const r=await sb.from('cep_meetings').update(patch).eq('id',id);if(r.error){note(r.error.message,true);return}note('Ata salva e situação atualizada.');meetings()});
 }



 async function researcherPortal(){
  const email=(currentAdmin.email||'').toLowerCase();
  const prof=await sb.from('cep_researchers').select('*').eq('email',email).maybeSingle();
  if(prof.error)throw prof.error;
  page('advResearcherPortal','Área do pesquisador');$('#workspaceBody').insertAdjacentHTML('beforeend','<div style="display:flex;justify-content:flex-end;margin-bottom:12px"><button class="btn btn-outline btn-small" onclick="logoutAdmin()">Sair do portal</button></div>');
  if(!prof.data){$('#workspaceBody').insertAdjacentHTML('beforeend','<div class="card"><h3>Cadastro ainda não vinculado</h3><p>Seu usuário autenticado não foi associado a um cadastro de pesquisador no Portal HDH. Entre em contato com a Secretaria da Comissão para concluir o vínculo.</p></div>');return}
  const researcher=prof.data;
  const [team,owned,notifications]=await Promise.all([
   sb.from('cep_project_team').select('*').eq('researcher_id',researcher.id).order('created_at',{ascending:false}),
   sb.from('cep_research_projects').select('id,title,protocol,summary,ethics_status,institutional_status,execution_status,planned_start,planned_end').eq('owner_user_id',currentAdmin.id).order('created_at',{ascending:false}),
   sb.from('cep_notifications').select('*').eq('user_id',currentAdmin.id).order('created_at',{ascending:false})
  ]);
  [team,owned,notifications].forEach(x=>{if(x.error)throw x.error});
  const activeIds=(team.data||[]).filter(x=>x.status==='active').map(x=>x.project_id);
  const ids=[...new Set([...(owned.data||[]).map(x=>x.id),...activeIds])];
  let projects=[];if(ids.length){const r=await sb.from('cep_research_projects').select('id,title,protocol,summary,ethics_status,institutional_status,execution_status,planned_start,planned_end').in('id',ids);if(r.error)throw r.error;projects=r.data||[]}
  const docs=ids.length?(await sb.from('cep_project_documents').select('*').in('project_id',ids).order('uploaded_at',{ascending:false})).data||[]:[];
  const updates=ids.length?(await sb.from('cep_project_updates').select('*').in('project_id',ids).order('created_at',{ascending:false})).data||[]:[];
  $('#workspaceBody').insertAdjacentHTML('beforeend','<p class="section-subtitle">Bem-vindo(a), '+esc(researcher.full_name)+'. Acompanhe suas pesquisas, envie documentos e comunique atualizações à equipe institucional.</p><div class="grid grid-3"><div class="card"><small>Pesquisas sob sua responsabilidade</small><h2>'+((owned.data||[]).length)+'</h2></div><div class="card"><small>Vínculos ativos</small><h2>'+activeIds.length+'</h2></div><div class="card"><small>Solicitações de vínculo</small><h2>'+(team.data||[]).filter(x=>x.status==='pending').length+'</h2></div></div>'+
  '<div class="card" style="margin-top:16px"><h3>Minhas pesquisas e vínculos</h3>'+(projects.length?projects.map(p=>'<div style="padding:12px 0;border-bottom:1px solid #e4eaf0"><b>'+esc(p.title)+'</b> · '+esc(p.protocol||'sem protocolo')+'<p>Ética externa: '+esc(p.ethics_status)+' · Autorização institucional: '+esc(p.institutional_status)+' · Execução: '+esc(p.execution_status)+'</p><small>'+esc(p.summary||'')+'</small></div>').join(''):'<p>Não há pesquisas ativas vinculadas à sua conta.</p>')+'</div>'+
  '<div class="grid grid-2" style="margin-top:16px"><form id="requestLinkForm" class="card"><h3>Solicitar vínculo a pesquisa existente</h3><label class="field">Protocolo da pesquisa<input id="rp_protocol" required placeholder="Informe o protocolo HDH"></label><label class="field">Papel na pesquisa<input id="rp_role" required></label><label class="field">Comprovante de vínculo<input id="rp_file" type="file" required accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"></label><button class="btn btn-primary">Enviar solicitação</button></form><form id="researchUpdateForm" class="card"><h3>Comunicar atualização ou intercorrência</h3><label class="field">Pesquisa<select id="ru_project">'+projects.map(p=>'<option value="'+p.id+'">'+esc(p.title)+'</option>').join('')+'</select></label><label class="field">Tipo<select id="ru_type"><option value="progress_report">Relatório parcial</option><option value="amendment">Alteração / emenda</option><option value="incident">Intercorrência</option><option value="extension">Prorrogação</option><option value="suspension">Suspensão</option><option value="resumption">Retomada</option><option value="deviation">Desvio de protocolo</option></select></label><label class="field">Título<input id="ru_title" required></label><label class="field">Descrição<textarea id="ru_desc" required></textarea></label><label class="field">Data de referência<input id="ru_date" type="date"></label><label class="field">Anexo / relatório<input id="ru_file" type="file"></label><button class="btn btn-primary">Enviar atualização</button></form></div>'+
  '<div class="grid grid-2" style="margin-top:16px"><form id="researchDocForm" class="card"><h3>Enviar documento / nova versão</h3><label class="field">Pesquisa<select id="rd_project">'+projects.map(p=>'<option value="'+p.id+'">'+esc(p.title)+'</option>').join('')+'</select></label><label class="field">Tipo documental<input id="rd_type" required placeholder="Ex.: relatório parcial, emenda, TCLE"></label><label class="field">Arquivo<input id="rd_file" type="file" required></label><button class="btn btn-primary">Enviar documento</button></form><form id="researchClosureForm" class="card"><h3>Solicitar encerramento</h3><label class="field">Pesquisa<select id="rc_project">'+projects.map(p=>'<option value="'+p.id+'">'+esc(p.title)+'</option>').join('')+'</select></label><label class="field">Resumo dos resultados<textarea id="rc_results" required></textarea></label><label class="field">Relatório final<input id="rc_file" type="file" accept=".pdf,.doc,.docx"></label><button class="btn btn-primary">Solicitar encerramento</button></form></div>'+
  '<div class="card" style="margin-top:16px"><h3>Meus vínculos</h3>'+(team.data||[]).map(t=>'<p>'+esc(t.role)+' · '+esc(t.status)+' · '+esc(t.start_date||'')+' '+(t.end_date?'até '+esc(t.end_date):'')+'</p>').join('')+'</div><div class="card" style="margin-top:16px"><h3>Documentos enviados</h3>'+docs.map(d=>'<p>'+esc(d.title)+' · '+esc(d.document_type)+' · v'+d.version+' · '+esc(d.status)+' <button class="btn btn-outline btn-small" onclick="researcherOpenFile(\''+esc(d.storage_path)+'\')">Visualizar</button></p>').join('')+'</div><div class="card" style="margin-top:16px"><h3>Atualizações enviadas</h3>'+updates.map(u=>'<p><b>'+esc(u.title)+'</b> · '+esc(u.update_type)+' · '+esc(u.status)+'<br>'+esc(u.description||'')+'</p>').join('')+'</div><div class="card" style="margin-top:16px"><h3>Notificações</h3>'+(notifications.data||[]).map(n=>'<p><b>'+esc(n.title)+'</b> · '+esc(n.body)+' · '+(n.read_at?'Lida':'Não lida')+(n.read_at?'':' <button class="btn btn-outline btn-small" onclick="researcherMarkRead(\''+n.id+'\')">Marcar como lida</button>')+'</p>').join('')+'</div>');
  $('#requestLinkForm').onsubmit=async e=>{e.preventDefault();const f=$('#rp_file').files[0],protocol=$('#rp_protocol').value.trim();if(!f||!protocol){note('Informe o protocolo e anexe o comprovante.',true);return}const path='team-requests/'+currentAdmin.id+'/'+Date.now()+'_'+f.name.replace(/[^\w.-]/g,'_');const up=await sb.storage.from('cep-private-documents').upload(path,f,{upsert:false});if(up.error){note(up.error.message,true);return}const result=await sb.functions.invoke('researcher-portal',{body:{action:'request-link',protocol,role:$('#rp_role').value,proof_path:path}});if(result.error||result.data?.error){note(result.data?.error||result.error?.message||'Não foi possível enviar a solicitação.',true);return}note('Solicitação de vínculo enviada para análise.');researcherPortal()};
  $('#researchUpdateForm').onsubmit=async e=>{e.preventDefault();const pid=$('#ru_project').value,file=$('#ru_file').files[0];let path=null;if(file){path=pid+'/updates/'+Date.now()+'_'+file.name.replace(/[^\\w.-]/g,'_');const up=await sb.storage.from('cep-private-documents').upload(path,file,{upsert:false});if(up.error){note(up.error.message,true);return}}const ins=await sb.from('cep_project_updates').insert({project_id:pid,update_type:$('#ru_type').value,title:$('#ru_title').value,description:$('#ru_desc').value,effective_date:$('#ru_date').value||null,document_path:path,submitted_by:currentAdmin.id,status:'submitted'});if(ins.error){note(ins.error.message,true);return}note('Atualização encaminhada.');researcherPortal()};
  $('#researchDocForm').onsubmit=async e=>{e.preventDefault();const f=$('#rd_file').files[0],pid=$('#rd_project').value,path=pid+'/pesquisador/'+Date.now()+'_'+f.name.replace(/[^\w.-]/g,'_');const up=await sb.storage.from('cep-private-documents').upload(path,f,{upsert:false});if(up.error){note(up.error.message,true);return}const prev=docs.filter(d=>d.project_id===pid&&d.document_type===$('#rd_type').value).sort((a,b)=>b.version-a.version)[0];const ins=await sb.from('cep_project_documents').insert({project_id:pid,document_type:$('#rd_type').value,title:f.name,storage_path:path,version:(prev?.version||0)+1,supersedes_id:prev?.id||null,uploaded_by:currentAdmin.id});if(ins.error){note(ins.error.message,true);return}note('Documento enviado.');researcherPortal()};
  $('#researchClosureForm').onsubmit=async e=>{e.preventDefault();const f=$('#rc_file').files[0],pid=$('#rc_project').value;let path=null;if(f){path=pid+'/encerramento/'+Date.now()+'_'+f.name.replace(/[^\w.-]/g,'_');const up=await sb.storage.from('cep-private-documents').upload(path,f,{upsert:false});if(up.error){note(up.error.message,true);return}}const ins=await sb.from('cep_project_closures').insert({project_id:pid,final_report_path:path,results_summary:$('#rc_results').value,status:'submitted',submitted_by:currentAdmin.id});if(ins.error){note(ins.error.message,true);return}note('Solicitação de encerramento enviada.');researcherPortal()};
  window.researcherOpenFile=async path=>{const {data,error}=await sb.storage.from('cep-private-documents').createSignedUrl(path,300);if(error){note(error.message,true);return}window.open(data.signedUrl,'_blank','noopener,noreferrer')};
  window.researcherMarkRead=async id=>{const r=await sb.from('cep_notifications').update({read_at:new Date().toISOString()}).eq('id',id).eq('user_id',currentAdmin.id);if(r.error){note(r.error.message,true);return}researcherPortal()};
 }

 async function users(){
  page('advUsers','Cadastro de usuários');
  const isAdmin=admin(),isCoordination=role()==='coordination';
  if(!isAdmin&&!isCoordination){$('#workspaceBody').insertAdjacentHTML('beforeend','<div class="notice">Acesso restrito à administradora principal e à coordenação.</div>');return}
  const {data,error}=await sb.functions.invoke('admin-users',{body:{action:'list'}});
  if(error)throw error;
  if(data?.error)throw new Error(data.error);
  const userRows=Array.isArray(data?.users)?data.users:[];
  const roleLabelsLocal={admin:'Administradora principal',coordination:'Coordenação',secretary:'Secretaria',member:'Membro da Comissão',rapporteur:'Relator(a)',manager:'Gestor(a)',researcher:'Pesquisador(a) · acesso bloqueado',collaborator:'Convidado(a) · acesso bloqueado','':'Sem perfil'};
  const createRoles=['coordination','secretary','member','rapporteur','manager'];
  const createRoleOptions=createRoles.map(r=>'<option value="'+r+'">'+roleLabelsLocal[r]+'</option>').join('');
  $('#workspaceBody').insertAdjacentHTML('beforeend',
   '<p class="section-subtitle">Cadastre e mantenha as contas institucionais do portal. A administradora principal e os usuários com perfil de coordenação podem cadastrar e editar dados de acesso. A coordenação e a administradora principal possuem os mesmos poderes de gestão. A conta da administradora principal não pode ser excluída nem ter seu perfil alterado.</p>'+
   '<form id="userAccountForm" class="card">'+
    '<h3 id="userFormTitle">Cadastrar usuário</h3><input id="user_id" type="hidden">'+
    '<div class="grid grid-2">'+
     '<label class="field">Nome completo *<input id="user_name" required maxlength="160" autocomplete="name"></label>'+
     '<label class="field">E-mail institucional *<input id="user_email" type="email" required autocomplete="off"></label>'+
     '<label class="field">Senha <span style="font-weight:400;color:#718296">(mínimo de 10 caracteres)</span><input id="user_password" type="password" minlength="10" autocomplete="new-password" placeholder="Defina a senha inicial" required></label>'+
     '<label class="field">Perfil de acesso<select id="user_role" required>'+createRoleOptions+'</select></label>'+
    '</div>'+
    '<p id="userPasswordHelp" class="section-subtitle">A senha inicial será definida no cadastro. Ela não será exibida posteriormente.</p>'+
    '<div class="form-actions"><button type="button" id="userFormCancel" class="btn btn-outline btn-small" style="display:none">Cancelar edição</button><button id="userFormSubmit" class="btn btn-primary">Cadastrar usuário</button></div>'+
   '</form>'+
   '<div class="card" style="margin-top:16px"><h3>Contas cadastradas · '+userRows.length+'</h3>'+
    '<p class="notice">Pesquisadores e convidados não possuem acesso ao ambiente restrito. A conta da administradora principal é protegida. A coordenação pode gerenciar todos os cadastros e perfis. A conta da administradora principal pode ter nome, e-mail e senha atualizados, mas seu perfil e sua existência são protegidos.</p>'+
    '<div class="table-wrap"><table><thead><tr><th>Nome</th><th>E-mail institucional</th><th>Perfil</th><th>Cadastro</th><th>Gerenciar</th></tr></thead><tbody>'+
     (userRows.map(u=>'<tr'+(u.is_primary_admin?' style="background:#f1f6fa"':'')+'><td>'+esc(u.full_name||'—')+(u.is_primary_admin?'<div style="margin-top:5px"><strong style="color:#245477">Administradora principal · protegida</strong></div>':'')+'</td><td>'+esc(u.email||'—')+'</td><td>'+esc(roleLabelsLocal[u.cep_role]||u.cep_role||'Sem perfil')+'</td><td>'+(u.created_at&&!Number.isNaN(Date.parse(u.created_at))?new Date(u.created_at).toLocaleDateString('pt-BR'):'—')+'</td><td>'+(u.is_primary_admin?'<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn btn-outline btn-small" data-edit-user="'+esc(u.id)+'">Editar dados</button><span>Perfil e exclusão protegidos</span></div>':'<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn btn-outline btn-small" data-edit-user="'+esc(u.id)+'">Editar cadastro</button><button type="button" class="btn btn-danger btn-small" data-delete-user="'+esc(u.id)+'" data-delete-email="'+esc(u.email||'')+'">Excluir conta</button></div>')+'</td></tr>').join('')||'<tr><td colspan="5">Nenhuma conta cadastrada.</td></tr>')+
    '</tbody></table></div></div>');
  const form=$('#userAccountForm'),roleSelect=$('#user_role'),password=$('#user_password');
  const resetUserForm=()=>{
   form.reset();$('#user_id').value='';$('#userFormTitle').textContent='Cadastrar usuário';$('#userFormSubmit').textContent='Cadastrar usuário';
   $('#userFormCancel').style.display='none';password.required=true;password.placeholder='Defina a senha inicial';password.value='';
   $('#userPasswordHelp').textContent='A senha inicial será definida no cadastro. Ela não será exibida posteriormente.';
   roleSelect.disabled=false;roleSelect.required=true;roleSelect.innerHTML=createRoleOptions;
  };
  $('#userFormCancel').addEventListener('click',resetUserForm);
  form.onsubmit=async e=>{
   e.preventDefault();
   const id=$('#user_id').value,name=$('#user_name').value.trim(),email=$('#user_email').value.trim().toLowerCase(),newPassword=password.value;
   if(!name||!email){note('Informe nome e e-mail institucional.',true);return}
   if(!id&&!newPassword){note('Defina a senha inicial da conta.',true);return}
   if(newPassword&&newPassword.length<10){note('A senha deve conter pelo menos 10 caracteres.',true);return}
   const body={action:id?'update':'create',user_id:id||undefined,full_name:name,email};
   if(newPassword)body.password=newPassword;
   if(!id||(isAdmin&&roleSelect.value&&id!=="eb800dfb-fb57-4515-bbfb-2614170a622f"))body.role=roleSelect.value;
   const submit=$('#userFormSubmit');submit.disabled=true;submit.textContent=id?'Salvando alterações...':'Cadastrando...';
   try{
    const result=await sb.functions.invoke('admin-users',{body});
    if(result.error)throw new Error(result.error.message||'Falha ao comunicar com o serviço de usuários.');
    if(result.data?.error)throw new Error(result.data.error);
    note(id?'Cadastro atualizado.':'Usuário cadastrado com sucesso.');
    await users();
   }catch(err){note('Não foi possível salvar o cadastro: '+(err?.message||'erro inesperado'),true);submit.disabled=false;submit.textContent=id?'Salvar alterações':'Cadastrar usuário'}
  };
  window.deleteUserAccount=async(id,email)=>{
   if(!isAdmin){note('Acesso restrito à administradora principal e à coordenação.',true);return}
   if(id==="eb800dfb-fb57-4515-bbfb-2614170a622f"){note("A conta da administradora principal é protegida.",true);return}
   try{
    const typed=prompt("Para confirmar a exclusão da conta "+email+", digite EXCLUIR");
    if(typed!=="EXCLUIR"){note("Exclusão cancelada.");return}
    note("Processando exclusão da conta…");
    const result=await sb.functions.invoke('admin-users',{body:{action:'delete',user_id:id}});
    if(result.error)throw new Error(result.error.message||"Falha ao comunicar com o serviço de usuários.");
    if(result.data?.error)throw new Error(result.data.error);
    note("Conta excluída. O histórico institucional foi preservado.");
    await users();
   }catch(err){note("Não foi possível excluir a conta: "+(err?.message||"erro inesperado"),true)}
  };
  const usersWorkspace=$('#workspaceBody');
  if(usersWorkspace){
   if(window.__cepUserManagerClick)usersWorkspace.removeEventListener('click',window.__cepUserManagerClick);
   window.__cepUserManagerClick=event=>{
    const edit=event.target.closest('[data-edit-user]');
    if(edit){
     const u=userRows.find(x=>x.id===edit.dataset.editUser);if(!u)return;
     $('#user_id').value=u.id;$('#user_name').value=u.full_name||'';$('#user_email').value=u.email||'';
     $('#userFormTitle').textContent='Editar cadastro de usuário';$('#userFormSubmit').textContent='Salvar alterações';
     $('#userFormCancel').style.display='inline-flex';password.required=false;password.value='';password.placeholder='Nova senha (opcional)';
     $('#userPasswordHelp').textContent='Para manter a senha atual, deixe este campo em branco. A senha nunca é exibida.';
     const currentRole=u.cep_role||'';
     const legacy=currentRole&&!createRoles.includes(currentRole)?'<option value="'+esc(currentRole)+'">'+esc(roleLabelsLocal[currentRole]||currentRole)+' · perfil atual</option>':'';
     roleSelect.innerHTML=(isAdmin?'<option value="">Manter perfil atual</option>':'')+legacy+createRoleOptions;roleSelect.value=(isAdmin&&!u.is_primary_admin)?'':(currentRole||createRoles[0]);roleSelect.required=false;roleSelect.disabled=!!u.is_primary_admin;
     form.scrollIntoView({behavior:'smooth',block:'start'});return;
    }
    const del=event.target.closest('[data-delete-user]');
    if(del){event.preventDefault();event.stopPropagation();window.deleteUserAccount(del.dataset.deleteUser,del.dataset.deleteEmail||'')}
   };
   usersWorkspace.addEventListener('click',window.__cepUserManagerClick);
  }
  translateSelects($('#workspaceBody'));installSectionSearch();
 }


 window.exportPortalProjects=async()=>{const {data,error}=await sb.from('cep_research_projects').select('protocol,title,ethics_status,institutional_status,execution_status,visibility,planned_start,planned_end,proposing_institution,thematic_area,research_type,created_at');if(error){note(error.message,true);return}const cols=['Protocolo','Título','Situação ética externa','Autorização institucional','Execução','Visibilidade','Início previsto','Término previsto','Instituição','Área temática','Tipo de estudo','Cadastro'];const keys=['protocol','title','ethics_status','institutional_status','execution_status','visibility','planned_start','planned_end','proposing_institution','thematic_area','research_type','created_at'];const quote=v=>'"'+String(v??'').replace(/"/g,'""')+'"';const csv=[cols,...(data||[]).map(r=>keys.map(k=>r[k]))].map(row=>row.map(quote).join(';')).join('\r\n');const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8;'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='relatorio_pesquisas_hdh.csv';a.click();URL.revokeObjectURL(url)};


 async function messages(){
  if(!admin()){alert('A caixa de mensagens é restrita ao administrador.');return}
  const data=await q('cep_messages','*','created_at');
  page('advMessages','Caixa de mensagens');
  $('#workspaceBody').insertAdjacentHTML('beforeend','<p class="section-subtitle">Mensagens recebidas pelo formulário público. O status acompanha o tratamento administrativo; a resposta externa deve ser realizada pelo canal institucional.</p><div class="card"><h3>Mensagens recebidas · '+data.length+'</h3>'+(data||[]).map(m=>'<article style="padding:14px 0;border-bottom:1px solid #e4eaf0"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><b>'+esc(m.name)+'</b><small>'+new Date(m.created_at).toLocaleString('pt-BR')+'</small></div><p>'+esc(m.email)+' · <span>'+esc(m.status)+'</span></p><p>'+esc(m.message)+'</p><div style="display:flex;gap:8px;flex-wrap:wrap"><select id="msg_status_'+m.id+'"><option value="Nova" '+(m.status==='Nova'?'selected':'')+'>Nova</option><option value="Lida" '+(m.status==='Lida'?'selected':'')+'>Lida</option><option value="Respondida" '+(m.status==='Respondida'?'selected':'')+'>Respondida</option></select><button class="btn btn-outline btn-small" onclick="saveMessageStatus(\''+m.id+'\')">Atualizar status</button><a class="btn btn-outline btn-small" href="mailto:'+esc(m.email)+'?subject='+encodeURIComponent('Comissão de Ética em Pesquisa - HDH')+'">Responder por e-mail</a></div></article>').join('')||'<p>Nenhuma mensagem recebida.</p>'+'</div>');
  window.saveMessageStatus=async id=>{const r=await sb.from('cep_messages').update({status:$('#msg_status_'+id).value}).eq('id',id);if(r.error){note(r.error.message,true);return}messages()};
 }


 async function notifications(){
  const [projects,mine]=await Promise.all([q('cep_research_projects','id,title,owner_user_id','title'),sb.from('cep_notifications').select('*').eq('user_id',currentAdmin.id).order('created_at',{ascending:false})]);
  if(mine.error)throw mine.error;
  page('advNotifications','Notificações e comunicação');
  const canSend=['admin','coordination','secretary'].includes(role());
  let html='<p class="section-subtitle">Consulte as notificações destinadas à sua conta. Cada usuário visualiza somente os avisos encaminhados à sua própria conta.</p>';
  if(canSend)html+='<form id="notifyForm" class="card"><h3>Notificar responsável da pesquisa</h3><label class="field">Pesquisa<select id="nt_project">'+projects.map(p=>'<option value="'+p.id+'">'+esc(p.title)+(p.owner_user_id?' · responsável vinculado':' · sem conta vinculada')+'</option>').join('')+'</select></label><label class="field">Título<input id="nt_title" required maxlength="180"></label><label class="field">Mensagem<textarea id="nt_body" required maxlength="3000" rows="4"></textarea></label><label class="field">Categoria<select id="nt_cat"><option value="research">Pesquisa</option><option value="document">Documentação</option><option value="deadline">Prazo</option><option value="meeting">Reunião</option><option value="general">Geral</option></select></label><label class="field">Link interno / referência<input id="nt_url"></label><button class="btn btn-primary">Enviar notificação</button></form>';
  const unread=(mine.data||[]).filter(n=>!n.read_at).length;
  html+='<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><h3>Notificações da minha conta · '+mine.data.length+'</h3>'+(unread?'<button type="button" class="btn btn-outline btn-small" onclick="markAllNotificationsRead()">Marcar todas como lidas ('+unread+')</button>':'')+'</div>'+(mine.data||[]).map(n=>'<div style="padding:12px 0;border-bottom:1px solid #e4eaf0"><b>'+esc(n.title)+'</b> · '+esc(n.category)+' · '+(n.read_at?'Lida':'Não lida')+'<p>'+esc(n.body)+'</p><small>'+new Date(n.created_at).toLocaleString('pt-BR')+'</small>'+(n.read_at?'':' <button class="btn btn-outline btn-small" onclick="markNotificationRead(\''+n.id+'\')">Marcar como lida</button>')+'</div>').join('')+'</div>';
  $('#workspaceBody').insertAdjacentHTML('beforeend',html);
  if(canSend)$('#notifyForm').onsubmit=async e=>{e.preventDefault();const r=await sb.rpc('cep_notify_project_owner',{p_project_id:$('#nt_project').value,p_title:$('#nt_title').value,p_body:$('#nt_body').value,p_category:$('#nt_cat').value,p_target_url:$('#nt_url').value||null});if(r.error){note(r.error.message,true);return}note('Notificação enviada ao responsável vinculado.');notifications()};
  window.markNotificationRead=async id=>{const r=await sb.from('cep_notifications').update({read_at:new Date().toISOString()}).eq('id',id).eq('user_id',currentAdmin.id);if(r.error){note(r.error.message,true);return}notifications();refreshNotificationBell()};
  window.markAllNotificationsRead=async()=>{const r=await sb.from('cep_notifications').update({read_at:new Date().toISOString()}).eq('user_id',currentAdmin.id).is('read_at',null);if(r.error){note(r.error.message,true);return}notifications();refreshNotificationBell()};
 }

 async function publicLoad(id){
  const empty=(msg)=>'<div class="notice">'+msg+'</div>';
  const cards=(arr,render,none)=>arr?.length?arr.map(render).join(''):empty(none);
  try{
   if(id==='producao'){
    const [p,l]=await Promise.all([
     sb.from('cep_public_productions').select('title,production_type,authors,journal_or_event,doi,publication_date,public_url,sector,institution').order('publication_date',{ascending:false}),
     sb.from('cep_public_research_lines').select('name,description,objectives').order('name')
    ]);
    if(p.error)throw p.error;if(l.error)throw l.error;
    const productionItems=(p.data||[]).map(x=>({title:x.title,kind:x.production_type,authors:(x.authors||[]).map(a=>a.name||a).join(', '),journal:x.journal_or_event,date:x.publication_date,sector:x.sector,url:x.public_url}));
    const b=$('#publicProductions');if(b)b.innerHTML=cards(productionItems,x=>'<article class="card"><small>'+esc(x.kind||'Produção científica')+'</small><h3>'+esc(x.title)+'</h3><p>'+esc(x.authors||'')+'</p><p>'+esc(x.journal||'')+' · '+esc(x.date||'')+' · '+esc(x.sector||'')+'</p>'+(href(x.url)?'<a class="card-link" target="_blank" rel="noopener" href="'+href(x.url)+'">Acessar produção</a>':'')+'</article>','Ainda não há produções científicas publicadas.');
    if(b&&l.data?.length)b.insertAdjacentHTML('beforeend','<section class="card" style="grid-column:1/-1"><h3>Linhas de pesquisa ativas</h3>'+l.data.map(x=>'<p><b>'+esc(x.name)+'</b><br>'+esc(x.description||x.objectives||'')+'</p>').join('')+'</section>');
   }
   if(id==='eventos'||id==='agenda'){
    const t=await sb.from('cep_trainings').select('title,description,format,starts_at,registration_url,materials_url').eq('published',true).order('starts_at',{ascending:true});
    if(t.error)throw t.error;
    const items=(t.data||[]).map(x=>({title:x.title,description:x.description,period:x.starts_at?new Date(x.starts_at).toLocaleString('pt-BR'):'Data a confirmar',url:x.registration_url,extra:x.materials_url,format:x.format}));
    const html=cards(items,x=>'<article class="card"><h3>'+esc(x.title)+'</h3><p>'+esc(x.description||'')+'</p><p>'+esc(x.format||'')+' · '+esc(x.period)+'</p>'+(href(x.url)?'<a class="card-link" target="_blank" rel="noopener" href="'+href(x.url)+'">Inscrições / informações</a>':'')+(href(x.extra)?'<p><a class="card-link" target="_blank" rel="noopener" href="'+href(x.extra)+'">Materiais</a></p>':'')+'</article>','Não há eventos ou capacitações publicados no momento.');
    const b=$(id==='agenda'?'#publicAgenda':'#publicEvents');if(b)b.innerHTML=html;
   }
   if(id==='linhas'){
    const r=await sb.from('cep_public_research_lines').select('name,description,rationale,objectives,related_topics,sectors').order('name');if(r.error)throw r.error;
    const b=$('#publicResearchLines');if(b)b.innerHTML=cards(r.data,x=>'<article class="card"><h3>'+esc(x.name)+'</h3><p>'+esc(x.description||'')+'</p>'+(x.objectives?'<p><strong>Objetivos:</strong> '+esc(x.objectives)+'</p>':'')+(x.sectors?.length?'<p><strong>Setores:</strong> '+esc(x.sectors.join(', '))+'</p>':'')+(x.related_topics?.length?'<p><strong>Temas:</strong> '+esc(x.related_topics.join(', '))+'</p>':'')+'</article>','As linhas de pesquisa ainda não foram publicadas.');
   }
   if(id==='pesquisadores-publicos'){
    const r=await sb.from('cep_public_researchers').select('full_name,researcher_type,institution,course_education,public_bio,orcid,hdh_sector').order('full_name');if(r.error)throw r.error;
    const b=$('#publicResearchers');if(b)b.innerHTML=cards(r.data,x=>'<article class="card"><h3>'+esc(x.full_name)+'</h3><p>'+esc([x.researcher_type,x.institution,x.hdh_sector].filter(Boolean).join(' · '))+'</p><p>'+esc(x.course_education||'')+'</p><p>'+esc(x.public_bio||'')+'</p>'+(x.orcid?'<p><small>ORCID: '+esc(x.orcid)+'</small></p>':'')+'</article>','Não há pesquisadores com perfil público autorizado no momento.');
   }
   if(id==='oportunidades'){
    const r=await sb.from('cep_opportunities').select('title,description,opportunity_type,sponsor,url,opens_at,closes_at').eq('published',true).order('closes_at',{ascending:true});if(r.error)throw r.error;
    const b=$('#publicOpportunities');if(b)b.innerHTML=cards(r.data,x=>'<article class="card"><small>'+esc(x.opportunity_type||'Oportunidade')+'</small><h3>'+esc(x.title)+'</h3><p>'+esc(x.description||'')+'</p><p>'+esc(x.sponsor||'')+' · '+(x.closes_at?'Inscrições até '+esc(x.closes_at):'Prazo não informado')+'</p>'+(href(x.url)?'<a class="card-link" target="_blank" rel="noopener" href="'+href(x.url)+'">Consultar oportunidade</a>':'')+'</article>','Não há oportunidades publicadas no momento.');
   }
   if(id==='biblioteca'){
    const [r,c]=await Promise.all([sb.from('cep_resources').select('title,description,resource_type,public_url').eq('published',true).order('title'),sb.from('cep_public_content').select('title,description,public_url,payload').eq('published',true).eq('content_type','document').order('created_at',{ascending:false})]);
    if(r.error)throw r.error;if(c.error)throw c.error;
    const items=[...(r.data||[]).map(x=>({...x,kind:x.resource_type})),...(c.data||[]).filter(x=>x.payload?.kind!=='researcher_guide').map(x=>({...x,kind:'Documento institucional'}))];
    const b=$('#publicLibrary');if(b)b.innerHTML=cards(items,x=>'<article class="card"><small>'+esc(x.kind||'Recurso')+'</small><h3>'+esc(x.title)+'</h3><p>'+esc(x.description||'')+'</p>'+(href(x.public_url)?'<a class="card-link" target="_blank" rel="noopener" href="'+href(x.public_url)+'">Acessar recurso</a>':'')+'</article>','Não há recursos públicos cadastrados. Modelos oficiais e formulários vigentes devem ser consultados na intranet da FGH.');
   }
   if(id==='faq'){
    const r=await sb.from('cep_faq').select('question,answer,category').eq('published',true).order('position');if(r.error)throw r.error;
    const b=$('#publicFaq');if(b)b.innerHTML=r.data?.length?r.data.map(x=>'<details class="card"><summary><strong>'+esc(x.question)+'</strong></summary><p>'+esc(x.answer)+'</p></details>').join(''):empty('As perguntas frequentes ainda não foram cadastradas.');
   }
   if(id==='inicio'||id==='pesquisas-publicas'){
    const r=await sb.from('cep_public_research_projects').select('title,summary,thematic_area,research_type,proposing_institution,execution_status').order('created_at',{ascending:false}).limit(id==='inicio'?3:50);
    if(r.error)throw r.error;
    const html=cards(r.data,x=>'<article class="card"><small>'+esc(x.thematic_area||x.research_type||'Pesquisa institucional')+'</small><h3>'+esc(x.title)+'</h3><p>'+esc(x.summary||'')+'</p><p>'+esc(x.proposing_institution||'')+' · '+esc(x.execution_status||'')+'</p></article>','Não há pesquisas com divulgação pública autorizada no momento.');
    const b=$(id==='inicio'?'#publicResearchProjects':'#publicResearchProjectsList');if(b)b.innerHTML=html;
   }
   if(id==='pesquisador'){
    const r=await sb.from('cep_public_content').select('description,payload').eq('published',true).eq('content_type','document');
    if(r.error)throw r.error;
    const guide=(r.data||[]).find(x=>x.payload?.kind==='researcher_guide');
    const dynamic=$('#publicGuideDynamic'),staticContent=$('#guideStaticContent');
    if(guide&&String(guide.description||'').trim()&&dynamic){dynamic.textContent=guide.description;dynamic.style.display='block';dynamic.style.whiteSpace='pre-wrap';if(staticContent)staticContent.style.display='none'}
    else{if(dynamic)dynamic.style.display='none';if(staticContent)staticContent.style.display='block'}
   }
   if(id==='comissao'){
    const r=await sb.from('cep_public_committee_members').select('full_name,role,term_start,term_end').order('full_name');if(r.error)throw r.error;
    const host=$('#comissao .container')||$('#comissao main');const boxId='committeeDirectory';if(host&&!$('#'+boxId))host.insertAdjacentHTML('beforeend','<section class="card" id="'+boxId+'" style="margin-top:22px"><h3>Composição vigente da Comissão</h3><div id="committeeDirectoryRows"></div></section>');
    const b=$('#committeeDirectoryRows');if(b)b.innerHTML=r.data?.length?r.data.map(x=>'<p><strong>'+esc(x.full_name)+'</strong> · '+esc(x.role)+'<br><small>Mandato: '+esc(x.term_start||'')+' a '+esc(x.term_end||'')+'</small></p>').join(''):empty('A composição vigente ainda não foi publicada.');
   }
  }catch(e){console.warn('Falha ao carregar conteúdo público:',e);const targets={inicio:'#publicResearchProjects','pesquisas-publicas':'#publicResearchProjectsList',linhas:'#publicResearchLines','pesquisadores-publicos':'#publicResearchers',agenda:'#publicAgenda',eventos:'#publicEvents',oportunidades:'#publicOpportunities',biblioteca:'#publicLibrary',faq:'#publicFaq',producao:'#publicProductions'};const target=$(targets[id]||'');if(target)target.innerHTML=empty('Não foi possível carregar este conteúdo agora. Tente novamente em instantes.')}
 }
 const legacyShowAdmin=window.showAdmin; window.showAdmin=function(id,b){if(id==='dashboard'){if(!staff()){alert('Acesso restrito.');return}shell();return window.openAdvanced('advDashboard')}if(id==='communications'){if(!canManagePublic()){alert('A publicação institucional é restrita aos perfis autorizados.');return}shell();return window.openAdvanced('advPublic')}return legacyShowAdmin?.(id,b)};
 const oldShowPublic=window.showPublic;
 window.showPublic=function(id,b){if(id&&id!=='admin'&&document.getElementById(id)){try{localStorage.setItem('cep_last_public_page',id)}catch(e){}}const result=oldShowPublic?.(id,b);if(['inicio','pesquisas-publicas','producao','eventos','comissao','linhas','pesquisadores-publicos','agenda','oportunidades','biblioteca','faq','pesquisador'].includes(id))publicLoad(id);return result};

 const orig=window.openWorkspace;
 window.openWorkspace=function(id){if(['researcher','collaborator'].includes(role()))return window.openAdvanced('advResearcherPortal');if(id&&id.startsWith('adv'))return window.openAdvanced(id);return orig?.(id)};
 document.addEventListener('DOMContentLoaded',()=>{document.querySelectorAll('#admin .admin-content').forEach(x=>{if(x.id!=='workspacePages'){x.classList.remove('active');x.style.display='none'}});const staleBody=$('#workspaceBody');if(staleBody)staleBody.replaceChildren();shell();let restoredPublic='inicio';try{const candidate=localStorage.getItem('cep_last_public_page');if(candidate&&document.getElementById(candidate))restoredPublic=candidate}catch(e){}publicLoad(restoredPublic);if(typeof window.showPublic==='function'){if(restoredPublic!=='inicio')window.showPublic(restoredPublic);else{document.querySelectorAll('#publicNav button').forEach(x=>x.classList.remove('active'));document.querySelector('#publicNav [data-page="inicio"]')?.classList.add('active')}}cleanUndefined(document.body);translateSelects(document.body);if(['researcher','collaborator'].includes(role()))window.openAdvanced('advResearcherPortal')});new MutationObserver(()=>{shell();cleanUndefined(document.body);translateSelects(document.body)}).observe(document.body,{childList:true,subtree:true});
})();