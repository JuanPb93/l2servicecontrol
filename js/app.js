/* Dethrone Control v1.7 — Chaos Golem MAIN e BOX. */
window.DethroneStart = (initialPayload, cloud) => {
  'use strict';
  const KEY = 'dethrone-control-v11';
  const OLD_KEY = 'dethrone-command-v1';
  const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const WEEK_NAMES = ['Qua', 'Qui', 'Sex', 'Sáb', 'Dom', 'Seg', 'Ter'];
  const $ = s => document.querySelector(s);
  const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const uid = () => (globalThis.crypto?.randomUUID?.() || `id-${Date.now()}-${Math.random().toString(36).slice(2,10)}`);
  const dateKey = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const today = () => dateKey(new Date());
  function fromKey(key){
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(key))) return null;
    const [y,m,d] = key.split('-').map(Number);
    const dt = new Date(y,m-1,d,12);
    return dateKey(dt) === key ? dt : null;
  }
  function plusDays(key,num) { const d=fromKey(key); if(!d) return today(); d.setDate(d.getDate()+num); return dateKey(d); }
  function dayOfWeek(key){return fromKey(key)?.getDay() ?? -1;}
  function golemWeekStart(key){const w=dayOfWeek(key);return w<0?today():plusDays(key,-((w-3+7)%7));}
  function fmt(key,options={day:'2-digit',month:'short',year:'numeric'}){const d=fromKey(key);return d?new Intl.DateTimeFormat('pt-BR',options).format(d):'—';}
  function miniDate(key){return fmt(key,{day:'2-digit',month:'2-digit'});}
  function isoTime(){return new Date().toISOString();}
  const bound=(v,min,max)=>Math.max(min,Math.min(max,Number(v)||0));
  const norm=x=>String(x||'').trim().toLocaleLowerCase('pt-BR');
  function shifts(day){
    const w=dayOfWeek(day);
    if(w===2) return [{id:'morning',max:2,label:'Manhã (07h–09h)'},{id:'night',max:2,label:'Noite extra (19h–21h) · opcional',optional:true}];
    if([1,3,4].includes(w))return [{id:'morning',max:2,label:'Manhã (07h–09h)'},{id:'night',max:2,label:'Noite (19h–21h)'}];
    return [{id:'night',max:4,label:'Noite (17h–21h)'}];
  }
  const requiredShifts=day=>shifts(day).filter(s=>!s.optional);
  const parties = [
    {id:'pt1',name:'PT 1',members:['GolemA1','GolemA2','GolemA3','GolemA4','GolemA5']},
    {id:'pt2',name:'PT 2',members:['GolemB1','GolemB2','GolemB3','GolemB4','GolemB5']},
    {id:'pt3',name:'PT 3',members:['GolemC1','GolemC2','GolemC3','GolemC4','GolemC5']},
    {id:'pt4',name:'PT 4',members:['GolemD1','GolemD2','GolemD3','GolemD4','GolemD5']}
  ];
  const mainParty={id:'main',name:'PT MAIN',members:['Juanzitoo','ForestQueen','ForestPrincess','ForestLady','FQTank','FQSpoil','FQCrafter']};
  const findGolemParty=id=>id===mainParty.id?mainParty:parties.find(p=>p.id===id);
  const golemSchedule={pt1:{days:[3,4,5],shift:'Manhã',pair:'pt3',label:'Qua–Sex'},pt2:{days:[3,4,5],shift:'Tarde',pair:'pt4',label:'Qua–Sex'},pt3:{days:[6,0,1],shift:'Manhã',pair:'pt1',label:'Sáb–Seg'},pt4:{days:[6,0,1],shift:'Tarde',pair:'pt2',label:'Sáb–Seg'}};
  const recoverySlots=['am','pm'];
  const slotLabel=slot=>slot==='am'?'Manhã':slot==='pm'?'Tarde':'';
  const defaultSlot=(partyId,date)=>partyId===mainParty.id?'am':dayOfWeek(date)===2?(['pt2','pt4'].includes(partyId)?'pm':'am'):'day';
  const golemSlot=(partyId,date,slot)=>(partyId===mainParty.id||dayOfWeek(date)===2)?(recoverySlots.includes(slot)?slot:defaultSlot(partyId,date)):'day';
  const recordSlot=g=>golemSlot(g.partyId,g.date,g.shift);
  const slotsFor=(date,partyId)=>partyId===mainParty.id||dayOfWeek(date)===2?recoverySlots:['day'];
  const slotSuffix=slot=>slot==='day'?'':` • ${slotLabel(slot)}`;
  const slotFields=(date,slot,partyId)=>partyId===mainParty.id||dayOfWeek(date)===2?{shift:slot}:{};
  function demo(){return {
    version:2, demo:true, migrated:false,
    clients:[{id:'demo-client',name:'Cliente de exemplo',startDate:'2026-11-04',startShift:'night',planDays:30,status:'active',characters:[{id:'demo-char',name:'Personagem de exemplo'}],demo:true}],
    logs:[
      {clientId:'demo-client',charId:'demo-char',date:'2026-11-04',shift:'night',hours:2},
      {clientId:'demo-client',charId:'demo-char',date:'2026-11-05',shift:'morning',hours:2},
      {clientId:'demo-client',charId:'demo-char',date:'2026-11-05',shift:'night',hours:2}
    ],
    golems:[],legacyBosses:[],legacyParties:[]
  };}
  function empty(){return {version:2,demo:false,migrated:false,clients:[],logs:[],golems:[],legacyBosses:[],legacyParties:[]};}
  function migrateOld(old){
    if(!old||!Array.isArray(old.clients)||!Array.isArray(old.sessions))throw Error('Backup antigo inválido');
    return {
      version:2,demo:!!old.demo,migrated:true,
      clients:old.clients.map(c=>({id:c.id,name:c.name,startDate:c.startDate,startShift:c.startShift||'morning',planDays:c.planDays||30,status:c.status||'active',characters:c.characters||[],demo:!!c.demo})),
      logs:old.sessions.filter(s=>fromKey(s.date)).map(s=>({clientId:s.clientId,charId:s.charId,date:s.date,shift:s.shift,hours:s.shift==='morning'?2:([0,5,6].includes(dayOfWeek(s.date))?4:2)})),
      golems:[],legacyBosses:old.bosses||[],legacyParties:old.parties||[]
    };
  }
  function validClosing(f){return !!f&&[f.price,f.egc,f.adena].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>0)&&Number.isInteger(f.contracted)&&f.contracted>0&&Number.isInteger(f.done)&&Number.isInteger(f.remaining)&&f.done>=0&&f.remaining>=0&&f.done+f.remaining===f.contracted&&['real','egc','adena'].includes(f.currency)&&[f.paid,f.refunded].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0)&&f.refunded<=f.paid&&!!fromKey(f.date);}
  function validate(v){
    return !!v && Array.isArray(v.clients) && Array.isArray(v.logs) && Array.isArray(v.golems) && v.clients.length<=300 && v.logs.length<=80000 && v.golems.length<=150000 && v.clients.every(c=>typeof c.id==='string'&&typeof c.name==='string'&&fromKey(c.startDate)&&Number.isInteger(c.planDays)&&c.planDays>=1&&c.planDays<=365&&['morning','night'].includes(c.startShift)&&(!c.closing||validClosing(c.closing))&&Array.isArray(c.characters)&&c.characters.length<=200&&c.characters.every(ch=>typeof ch.id==='string'&&typeof ch.name==='string')) && v.logs.every(l=>typeof l.clientId==='string'&&typeof l.charId==='string'&&fromKey(l.date)&&['morning','night'].includes(l.shift)&&Number.isInteger(l.hours)&&l.hours>=0&&l.hours<=4) && (v.golemClosedDays===undefined||(Array.isArray(v.golemClosedDays)&&v.golemClosedDays.length<=150000&&v.golemClosedDays.every(x=>x&&fromKey(x.date)&&Object.hasOwn(golemSchedule,x.partyId)&&(x.shift===undefined||(dayOfWeek(x.date)===2&&recoverySlots.includes(x.shift)))))) && v.golems.every(g=>fromKey(g.date)&&typeof g.partyId==='string'&&typeof g.character==='string'&&(g.partyId===mainParty.id?(mainParty.members.includes(g.character)&&recoverySlots.includes(g.shift)):(g.shift===undefined||(dayOfWeek(g.date)===2&&recoverySlots.includes(g.shift)))));
  }
  // Os dados vêm do Supabase DEPOIS do PIN ser validado no servidor.
  // O antigo localStorage é apenas uma fonte opcional para migração manual.
  let state = initialPayload ? structuredClone(initialPayload) : empty();
  if (!validate(state)) throw Error('O banco retornou dados incompatíveis. Nenhum registro foi alterado.');
  // Versões anteriores podiam registrar o mesmo personagem várias vezes no dia.
  // Preservamos uma participação por personagem/data/turno de terça.
  function deduplicateGolems(){
    const seen=new Set();
    state.golems=state.golems.filter(g=>{
      const key=JSON.stringify([g.partyId,g.character,g.date,recordSlot(g)]);
      if(seen.has(key))return false;
      seen.add(key);return true;
    });
    state.version=3;
  }
  deduplicateGolems();
  const ui={tab:'service',clientId:state.clients[0]?.id||'',serviceDate:today(),golemDate:today(),week:golemWeekStart(today()),historyService:'all',historyPayment:'all'};
  function save(){
    // A fila guarda uma cópia pendente neste navegador antes de enviar ao Supabase.
    cloud.push(state);
    return true;
  }
  cloud.onRemote(remote => {
    if (!validate(remote)) { toast('A nuvem retornou dados inválidos. Nenhuma alteração aplicada.',true); return; }
    state=structuredClone(remote);
    deduplicateGolems();
    ui.clientId=state.clients.some(c=>c.id===ui.clientId)?ui.clientId:(state.clients[0]?.id||'');
    closeModal();render();
  });
  function toast(txt,bad=false){const el=document.createElement('div');el.className=`toast ${bad?'error':''}`;el.textContent=txt;$('#toast-root').append(el);setTimeout(()=>el.remove(),3600);}
  const getClient=id=>state.clients.find(c=>c.id===id);
  function getHours(clientId,charId,date,shift){return state.logs.find(l=>l.clientId===clientId&&l.charId===charId&&l.date===date&&l.shift===shift)?.hours||0;}
  function allowed(client,date,shift){
    return date>=client.startDate&&!(date===client.startDate&&client.startShift==='night'&&shift==='morning');
  }
  function completeDay(client,ch,date){
    if(date<client.startDate)return false;
    const schedule=requiredShifts(date);
    return schedule.every(s=>allowed(client,date,s.id)&&getHours(client.id,ch.id,date,s.id)>=s.max);
  }
  function recordedHours(client,ch){return state.logs.filter(l=>l.clientId===client.id&&l.charId===ch.id).reduce((s,l)=>s+l.hours,0);}
  function dayProgress(client,ch,date){
    const s=requiredShifts(date),total=s.reduce((a,x)=>a+x.max,0);
    const actual=s.reduce((a,x)=>a+(allowed(client,date,x.id)?getHours(client.id,ch.id,date,x.id):0),0);
    return {actual,total,complete:actual===total&&s.every(x=>allowed(client,date,x.id))};
  }
  function completedCount(client,ch){
    if(today()<client.startDate)return 0;
    let n=0,d=client.startDate;
    for(let i=0;i<1100&&d<=today();i++,d=plusDays(d,1))if(completeDay(client,ch,d))n++;
    return n;
  }
  function clientProgress(client){return client.characters.length?Math.min(...client.characters.map(ch=>completedCount(client,ch))):0;}
  function clientHours(client){return client.characters.reduce((x,ch)=>x+recordedHours(client,ch),0);}
  function eligibleDay(client,date){return requiredShifts(date).every(s=>allowed(client,date,s.id));}
  function slotStart(slot){return slot.id==='morning'?7:21-slot.max;}
  function clock(hour){return `${String(hour).padStart(2,'0')}h`;}
  function extraHours(client,ch,date){
    return dayOfWeek(date)===2&&allowed(client,date,'night')?Math.min(2,getHours(client.id,ch.id,date,'night')):0;
  }
  // Mantém a regra original: dias completos obrigatórios; a terça à noite
  // não integra a meta. Cada semana regular soma 26h (6 x 4h + 2h).
  function requiredHoursFrom(client,date,days){
    if(days<=0)return 0;
    if(!eligibleDay(client,date))date=plusDays(date,1);
    let total=Math.floor(days/7)*26;
    for(let i=0;i<days%7;i++)total+=requiredShifts(plusDays(date,i)).reduce((n,s)=>n+s.max,0);
    return total;
  }
  function forecastDetails(client,ch){
    const now=today();
    let completed=0,credit=0;
    const finish=(date,hour)=>({date,time:clock(hour),hoursRemaining:0});
    // Repassa os registros cronologicamente. Assim, um pacote encerrado
    // com crédito e um último dia parcial continua encerrado nos dias seguintes.
    for(let date=client.startDate,i=0;date<=now&&i<1500;date=plusDays(date,1),i++){
      const eligible=eligibleDay(client,date),slots=requiredShifts(date);
      let need=requiredHoursFrom(client,date,client.planDays-completed)-credit;
      if(eligible&&credit>0&&need<=0)return finish(date,slotStart(slots[0]));
      let done=0;
      if(eligible){
        for(const slot of slots){
          const actual=Math.min(slot.max,getHours(client.id,ch.id,date,slot.id));
          if(actual>0&&need-done<=actual)return finish(date,slotStart(slot)+Math.max(0,need-done));
          done+=actual;
        }
      }
      const extra=extraHours(client,ch,date);
      if(extra>0&&need-done<=extra)return finish(date,19+Math.max(0,need-done));
      credit+=extra;
      if(date===now)break;
      if(eligible&&completeDay(client,ch,date))completed++;
    }
    // Projeta somente turnos obrigatórios futuros, descontando créditos
    // efetivamente registrados e as horas obrigatórias realizadas hoje.
    let date=client.startDate>now?client.startDate:now;
    const doneToday=date===now&&eligibleDay(client,date)?requiredShifts(date).reduce((n,s)=>n+Math.min(s.max,getHours(client.id,ch.id,date,s.id)),0):0;
    const remaining=Math.max(0,requiredHoursFrom(client,date,client.planDays-completed)-credit-doneToday);
    let left=remaining;
    for(let i=0;i<1500;i++,date=plusDays(date,1)){
      if(!eligibleDay(client,date))continue;
      for(const slot of requiredShifts(date)){
        const done=date===now?Math.min(slot.max,getHours(client.id,ch.id,date,slot.id)):0;
        const available=slot.max-done;
        if(available<=0)continue;
        if(left<=available)return {date,time:clock(slotStart(slot)+done+left),hoursRemaining:remaining};
        left-=available;
      }
    }
    return {date:null,time:'—',hoursRemaining:remaining};
  }
  function clientFinished(client,forecast){return !!client?.closing|| (!!forecast?.date&&forecast.hoursRemaining===0);}
  function clientForecastDetails(client){
    if(client?.closing)return {date:client.closing.date,time:client.closing.time,hoursRemaining:client.closing.remaining};
    if(!client?.characters?.length)return null;
    const details=client.characters.map(ch=>forecastDetails(client,ch));
    const last=details.filter(item=>item.date).sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time)).at(-1);
    if(!last)return null;
    // Personagens podem jogar em paralelo: não somar horas de personagens.
    // O maior saldo individual indica a maior quantidade de horas pendentes.
    return {date:last.date,time:last.time,hoursRemaining:Math.max(...details.map(item=>item.hoursRemaining))};
  }
  // Campos opcionais no mesmo JSON; registros antigos continuam válidos.
  const currencies={real:'Real (R$)',egc:'EGC',adena:'Adena (B)'};
  const numfmt=(n,d=2)=>Number(n).toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
  const money=n=>'R$ '+numfmt(n);
  const round=n=>Math.round((n+Number.EPSILON)*100)/100;
  const validPositive=n=>Number.isFinite(n)&&n>0&&n<=100000000;
  const validAmount=n=>Number.isFinite(n)&&n>=0&&n<=100000000;
  function terms(c){return {price:c.finance?c.finance.price:(c.planDays===30?190:null),egc:c.finance?.egc??0.40,adena:c.finance?.adena??0.85};}
  function financialHours(c){
    const contracted=requiredHoursFrom(c,c.startDate,c.planDays);
    const remaining=Math.max(0,Math.min(contracted,clientForecastDetails(c)?.hoursRemaining??contracted));
    return {contracted,remaining,done:contracted-remaining};
  }
  const unit=(t,k)=>k==='real'?1:t[k];
  const fmtCurrency=(v,k)=>k==='real'?money(v):numfmt(v)+(k==='egc'?' EGC':' B');
  function financialValues(f){
    const exact=f.price*f.done/f.contracted;
    return Object.fromEntries(Object.keys(currencies).map(k=>{
      const full=round(f.price/unit(f,k)),used=round(exact/unit(f,k));
      return [k,{full,used,left:round(full-used),hour:f.price/f.contracted/unit(f,k)}];
    }));
  }
  function balance(f){
    const k=f.currency||'real',due=financialValues(f)[k].used;
    const paid=round(f.paid||0),refunded=round(f.refunded||0),net=round(paid-refunded),delta=round(due-net);
    return {k,due,paid,refunded,net,delta,status:delta<0?'refund':delta===0?'paid':net>0?'partial':'pending'};
  }
  const paymentNames={pending:'Pendente',partial:'Parcial',paid:'Pago / quitado',refund:'Devolução pendente',unknown:'Não registrado'};
  function paymentTag(c){const status=c.closing?balance(c.closing).status:'unknown';return `<span class="tag ${status==='paid'?'good':status==='unknown'?'':'warn'}">${paymentNames[status]}</span>`;}
  function closeLabel(c){return c.closing?(c.closing.remaining?'Finalizado antecipadamente':'Finalizado'):clientFinished(c,clientForecastDetails(c))?'Concluído · a finalizar':c.status==='paused'?'Pausado':'Ativo';}
  function financeTable(f){const v=financialValues(f);return `<div class="table-wrap"><table class="finance-table"><thead><tr><th>Descrição</th><th>Real</th><th>EGC</th><th>Adena (B)</th></tr></thead><tbody>${[['hour','Por hora'],['full','Pacote integral'],['used','Horas realizadas (a pagar)'],['left','Horas restantes (saldo)']].map(([key,label])=>`<tr><td>${label}</td>${Object.keys(currencies).map(k=>`<td>${key==='hour'?(k==='real'?'R$ ':'')+numfmt(v[k][key],4):k==='real'?money(v[k][key]):numfmt(v[k][key])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;}
  function moneySummary(f){const b=balance(f);return `<div class="finance-balance"><span>${b.delta>0?'Saldo a receber':b.delta<0?'Saldo a devolver':'Acerto quitado'}</span><strong>${fmtCurrency(Math.abs(b.delta),b.k)}</strong><small>Recebido: ${fmtCurrency(b.paid,b.k)} · Devolvido: ${fmtCurrency(b.refunded,b.k)}</small></div>`;}
  function currencyOptions(k){return Object.entries(currencies).map(([id,label])=>`<option value="${id}" ${id===k?'selected':''}>${label}</option>`).join('');}
  function closureDetails(c){const f=c.closing;return `<div class="finance-card"><div class="week-head"><div><h3>Acerto financeiro · ${fmt(f.date)}</h3><p>Valores e horas congelados no encerramento.</p></div>${paymentTag(c)}</div><div class="finance-hours"><span>Contratadas <b>${f.contracted}h</b></span><span>Realizadas (crédito) <b>${f.done}h</b></span><span>Restantes <b>${f.remaining}h</b></span></div>${financeTable(f)}${moneySummary(f)}<div class="toolbar"><button class="btn primary btn-small" data-action="payment" data-id="${esc(c.id)}">${balance(f).status==='paid'?'Editar pagamento':'Registrar pagamento / devolução'}</button><button class="btn secondary btn-small" data-action="copy-finance" data-id="${esc(c.id)}">Copiar resumo financeiro</button></div>${f.note?`<p class="guide">Motivo: ${esc(f.note)}</p>`:''}${f.paymentDate?`<p class="guide">Última atualização financeira: ${fmt(f.paymentDate)}</p>`:''}</div>`;}
  function financeStats(){
    const closed=state.clients.filter(c=>c.closing),tot={receive:0,received:0,refund:0,pending:0};
    for(const c of closed){const f=c.closing,b=balance(f),r=unit(f,b.k);tot.receive+=Math.max(0,b.delta)*r;tot.refund+=Math.max(0,-b.delta)*r;tot.received+=b.net*r;if(b.delta>0)tot.pending++;}
    return `<div class="stat-row finance-stats"><div class="stat"><span class="stat-label">Total a receber</span><strong class="gold">${money(tot.receive)}</strong><small>${tot.pending} service(s) com saldo a receber</small></div><div class="stat"><span class="stat-label">Total recebido líquido</span><strong class="green">${money(tot.received)}</strong><small>Equivalente em reais · services finalizados</small></div><div class="stat"><span class="stat-label">Total a devolver</span><strong>${money(tot.refund)}</strong><small>Cotações congeladas por service</small></div></div>`;
  }
  function renderHistory(){
    const selected=state.clients.filter(c=>{const f=c.closing,completed=clientFinished(c,clientForecastDetails(c)),s=ui.historyService,p=ui.historyPayment,b=f?balance(f):null;return (s==='all'||s==='closed'&&!!f||s==='early'&&!!f&&f.remaining>0||s==='normal'&&!!f&&f.remaining===0||s==='ready'&&!f&&completed||s==='open'&&!f&&!completed)&&(p==='all'||p==='pending'&&b?.delta>0||p==='paid'&&b?.status==='paid'||p==='refund'&&b?.status==='refund'||p==='unknown'&&!f);});
    const opts=(arr,val)=>arr.map(([k,l])=>`<option value="${k}" ${k===val?'selected':''}>${l}</option>`).join('');
    return `${financeStats()}<section class="panel"><div class="panel-header"><div><h2>Histórico e pagamentos</h2><p>Localize services encerrados e faça o acerto sem reabrir a contagem.</p></div><button class="btn primary btn-small" data-action="pending-filter">Finalizados a receber</button></div><div class="panel-body"><div class="field-grid finance-filters"><div class="field"><label for="history-service">Status do Service</label><select id="history-service">${opts([['all','Todos'],['open','Em andamento / pausados'],['ready','Concluídos a finalizar'],['closed','Finalizados (todos)'],['early','Finalizados antecipadamente'],['normal','Finalizados normalmente']],ui.historyService)}</select></div><div class="field"><label for="history-payment">Status financeiro</label><select id="history-payment">${opts([['all','Todos'],['pending','Pendente (inclui parcial)'],['paid','Pago / quitado'],['refund','Devolução pendente'],['unknown','Não registrado']],ui.historyPayment)}</select></div></div><div class="history-list">${selected.length?selected.map(c=>`<div class="history-item"><div><strong>${esc(c.name)}</strong><p>${fmt(c.startDate)} · ${closeLabel(c)}</p>${c.closing?`<small>${c.closing.done}h / ${c.closing.contracted}h · ${c.closing.remaining}h restantes</small>`:''}</div><div>${paymentTag(c)}${c.closing?`<small class="history-money">${fmtCurrency(Math.abs(balance(c.closing).delta),balance(c.closing).k)} ${balance(c.closing).delta<0?'a devolver':balance(c.closing).delta>0?'a receber':'em aberto'}</small>`:''}</div><div class="toolbar"><button class="btn secondary btn-small" data-action="open-service" data-id="${esc(c.id)}">Ver service</button>${c.closing?`<button class="btn primary btn-small" data-action="payment" data-id="${esc(c.id)}">${balance(c.closing).status==='paid'?'Editar pagamento':'Registrar pagamento'}</button>`:c.characters.length&&c.startDate<=today()?`<button class="btn primary btn-small" data-action="finish-client" data-id="${esc(c.id)}">Finalizar Service</button>`:''}</div></div>`).join(''):'<p class="history-empty">Nenhum service encontrado para estes filtros.</p>'}</div></div></section>`;
  }
  function finishModal(c){
    if(!c||c.closing||!c.characters.length||c.startDate>today())return;
    const h=financialHours(c),t=terms(c);
    modal(h.remaining?'Finalizar Service antecipadamente':'Finalizar Service',`<form id="finish-form" data-id="${esc(c.id)}"><p>${esc(c.name)} · ${fmt(c.startDate)}</p><div class="finance-hours"><span>Contratadas <b>${h.contracted}h</b></span><span>Realizadas (crédito) <b>${h.done}h</b></span><span>Restantes <b>${h.remaining}h</b></span></div><p class="guide">Horas financeiras = meta original menos o saldo do sistema (não soma personagens simultâneos nem dias parciais anteriores que não geraram crédito).</p><div class="field-grid finance-filters"><div class="field"><label>Valor do pacote (R$)</label><input name="price" type="number" min="0.01" max="100000000" step="0.01" required value="${t.price??''}"></div><div class="field"><label>R$ por EGC</label><input name="egc" type="number" min="0.000001" max="100000000" step="0.000001" required value="${t.egc}"></div><div class="field"><label>R$ por 1B de Adena</label><input name="adena" type="number" min="0.000001" max="100000000" step="0.000001" required value="${t.adena}"></div><div class="field"><label>Moeda do acerto</label><select name="currency">${currencyOptions('real')}</select></div></div><div id="finish-values"></div><div class="field-grid finance-filters"><div class="field"><label>Situação do pagamento</label><select name="mode"><option value="pending">Pendente (não pago)</option><option value="settled">Pago pelo realizado</option><option value="full">Pacote integral já pago</option><option value="custom">Pagamento parcial / outro valor</option></select></div><div class="field"><label>Total já recebido (na moeda escolhida)</label><input name="paid" type="number" min="0" max="100000000" step="0.01" value="0" required readonly></div><div class="field wide"><label>Motivo (opcional)</label><input name="note" maxlength="300" placeholder="Ex.: solicitação do cliente"></div></div><div id="finish-balance"></div><p class="guide">O encerramento bloqueia novas marcações e preserva o histórico. Pagamentos pendentes poderão ser registrados depois.</p><div class="modal-foot" style="padding:16px 0 0;border:0"><button type="button" class="btn secondary" data-action="close-modal">Cancelar</button><button type="submit" class="btn primary">Confirmar e finalizar Service</button></div></form>`);
    updateFinish();
  }
  function readFinish(form){const c=getClient(form.dataset.id);if(!c||c.closing)return null;const d=new FormData(form),t={price:Number(d.get('price')),egc:Number(d.get('egc')),adena:Number(d.get('adena'))},currency=d.get('currency');if(!Object.values(t).every(validPositive)||!currencies[currency])return null;return {...financialHours(c),...t,currency,paid:Number(d.get('paid')),refunded:0,note:String(d.get('note')||'').trim()};}
  function updateFinish(){const form=$('#finish-form');if(!form)return;const f=readFinish(form),paid=form.elements.paid,mode=form.elements.mode.value;paid.readOnly=mode!=='custom';if(!f){$('#finish-values').textContent='Informe valores válidos para calcular.';$('#finish-balance').innerHTML='';return;}const v=financialValues(f)[f.currency];if(mode!=='custom')paid.value=mode==='full'?v.full:mode==='settled'?v.used:0;f.paid=Number(paid.value);$('#finish-values').innerHTML=financeTable(f);$('#finish-balance').innerHTML=validAmount(f.paid)?moneySummary(f):'';}
  function saveFinish(form){updateFinish();const f=readFinish(form),c=getClient(form.dataset.id);if(!f||!c||!validAmount(f.paid)||c.startDate>today()||!c.characters.length){toast('Confira os valores financeiros.',true);return;}if(!confirm(`Finalizar ${c.name} com ${f.remaining}h restantes? As horas ficarão bloqueadas.`))return;c.finance={price:f.price,egc:f.egc,adena:f.adena};c.closing={...f,date:today(),time:new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),closedAt:isoTime(),paymentDate:f.paid>0?today():null,paymentUpdatedAt:f.paid>0?isoTime():null};c.status='finished';save();closeModal();render();toast('Service finalizado. Acerto financeiro salvo.');}
  function paymentModal(c){if(!c?.closing)return;const f=c.closing,b=balance(f);modal('Registrar pagamento / devolução',`<form id="payment-form" data-id="${esc(c.id)}"><p>${esc(c.name)} · ${currencies[b.k]} · valores congelados</p>${financeTable(f)}<div class="field-grid finance-filters"><div class="field"><label>Moeda do pagamento</label><select name="currency" ${b.paid||b.refunded?'disabled':''}>${currencyOptions(b.k)}</select><small>Moeda fixa após registrar valores recebidos.</small></div><div class="field"><label>Data do registro</label><input type="date" name="date" max="${today()}" value="${today()}" required></div><div class="field"><label>Total acumulado recebido</label><input name="paid" type="number" min="0" max="100000000" step="0.01" value="${b.paid}" required></div><div class="field"><label>Total acumulado devolvido</label><input name="refunded" type="number" min="0" max="100000000" step="0.01" value="${b.refunded}" required></div></div><div id="payment-balance"></div><div class="toolbar"><button type="button" class="btn secondary btn-small" data-action="settle-payment">Preencher quitação</button></div><div class="modal-foot" style="padding:16px 0 0;border:0"><button type="button" class="btn secondary" data-action="close-modal">Cancelar</button><button type="submit" class="btn primary">Salvar pagamento</button></div></form>`);updatePayment();}
  function readPayment(form){const c=getClient(form.dataset.id);if(!c?.closing)return null;const f=c.closing,paid=Number(form.elements.paid.value),refunded=Number(form.elements.refunded.value),currency=form.elements.currency.value,date=form.elements.date.value;if(!validAmount(paid)||!validAmount(refunded)||refunded>paid||!currencies[currency]||!fromKey(date)||date>today()||((f.paid||f.refunded)&&currency!==f.currency))return null;return {...f,paid,refunded,currency,paymentDate:date};}
  function updatePayment(){const form=$('#payment-form');if(!form)return;const f=readPayment(form);$('#payment-balance').innerHTML=f?moneySummary(f):'<p class="warning">Confira os valores (a devolução não pode superar o recebido).</p>';}
  function settlePayment(){const form=$('#payment-form'),f=form&&readPayment(form);if(!f)return;const b=balance(f);if(b.delta>0)form.elements.paid.value=round(b.paid+b.delta);else if(b.delta<0)form.elements.refunded.value=round(b.refunded-b.delta);updatePayment();}
  function savePayment(form){const f=readPayment(form),c=getClient(form.dataset.id);if(!f||!c){toast('Dados de pagamento inválidos.',true);return;}c.closing={...f,paymentUpdatedAt:isoTime()};save();closeModal();render();toast('Pagamento atualizado.');}
  async function copyFinance(c){if(!c?.closing)return;const f=c.closing,v=financialValues(f),b=balance(f);const text=[`Service: ${c.name}`,`Início: ${fmt(c.startDate)} | Encerramento: ${fmt(f.date)}`,`Contratadas: ${f.contracted}h | Realizadas (crédito): ${f.done}h | Restantes: ${f.remaining}h`,...Object.keys(currencies).map(k=>`${currencies[k]}: pacote ${fmtCurrency(v[k].full,k)} | realizado ${fmtCurrency(v[k].used,k)} | restante ${fmtCurrency(v[k].left,k)}`),`${paymentNames[b.status]} | ${b.delta<0?'A devolver':'A receber'}: ${fmtCurrency(Math.abs(b.delta),b.k)}`].join('\n');try{await navigator.clipboard.writeText(text);toast('Resumo financeiro copiado.');}catch{modal('Copiar resumo financeiro',`<div class="field"><textarea readonly rows="10">${esc(text)}</textarea></div>`);}}
  function forecastLabel(info){return info?.date?`${fmt(info.date,{day:'2-digit',month:'2-digit',year:'numeric'})} · ${info.time}`:'—';}
  // Um registro por dia normal; terça possui dois turnos independentes.
  function golemDone(partyId,character,date,slot=defaultSlot(partyId,date)){
    return state.golems.some(g=>g.partyId===partyId&&g.character===character&&g.date===date&&recordSlot(g)===slot);
  }
  function weekDates(){return Array.from({length:7},(_,i)=>plusDays(ui.week,i));}
  function weekCount(partyId,char,first=ui.week){
    const last=plusDays(first,6);
    return new Set(state.golems.filter(g=>g.partyId===partyId&&g.character===char&&g.date>=first&&g.date<=last).map(g=>`${g.date}/${recordSlot(g)}`)).size;
  }
  function golemCountBefore(partyId,char,date,slot=defaultSlot(partyId,date)){
    const first=golemWeekStart(date);
    return new Set(state.golems.filter(g=>g.partyId===partyId&&g.character===char&&g.date>=first&&(g.date<date||(g.date===date&&slot==='pm'&&recordSlot(g)==='am'))).map(g=>`${g.date}/${recordSlot(g)}`)).size;
  }
  function golemPartyMarked(partyId,date,slot=defaultSlot(partyId,date)){return state.golems.some(g=>g.partyId===partyId&&g.date===date&&recordSlot(g)===slot);}
  function golemPairedMarked(partyId,date,slot=defaultSlot(partyId,date)){
    if(partyId===mainParty.id)return false;
    // Terça: qualquer PT pode ocupar cada turno, mas apenas uma por turno.
    return dayOfWeek(date)===2?parties.some(p=>p.id!==partyId&&golemPartyMarked(p.id,date,slot)):golemPartyMarked(golemSchedule[partyId].pair,date,slot);
  }
  function golemScheduled(partyId,date){return partyId===mainParty.id||golemSchedule[partyId].days.includes(dayOfWeek(date));}
  function golemClosed(partyId,date,slot=defaultSlot(partyId,date)){return (state.golemClosedDays||[]).some(x=>x.partyId===partyId&&x.date===date&&recordSlot(x)===slot);}
  function golemCanAdd(partyId,char,date,slot=defaultSlot(partyId,date)){
    return !!fromKey(date)&&slotsFor(date,partyId).includes(slot)&&date<=today()&&!golemDone(partyId,char,date,slot)&&!golemPairedMarked(partyId,date,slot)&&weekCount(partyId,char,golemWeekStart(date))<3;
  }
  // A perda pertence ao dia original; uma recuperação posterior não muda esse histórico.
  function golemCellState(partyId,char,date,slot=defaultSlot(partyId,date)){
    if(partyId===mainParty.id){
      if(golemDone(partyId,char,date,slot))return 'checked';
      if(weekCount(partyId,char,golemWeekStart(date))>=3)return 'goal';
      if(date<today())return 'unused';
      return date>today()?'planned':'recovery';
    }
    const scheduled=golemScheduled(partyId,date),recovery=dayOfWeek(date)===2;
    const active=scheduled||golemPartyMarked(partyId,date,slot)||golemClosed(partyId,date,slot);
    const pair=golemPairedMarked(partyId,date,slot),before=golemCountBefore(partyId,char,date,slot);
    if(golemDone(partyId,char,date,slot))return pair?'conflict':'checked';
    if(recovery&&weekCount(partyId,char,golemWeekStart(date))>=3)return 'goal';
    if(pair)return 'blocked';
    if(before>=3)return 'goal';
    if(recovery){
      if(date<today()||golemClosed(partyId,date,slot))return 'unused';
      return date>today()?'recovery-future':'recovery';
    }
    if(!active)return 'off';
    if(date<today()||golemClosed(partyId,date,slot))return 'missed';
    return date>today()?'planned':'pending';
  }
  const golemStates={checked:['✓','Realizada'],conflict:['✓','Realizada — conflito antigo entre PTs; revise as marcações'],blocked:['⊘','Bloqueada por outra PT no turno'],goal:['✓','Meta de 3/3 já atingida'],unused:['–','Recuperação não utilizada'],off:['–','Fora da escala (troca excepcional permitida)'],missed:['×','Quest perdida'],planned:['·','Programada'],pending:['!','Pendente hoje'],recovery:['↻','Disponível para recuperação'],'recovery-future':['↻','Recuperação prevista, se ainda faltar quest']};
  function golemBulkAllowed(p,date,slot=defaultSlot(p.id,date)){
    return date<=today()&&!p.members.every(ch=>weekCount(p.id,ch,golemWeekStart(date))>=3)&&p.members.some(ch=>golemCanAdd(p.id,ch,date,slot)||golemDone(p.id,ch,date,slot));
  }
  function golemMisses(p,days){return p.members.reduce((n,ch)=>n+days.filter(d=>dayOfWeek(d)!==2&&golemCellState(p.id,ch,d)==='missed').length,0);}
  function golemRemaining(p,first=ui.week){return p.members.reduce((n,ch)=>n+Math.max(0,3-weekCount(p.id,ch,first)),0);}
  function recoveryEligible(p,date,slot){return (golemPairedMarked(p.id,date,slot)||golemClosed(p.id,date,slot))?[]:p.members.filter(ch=>!golemDone(p.id,ch,date,slot)&&weekCount(p.id,ch,golemWeekStart(date))<3);}
  function maxRecovery(date){
    const choices=slot=>[null,...parties.filter(p=>recoveryEligible(p,date,slot).length)];
    let max=0;
    for(const am of choices('am'))for(const pm of choices('pm')){
      const counts=new Map();
      for(const [p,slot] of [[am,'am'],[pm,'pm']])if(p)for(const ch of recoveryEligible(p,date,slot)){
        const key=p.id+'/'+ch;counts.set(key,Math.min(3-weekCount(p.id,ch,golemWeekStart(date)),(counts.get(key)||0)+1));
      }
      max=Math.max(max,[...counts.values()].reduce((a,b)=>a+b,0));
    }
    return max;
  }
  function golemFinalize(el){
    const p=parties.find(p=>p.id===el.dataset.party),date=el.dataset.date;
    if(!p||!fromKey(date)||date!==today())return;
    const slot=golemSlot(p.id,date,el.dataset.shift);
    if(golemClosed(p.id,date,slot)){
      state.golemClosedDays=state.golemClosedDays.filter(x=>!(x.partyId===p.id&&x.date===date&&recordSlot(x)===slot));
      save();render();toast(`${p.name}${slotSuffix(slot)}: turno reaberto.`);return;
    }
    if(golemPairedMarked(p.id,date,slot)||!(golemScheduled(p.id,date)||golemPartyMarked(p.id,date,slot)||dayOfWeek(date)===2))return;
    state.golemClosedDays=[...(state.golemClosedDays||[]),{partyId:p.id,date,...slotFields(date,slot)}];
    save();render();toast(`${p.name}${slotSuffix(slot)}: turno encerrado. Marcações continuam corrigíveis.`);
  }
  const weeklyComplete=()=>parties.reduce((sum,p)=>sum+p.members.filter(ch=>weekCount(p.id,ch)>=3).length,0);
  function render(){
    document.querySelectorAll('[data-tab]').forEach(btn=>{const selected=ui.tab===btn.dataset.tab;btn.classList.toggle('active',selected);btn.setAttribute('aria-selected',selected?'true':'false');});
    $('#main-content').innerHTML=ui.tab==='service'?renderService():ui.tab==='history'?renderHistory():ui.tab==='golem-main'?renderGolemMain():renderGolem();
  }
  function renderService(){
    const active=state.clients.filter(c=>c.status==='active'&&!clientFinished(c,clientForecastDetails(c))).length;
    const current=getClient(ui.clientId)||state.clients[0];
    if(current)ui.clientId=current.id;
    const forecast=current?clientForecastDetails(current):null;
    return `
      <div class="stat-row"><div class="stat"><span class="stat-label">Services ativos</span><strong>${active}</strong><small>clientes em andamento</small></div>
      <div class="stat"><span class="stat-label">Dias concluídos ${current?'(selecionado)':''}</span><strong class="gold">${current?clientProgress(current):'0'}<span style="color:#748297;font-size:17px">/${current?.planDays||30}</span></strong><small>somente dias completos</small></div>
      <div class="stat"><span class="stat-label">${current?.closing?'Encerramento':'Previsão de término'}</span><strong class="forecast-date">${forecastLabel(forecast)}</strong><small class="forecast-hours">${forecast?`◷ ${forecast.hoursRemaining}h ${current?.closing?'não realizadas':'restantes de Dethrone'}`:'Aguardando cadastro'}</small></div></div>
      ${financeStats()}
      <section class="panel"><div class="panel-header"><div><h2>Meus services</h2><p>Escolha um cliente ou cadastre um novo.</p></div><button class="btn primary btn-small" data-action="new-client">＋ Novo service</button></div>
      <div class="panel-body">${state.migrated?`<div class="notice" style="margin-bottom:13px">Dados da versão anterior recuperados. As sessões antigas foram importadas como horas completas. Os antigos bosses estão guardados no backup, mas não contam para a nova meta individual.</div>`:''}
        ${state.demo?`<div class="hint" style="margin:0 0 14px"><span>✦</span><span>Há um service de exemplo iniciado em 04/11/2026 à noite. <button class="btn btn-small ghost" style="margin-left:9px" data-action="remove-demo">Remover exemplo</button></span></div>`:''}
        ${state.clients.length?`<div class="client-strip">${state.clients.map(c=>`<button class="client-choice ${current?.id===c.id?'active':''}" data-action="select-client" data-id="${esc(c.id)}">${esc(c.name)}<small>${c.closing?'Finalizado':`${clientProgress(c)}/${c.planDays}`}</small></button>`).join('')}</div>`:''}
        ${current?renderClient(current):`<div class="empty-state"><div class="empty-icon">◷</div><h2>Nenhum service cadastrado</h2><p>Adicione o primeiro cliente e os personagens para começar a controlar horas e datas.</p><button class="btn primary" data-action="new-client">＋ Cadastrar service</button></div>`}
      </div></section>`;
  }
  function renderClient(c){
    const progress=clientProgress(c),end=clientForecastDetails(c),totalH=clientHours(c),day=ui.serviceDate;
    const isFinished=clientFinished(c,end);
    const schedule=shifts(day);
    const upcoming=day>=c.startDate;
    const canMark=!c.closing&&day<=today()&&upcoming;
    const completion=c.closing?Math.round(c.closing.done/c.closing.contracted*100):isFinished?100:Math.round(Math.min(100,progress/c.planDays*100));
    return `<div class="service-summary"><div><h2>${esc(c.name)}</h2><p>Início: <b>${fmt(c.startDate)}</b> · ${c.startShift==='night'?'somente à noite':'pela manhã'} · ${c.characters.length} personagem(ns)</p>
      <div class="meta-tags"><span class="tag ${isFinished?'good':''}">${c.closing?`${c.closing.done}/${c.closing.contracted}h creditadas`:isFinished?'✓ Pacote concluído':`${progress}/${c.planDays} dias completos`}</span><span class="tag">◷ ${totalH}h registradas</span>${c.status==='paused'?'<span class="tag warn">Pausado</span>':''}<span class="tag ${isFinished?'good':'warn'}">${isFinished?closeLabel(c):'Previsão: '+forecastLabel(end)}</span></div></div>
      <div class="toolbar">${c.closing?paymentTag(c):`<button class="btn btn-small secondary" data-action="edit-client" data-id="${esc(c.id)}">✎ Editar</button><button class="btn btn-small primary" data-action="finish-client" data-id="${esc(c.id)}" ${!c.characters.length||c.startDate>today()?'disabled':''}>${isFinished?'Finalizar Service':'Finalizar antecipadamente'}</button>`}<button class="btn btn-small danger" data-action="delete-client" data-id="${esc(c.id)}">Excluir</button></div></div>
      <div class="progressbar"><i style="width:${completion}%"></i></div>
      ${c.closing?closureDetails(c):''}
      <p class="guide"><b>Contagem:</b> o dia só conta quando todas as horas previstas forem cumpridas. Você pode marcar 1h, 2h, 3h ou 4h; as horas parciais ficam registradas. Dias incompletos já passados adiam a previsão. <b>Horas restantes:</b> saldo de sessões necessárias para completar o pacote, considerando as horas feitas hoje e os créditos de terça à noite (0h, 1h ou 2h opcionais, sem aumentar a meta). Esses créditos podem antecipar o encerramento mesmo sem completar o último dia. Em services com vários personagens, aparece o maior saldo individual, sem somar horas simultâneas.</p>
      <div class="divider"></div>
      <div class="date-tools"><div><h2 style="margin-bottom:3px">Registro diário</h2><p style="font-size:11px;margin:0">Marque quantas horas cada personagem fez.</p></div>
        <div class="date-navigator"><button class="btn btn-icon secondary" data-action="service-prev" aria-label="Dia anterior">‹</button><input class="date-input" id="service-date" type="date" value="${day}" max="${today()}" aria-label="Data do Dethrone"><button class="btn btn-icon secondary" data-action="service-next" aria-label="Próximo dia" ${day>=today()?'disabled':''}>›</button><button class="btn btn-small ghost" data-action="service-today">Hoje</button></div></div>
      <div class="summary-line"><span class="tag">${WEEKDAYS[dayOfWeek(day)]}, ${fmt(day)}</span>${schedule.map(s=>`<span class="tag">${s.label}</span>`).join('')}${!upcoming?'<span class="tag warn">Antes do início do pacote</span>':''}</div>
      <div class="table-wrap"><table class="daily-table"><thead><tr><th>Personagem</th><th>Manhã</th><th>Noite</th><th>Dia</th></tr></thead><tbody>
      ${c.characters.map(ch=>{
        const dp=dayProgress(c,ch,day);
        const status=dp.complete?'<span class="status-text complete">✓ Completo</span>':dp.actual?`<span class="status-text partial">${dp.actual}h/${dp.total}h</span>`:'<span class="status-text">Pendente</span>';
        const morning=schedule.find(x=>x.id==='morning'),night=schedule.find(x=>x.id==='night');
        const selector=(shift)=>{
          if(!shift)return '<span class="hours-disabled">—</span>';
          if(!allowed(c,day,shift.id))return '<span class="hours-disabled">Não incluso</span>';
          const value=getHours(c.id,ch.id,day,shift.id);
          return `<div class="hours-select" role="group" aria-label="${esc(ch.name)} — ${shift.id==='morning'?'manhã':'noite'}">${Array.from({length:shift.max+1},(_,n)=>`<button type="button" class="hours-btn ${n===value?'selected':''} ${n===0&&n===value?'zero':''}" aria-pressed="${n===value?'true':'false'}" aria-label="${n} horas para ${esc(ch.name)}" data-action="set-hours" data-client="${esc(c.id)}" data-char="${esc(ch.id)}" data-date="${day}" data-shift="${shift.id}" data-hours="${n}" ${!canMark?'disabled':''}>${n}h</button>`).join('')}</div>`;
        };
        return `<tr><td class="char-name">${esc(ch.name)}</td><td>${selector(morning)}</td><td>${selector(night)}</td><td>${upcoming?status:'<span class="status-text">Fora do pacote</span>'}</td></tr>`;
      }).join('')}</tbody></table></div>
      <div class="toolbar" style="margin-top:13px"><button class="btn btn-small secondary" data-action="fill-day" ${!canMark?'disabled':''}>✓ Completar horas do dia (todos)</button><button class="btn btn-small ghost" data-action="clear-day" ${!canMark?'disabled':''}>Limpar dia</button>${state.demo?'<button class="btn btn-small ghost" data-action="see-demo">Ver 04/11 (exemplo)</button>':''}</div>
      <div class="divider"></div><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><h3>Andamento por personagem</h3><span style="color:#8699ac;font-size:11px">Previsão revisada automaticamente</span></div>
      <div class="members-list" style="margin-top:12px">${c.characters.map(ch=>{
        const n=completedCount(c,ch),d=c.closing?null:forecastDetails(c,ch),finished=c.closing?false:d.hoursRemaining===0&&!!d.date;
        return `<div class="member-progress"><div><strong>${esc(ch.name)}</strong><small style="display:block">${recordedHours(c,ch)}h realizadas</small></div><div><strong style="color:${finished?'#74d9ad':'#f4bd6b'}">${n}/${c.planDays}</strong><small style="display:block">${finished?'Concluído':'dias'}</small></div><div><div class="meter"><i style="width:${finished?100:Math.min(100,n/c.planDays*100)}%"></i></div><small>${c.closing?'Service encerrado':'Previsão: '+forecastLabel(d)}</small>${c.closing?'':`<small class="char-hours-left">◷ ${d.hoursRemaining}h restantes</small>`}</div></div>`;
      }).join('')}</div>`;
  }
  function renderGolemMain(){
    const p=mainParty,days=weekDates(),weekEnd=days[6],complete=p.members.filter(ch=>weekCount(p.id,ch)>=3).length;
    const total=p.members.length*3,remaining=golemRemaining(p),marked=state.golems.filter(g=>g.partyId===p.id&&g.date>=days[0]&&g.date<=weekEnd).length;
    const labels={checked:'Realizada',recovery:'Disponível hoje',planned:'Disponível em dia futuro',goal:'Meta de 3/3 atingida',unused:'Turno não utilizado'};
    return `<div class="stat-row"><div class="stat"><span class="stat-label">Personagens com meta</span><strong class="green">${complete}<span style="font-size:16px;color:#8191a5">/${p.members.length}</span></strong><small>personagens concluídos</small></div>
      <div class="stat"><span class="stat-label">Participações realizadas</span><strong class="green">${marked}</strong><small>de ${total} participações semanais</small></div>
      <div class="stat"><span class="stat-label">Quests faltando para a meta</span><strong class="gold">${remaining}</strong><small>meta de 3 por personagem</small></div></div>
      <section class="panel"><div class="panel-header week-head"><div><h2>Chaos Golem [MAIN] • Controle semanal</h2><p>Quarta a terça • manhã e tarde livres.</p></div>
      <div class="date-navigator"><button class="btn btn-icon secondary" data-action="week-prev" aria-label="Semana anterior">‹</button><input class="date-input" type="date" id="golem-date" value="${ui.golemDate}" aria-label="Escolher semana"><button class="btn btn-icon secondary" data-action="week-next" aria-label="Semana seguinte">›</button><button class="btn btn-small ghost" data-action="week-today">Esta semana</button></div></div>
      <div class="panel-body"><div class="week-head"><div><div class="eyebrow">QUARTA ${fmt(ui.week,{day:'2-digit',month:'short'}).toUpperCase()} → TERÇA ${fmt(weekEnd,{day:'2-digit',month:'short',year:'numeric'}).toUpperCase()}</div><p style="font-size:12px;margin:0">Uma PT • 14 turnos disponíveis • sem bloqueios entre dias ou com a BOX</p></div><div class="week-counter"><strong>${complete}/${p.members.length}</strong><small>metas<br>concluídas</small></div></div>
      <div class="progressbar"><i style="width:${complete/p.members.length*100}%"></i></div>
      <div class="golem-legend">${Object.entries(labels).map(([k,label])=>`<span><i class="golem-cell ${k}">${golemStates[k][0]}</i>${label}</span>`).join('')}</div></div></section>
      ${renderMainParty(p,days,complete,labels)}
      <div class="explain" style="margin-top:17px"><strong>Como usar:</strong> marque cada personagem individualmente ou use Marcar PT e selecione quem participou. Cada personagem pode completar 3 quests em quaisquer turnos da semana. Quem faltar pode compensar em outro dia ou período. Turnos não utilizados não são perdas obrigatórias. Marcações existentes podem ser corrigidas.</div>`;
  }
  function renderMainParty(p,days,complete,labels){
    const bulkDay=days.includes(ui.golemDate)?ui.golemDate:days[0],columns=days.flatMap((d,i)=>recoverySlots.map(slot=>({d,i,slot})));
    const actions=recoverySlots.map(slot=>`<button class="btn btn-small secondary" data-action="golem-bulk" data-party="${p.id}" data-date="${bulkDay}" data-shift="${slot}" ${golemBulkAllowed(p,bulkDay,slot)?'':'disabled'}>✓ Marcar PT • ${miniDate(bulkDay)}${slotSuffix(slot)}</button>`).join('');
    return `<section class="pt-card main-party"><div class="pt-card-head"><div><div class="name">⚔ ${p.name}</div><p>Quarta a terça • manhã e tarde • sem escala fixa</p></div><span class="pt-badge ${complete===p.members.length?'complete':''}">${complete}/${p.members.length} concluídos</span></div>
      <div class="pt-table-wrap"><table class="pt-table main-pt-table"><thead><tr><th rowspan="2">PERSONAGEM</th>${days.map((d,i)=>`<th colspan="2" class="main-day ${d===today()?'today-col':''}">${WEEK_NAMES[i]} <span>${miniDate(d)}</span></th>`).join('')}<th rowspan="2">SEMANA</th></tr><tr>${columns.map(({d,slot})=>`<th class="${d===today()?'today-col':''} ${slot==='am'?'main-day-start':''}"><span class="golem-turn-label">${slotLabel(slot)}</span></th>`).join('')}</tr></thead>
      <tbody>${p.members.map(ch=>{const n=weekCount(p.id,ch);return `<tr><td><strong>${esc(ch)}</strong></td>${columns.map(({d,slot})=>{const done=golemDone(p.id,ch,d,slot),k=golemCellState(p.id,ch,d,slot),enabled=done||golemCanAdd(p.id,ch,d,slot),hint=labels[k]+(enabled?done?' • Clique para desmarcar':' • Clique para marcar':'');return `<td class="${slot==='am'?'main-day-start':''}"><button class="golem-cell ${k} ${d===today()?'today':''}" type="button" aria-pressed="${done}" aria-label="${esc(ch)}: ${fmt(d)}${slotSuffix(slot)} • ${esc(hint)}" title="${esc(ch)} • ${fmt(d)}${slotSuffix(slot)} • ${esc(hint)}" data-action="golem-toggle" data-party="${p.id}" data-char="${esc(ch)}" data-date="${d}" data-shift="${slot}" ${enabled?'':'disabled'}>${golemStates[k][0]}</button></td>`;}).join('')}<td><span class="week-count ${n>=3?'done':''}">${n}/3 ${n>=3?'✓':''}</span></td></tr>`;}).join('')}</tbody></table></div>
      <div class="pt-card-foot golem-party-foot"><small>${complete===p.members.length?'✓ Meta completa':`${p.members.length-complete} personagem(ns) pendentes`}</small><div class="golem-party-actions">${actions}</div></div></section>`;
  }
  function renderGolem(){
    const days=weekDates(),complete=weeklyComplete(),marked=state.golems.filter(g=>g.partyId!==mainParty.id&&g.date>=days[0]&&g.date<=days[6]).length;
    const weekEnd=days[6],isThisWeek=days.includes(today()),misses=parties.reduce((n,p)=>n+golemMisses(p,days),0),remaining=parties.reduce((n,p)=>n+golemRemaining(p),0);
    const recoveryOpen=weekEnd>=today(),recoverable=maxRecovery(weekEnd);
    const conflicts=parties.filter(p=>['pt1','pt2'].includes(p.id)).reduce((n,p)=>n+days.slice(0,6).filter(d=>golemPartyMarked(p.id,d)&&golemPairedMarked(p.id,d)).length,0)+recoverySlots.filter(slot=>parties.filter(p=>golemPartyMarked(p.id,weekEnd,slot)).length>1).length;
    return `<div class="stat-row"><div class="stat"><span class="stat-label">Personagens com meta</span><strong class="green">${complete}<span style="font-size:16px;color:#8191a5">/20</span></strong><small>${marked} participações registradas</small></div>
      <div class="stat"><span class="stat-label">Quests perdidas na escala</span><strong class="${misses?'golem-red':'green'}">${misses}</strong><small>histórico, mesmo após recuperação</small></div>
      <div class="stat"><span class="stat-label">Quests faltando para a meta</span><strong class="gold">${remaining}</strong><small>meta de 3 por personagem • 60 no total</small></div></div>
      <section class="panel"><div class="panel-header week-head"><div><h2>Chaos Golem [BOX] • Controle semanal</h2><p>Quarta a terça • terça reservada para recuperação.</p></div>
      <div class="date-navigator"><button class="btn btn-icon secondary" data-action="week-prev" aria-label="Semana anterior">‹</button><input class="date-input" type="date" id="golem-date" value="${ui.golemDate}" aria-label="Escolher semana"><button class="btn btn-icon secondary" data-action="week-next" aria-label="Semana seguinte">›</button><button class="btn btn-small ghost" data-action="week-today">Esta semana</button></div></div>
      <div class="panel-body"><div class="week-head"><div><div class="eyebrow">QUARTA ${fmt(ui.week,{day:'2-digit',month:'short'}).toUpperCase()} → TERÇA ${fmt(weekEnd,{day:'2-digit',month:'short',year:'numeric'}).toUpperCase()}</div><p style="font-size:12px;margin:0">PT 1 ↔ PT 3 (manhã) • PT 2 ↔ PT 4 (tarde) • terça livre nos dois turnos</p></div><div class="week-counter"><strong>${complete}/20</strong><small>metas<br>concluídas</small></div></div>
      <div class="progressbar"><i style="width:${complete/20*100}%"></i></div>
      <div class="golem-legend">${['checked','missed','pending','planned','recovery','blocked','goal','off','unused'].map(k=>`<span><i class="golem-cell ${k}">${golemStates[k][0]}</i>${golemStates[k][1].split(' (')[0]}</span>`).join('')}</div>
      ${conflicts?`<div class="notice golem-conflict-notice">⚠ ${conflicts} conflito(s) em registros existentes. Nenhuma marcação foi apagada; desmarque a PT incorreta para corrigir.</div>`:''}</div></section>
      <div class="pt-grid">${parties.map(p=>renderParty(p,days,isThisWeek)).join('')}</div>
      <section class="panel golem-recovery-panel"><div class="panel-header week-head"><div><h2>↻ Recuperação de terça • ${miniDate(weekEnd)}</h2><p>${recoveryOpen?'A mesma PT pode usar manhã e tarde. Uma PT por turno; limite de 3/3.':'Semana encerrada • consulte os totais finais.'}</p></div><div class="week-counter"><strong>${recoveryOpen?recoverable:'—'}</strong><small>${recoveryOpen?'máximo '+(weekEnd>today()?'estimado':'disponível')+'<br>para recuperar':'sem novas<br>oportunidades'}</small></div></div><div class="panel-body golem-recovery-grid">${parties.map(p=>{const need=p.members.filter(ch=>weekCount(p.id,ch)<3);return `<div class="golem-recovery-item"><strong>${p.name}</strong><small>${!need.length?'✓ Meta completa':`${golemRemaining(p)} quest(s) faltando`}</small>${recoverySlots.map(slot=>`<small>${slotLabel(slot)}: ${!need.length?'Meta completa':!recoveryOpen?'Encerrado':golemPairedMarked(p.id,weekEnd,slot)?'Bloqueada por outra PT':golemClosed(p.id,weekEnd,slot)?'Turno encerrado':`${recoveryEligible(p,weekEnd,slot).length} elegível(is)`}</small>`).join('')}${need.length?`<span>${need.map(ch=>`${esc(ch)} (${weekCount(p.id,ch)}/3)`).join(' · ')}</span>`:''}</div>`;}).join('')}</div></section>
      <div class="explain" style="margin-top:17px"><strong>Como usar:</strong> clique para marcar ou corrigir. Dias programados não feitos ficam vermelhos quando o dia passa ou ao encerrar o turno. Nos dias normais, a primeira marcação bloqueia a PT vinculada. Na terça, cada turno é independente e admite uma PT, inclusive a mesma nos dois turnos. Dias fora da escala podem ser usados excepcionalmente (com confirmação). Terça só libera personagens abaixo de 3/3. Registros anteriores são preservados.</div>`;
  }
  function renderParty(p,days,isThisWeek){
    const doneMembers=p.members.filter(ch=>weekCount(p.id,ch)>=3).length,sc=golemSchedule[p.id];
    const bulkDay=days.includes(ui.golemDate)?ui.golemDate:(isThisWeek?today():days[0]);
    const misses=golemMisses(p,days),columns=days.flatMap((d,i)=>slotsFor(d).map(slot=>({d,i,slot})));
    const actions=slotsFor(bulkDay).map(slot=>{
      const closed=golemClosed(p.id,bulkDay,slot),canFinalize=bulkDay===today()&&(closed||(!golemPairedMarked(p.id,bulkDay,slot)&&(golemScheduled(p.id,bulkDay)||golemPartyMarked(p.id,bulkDay,slot)||dayOfWeek(bulkDay)===2)&&p.members.some(ch=>['pending','recovery'].includes(golemCellState(p.id,ch,bulkDay,slot)))));
      return `<div class="golem-turn-actions">${canFinalize?`<button class="btn btn-small ghost" data-action="golem-finalize" data-party="${p.id}" data-date="${bulkDay}" data-shift="${slot}">${closed?'Reabrir':'Encerrar'} ${slot==='day'?'turno':slotLabel(slot)}</button>`:''}<button class="btn btn-small secondary" data-action="golem-bulk" data-party="${p.id}" data-date="${bulkDay}" data-shift="${slot}" ${golemBulkAllowed(p,bulkDay,slot)?'':'disabled'}>✓ Marcar PT • ${miniDate(bulkDay)}${slotSuffix(slot)}</button></div>`;
    }).join('');
    return `<section class="pt-card"><div class="pt-card-head"><div><div class="name">⚔ ${p.name}</div><p>${sc.label} • ${sc.shift} • vinculada à ${parties.find(x=>x.id===sc.pair).name}</p></div><span class="pt-badge ${doneMembers===5?'complete':''}">${doneMembers}/5 concluídos</span></div>
    <div class="pt-table-wrap"><table class="pt-table"><thead><tr><th>PERSONAGEM</th>${columns.map(({d,i,slot})=>`<th class="${d===today()?'today-col':''} ${golemScheduled(p.id,d)?'golem-scheduled-col':''} ${i===6?'golem-recovery-col':''}">${WEEK_NAMES[i]}${slot==='day'?'':` <span class="golem-turn-label">${slotLabel(slot)}</span>`}<span>${miniDate(d)}</span></th>`).join('')}<th>SEMANA</th></tr></thead>
    <tbody>${p.members.map(ch=>{
      const n=weekCount(p.id,ch);
      return `<tr><td><strong>${esc(ch)}</strong></td>${columns.map(({d,slot})=>{
        const done=golemDone(p.id,ch,d,slot),k=golemCellState(p.id,ch,d,slot),[symbol,label]=golemStates[k],enabled=done||golemCanAdd(p.id,ch,d,slot);
        const hint=label+(enabled?done?' • Clique para desmarcar':' • Clique para marcar':(!done&&d<=today()&&n>=3&&k!=='goal'?' • Meta semanal atingida; corrija uma marcação antes de adicionar':''));
        return `<td><button class="golem-cell ${k} ${k==='conflict'?'checked':''} ${d===today()?'today':''}" type="button" aria-pressed="${done}" aria-label="${esc(ch)}: ${fmt(d)}${slotSuffix(slot)} • ${esc(hint)}" title="${esc(ch)} • ${fmt(d)}${slotSuffix(slot)} • ${esc(hint)}" data-action="golem-toggle" data-party="${p.id}" data-char="${esc(ch)}" data-date="${d}" data-shift="${slot}" ${enabled?'':'disabled'}>${symbol}</button></td>`;
      }).join('')}<td><span class="week-count ${n>=3?'done':''}">${n}/3 ${n>=3?'✓':''}</span></td></tr>`;
    }).join('')}</tbody></table></div>
    <div class="pt-card-foot golem-party-foot"><small>${doneMembers===5?'✓ Meta completa':`${5-doneMembers} personagem(ns) pendentes`} · <span class="${misses?'golem-red':''}">${misses} perdida(s)</span></small><div class="golem-party-actions">${actions}</div></div></section>`;
  }
  function modal(title,body,footer=''){
    $('#modal-root').innerHTML=`<div class="modal-shade" data-action="outside"><div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-head"><h2>${esc(title)}</h2><button class="btn secondary btn-small" data-action="close-modal" aria-label="Fechar">✕</button></div><div class="modal-body">${body}</div>${footer?`<div class="modal-foot">${footer}</div>`:''}</div></div>`;
  }
  const closeModal=()=>$('#modal-root').replaceChildren();
  function clientForm(old){
    if(old?.closing)return;
    const t=old?terms(old):{price:190,egc:0.4,adena:0.85};
    modal(old?'Editar service':'Novo service',`<form id="client-form" data-edit="${esc(old?.id||'')}">
      <div class="field-grid"><div class="field wide"><label for="c-name">Cliente / identificação do service</label><input id="c-name" name="name" maxlength="100" placeholder="Ex.: Cliente 01" value="${esc(old?.name||'')}" required></div>
      <div class="field"><label for="c-start">Data de início</label><input id="c-start" type="date" name="startDate" value="${old?.startDate||today()}" required></div>
      <div class="field"><label for="c-shift">Primeira sessão</label><select id="c-shift" name="startShift"><option value="morning" ${old?.startShift==='morning'?'selected':''}>Manhã</option><option value="night" ${old?.startShift==='night'?'selected':''}>Noite (sem manhã do início)</option></select></div>
      <div class="field"><label for="c-plan">Pacote (dias completos)</label><input id="c-plan" type="number" name="planDays" min="1" max="365" value="${old?.planDays||30}" required></div>
      <div class="field"><label for="c-status">Situação</label><select id="c-status" name="status"><option value="active" ${old?.status!=='paused'?'selected':''}>Ativo</option><option value="paused" ${old?.status==='paused'?'selected':''}>Pausado</option></select></div>
      <div class="field"><label>Valor do pacote (R$)</label><input name="price" type="number" step="0.01" min="0.01" max="100000000" value="${t.price??''}"><small>Confirme o valor contratado. Mensal sugerido: R$ 190.</small></div><div class="field"><label>R$ por EGC</label><input name="egc" type="number" step="0.000001" min="0.000001" max="100000000" value="${t.egc}" required></div><div class="field"><label>R$ por 1B de Adena</label><input name="adena" type="number" step="0.000001" min="0.000001" max="100000000" value="${t.adena}" required></div><div class="field wide"><label for="c-chars">Personagens (um nome por linha)</label><textarea name="characters" id="c-chars" required placeholder="Char1&#10;Char2&#10;Char3">${esc(old?.characters?.map(ch=>ch.name).join('\n')||'')}</textarea><small>Cada personagem tem sua própria contagem de horas e de dias completos. Ao renomear, preservamos o registro pelo nome anterior somente se ele continuar igual.</small></div></div>
      <div class="modal-foot" style="padding:16px 0 0;border:0"><button type="button" class="btn secondary" data-action="close-modal">Cancelar</button><button class="btn primary" type="submit">Salvar service</button></div></form>`);
  }
  function backupModal(){
    modal('Nuvem e backup',`<div class="backup-row"><h3>☁ Supabase conectado</h3><p>Todos os PINs acessam o mesmo espaço na nuvem. O indicador no cabeçalho mostra se as alterações foram sincronizadas.</p></div>
      <div class="backup-row"><h3>⇩ Exportar backup JSON</h3><p>Baixa uma cópia atual dos services, horas e participações no Golem.</p><button class="btn primary" data-action="export">Baixar backup</button></div>
      <div class="backup-row"><h3>⇧ Importar backup</h3><p>Importar substitui os dados de todos os dispositivos; confirme somente quando desejar.</p><button class="btn secondary" data-action="import">Selecionar arquivo JSON</button></div>
      ${cloud.hasLegacy()?`<div class="backup-row"><h3>↥ Migrar v1.3 deste navegador</h3><p>Encontramos dados antigos gravados neste navegador. Importe-os uma única vez para a nuvem, sem apagar a cópia original.</p><button class="btn secondary" data-action="import-legacy">Importar dados antigos</button></div>`:''}
      <div class="backup-row"><h3>Exclusão / começar de novo</h3><p class="warning">Apaga os registros no espaço compartilhado do Supabase, inclusive nos outros dispositivos após sincronizarem.</p><button class="btn danger" data-action="reset">Apagar registros da nuvem</button></div>
      <div class="notice">Se estiver sem internet, as alterações ficam pendentes neste navegador até conseguir sincronizar. Mantenha backups JSON periódicos.</div>`);
  }
  function saveClient(form){
    const fd=new FormData(form),name=String(fd.get('name')||'').trim();
    const startDate=String(fd.get('startDate')||'');
    let startShift=String(fd.get('startShift'));
    if(fromKey(startDate)&&![1,2,3,4].includes(dayOfWeek(startDate)))startShift='night';
    const planDays=Number(fd.get('planDays'));
    const names=[...new Set(String(fd.get('characters')||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean))];
    if(!name||!fromKey(startDate)||!['morning','night'].includes(startShift)||!Number.isInteger(planDays)||planDays<1||planDays>365||!names.length||names.length>200){toast('Preencha corretamente os dados e ao menos um personagem.',true);return;}
    const w=dayOfWeek(startDate);
    if(startShift==='night'&&w===2) {startShift='morning';}
    const old=getClient(form.dataset.edit);
    if(old?.closing)return;
    const price=fd.get('price')===''?null:Number(fd.get('price')),egc=Number(fd.get('egc')),adena=Number(fd.get('adena'));
    if((price!==null&&!validPositive(price))||!validPositive(egc)||!validPositive(adena)){toast('Confira os valores financeiros.',true);return;}
    const finance={price,egc,adena};
    const characters=names.map(n=>({id:old?.characters?.find(c=>norm(c.name)===norm(n))?.id||uid(),name:n}));
    if(old){
      const retained=new Set(characters.map(ch=>ch.id));
      if(old.characters.some(ch=>!retained.has(ch.id))&&!confirm('Remover personagens do service também apagará os registros de horas deles. Continuar?'))return;
      state.logs=state.logs.filter(l=>l.clientId!==old.id||retained.has(l.charId));
      Object.assign(old,{name,startDate,startShift,planDays,status:fd.get('status')||'active',characters,finance});
    }else{
      const item={id:uid(),name,startDate,startShift,planDays,status:fd.get('status')||'active',characters,finance,demo:false};
      state.clients.push(item);ui.clientId=item.id;
    }
    closeModal();save();render();toast('Service salvo com sucesso.');
  }
  function setHours(el){
    const c=getClient(el.dataset.client),ch=c?.characters?.find(x=>x.id===el.dataset.char),day=el.dataset.date,shift=el.dataset.shift,hours=Number(el.dataset.hours);
    const slot=fromKey(day)?shifts(day).find(x=>x.id===shift):null;
    if(!c||c.closing||!ch||!slot||!Number.isInteger(hours)||hours<0||hours>slot.max||!allowed(c,day,shift)||day>today()){toast('Registro inválido.',true);return;}
    state.logs=state.logs.filter(l=>!(l.clientId===c.id&&l.charId===ch.id&&l.date===day&&l.shift===shift));
    if(hours>0)state.logs.push({clientId:c.id,charId:ch.id,date:day,shift,hours,updatedAt:isoTime()});
    save();render();toast(`${ch.name}: ${hours}h ${shift==='morning'?'manhã':'noite'} • ${fmt(day)}.`);
  }
  function bulkService(clear=false){
    const c=getClient(ui.clientId),day=ui.serviceDate;
    if(!c||c.closing||day>today()||day<c.startDate)return;
    if(clear&&!confirm(`Limpar todas as horas dos personagens em ${fmt(day)}?`))return;
    const keys=new Set(c.characters.map(ch=>ch.id));
    state.logs=state.logs.filter(l=>!(l.clientId===c.id&&keys.has(l.charId)&&l.date===day&&(clear||!shifts(day).some(sh=>sh.optional&&sh.id===l.shift))));
    if(!clear)for(const ch of c.characters)for(const sh of requiredShifts(day))if(allowed(c,day,sh.id))state.logs.push({clientId:c.id,charId:ch.id,date:day,shift:sh.id,hours:sh.max,updatedAt:isoTime()});
    save();render();toast(clear?'Dia limpo.':'Dia registrado para todos os personagens.');
  }
  function golemRosterHint(p,ch,date,slot){
    const k=golemCellState(p.id,ch,date,slot),n=weekCount(p.id,ch,golemWeekStart(date));
    if(p.id===mainParty.id){const labels={checked:'Realizada',goal:'Meta atingida',unused:'Turno disponível para registro',recovery:'Disponível hoje',planned:'Turno futuro'};return `${n}/3 • ${labels[k]}`;}
    return `${n}/3 • ${!golemDone(p.id,ch,date,slot)&&n>=3?'Meta atingida':golemStates[k][1].split(' (')[0]}`;
  }
  function golemRegisterModal(partyId,date,shift){
    const party=findGolemParty(partyId);
    if(!party||!fromKey(date)||!golemBulkAllowed(party,date,golemSlot(partyId,date,shift)))return;
    modal(`Marcar Chaos Golem • ${party.name}`,`<form id="golem-register-form" data-party="${party.id}">
      <div class="golem-register-intro">${party.id===mainParty.id?'Marque quem fez. Cada personagem pode completar 3 quests em quaisquer turnos da semana. Marcações existentes continuam editáveis.':'Marque quem fez. Personagens com 3/3 ou bloqueados por outra PT não podem receber novas marcações. Marcações existentes continuam editáveis.'}</div>
      <div class="field"><label for="register-golem-date">Data do Golem</label><input type="date" id="register-golem-date" name="date" value="${date}" max="${today()}" required></div>
      <div class="field" id="golem-shift-field" ${party.id===mainParty.id||dayOfWeek(date)===2?'':'hidden'}><label for="register-golem-shift">${party.id===mainParty.id?'Turno':'Turno de recuperação'}</label><select id="register-golem-shift" name="shift"><option value="am" ${golemSlot(partyId,date,shift)==='am'?'selected':''}>Manhã</option><option value="pm" ${golemSlot(partyId,date,shift)==='pm'?'selected':''}>Tarde</option></select></div>
      <div class="roster-heading"><strong>Quem fez?</strong><div><button type="button" class="btn btn-small ghost" data-action="golem-select-all">Marcar elegíveis</button><button type="button" class="btn btn-small ghost" data-action="golem-select-none">Desmarcar todos</button></div></div>
      <div class="golem-roster">${party.members.map(ch=>`<label class="golem-roster-item"><input type="checkbox" name="character" value="${esc(ch)}"><span>${esc(ch)}</span><small></small></label>`).join('')}</div>
      <div class="modal-foot" style="padding:16px 0 0;border:0"><button type="button" class="btn secondary" data-action="close-modal">Cancelar</button><button type="submit" class="btn primary">✓ Salvar marcações</button></div>
    </form>`);updateGolemRoster(date);
  }
  function updateGolemRoster(date){
    const form=$('#golem-register-form');if(!form)return;
    const party=findGolemParty(form.dataset.party);if(!party)return;
    const valid=!!fromKey(date)&&date<=today();
    const slot=golemSlot(party.id,date,form.elements.shift.value);
    $('#golem-shift-field').hidden=party.id!==mainParty.id&&dayOfWeek(date)!==2;
    const hasMarks=valid&&golemPartyMarked(party.id,date,slot);
    for(const input of form.querySelectorAll('input[name="character"]')){
      const done=valid&&golemDone(party.id,input.value,date,slot),can=valid&&golemCanAdd(party.id,input.value,date,slot);
      input.disabled=!(done||can);input.checked=done||(!hasMarks&&can);
      const hint=input.closest('label')?.querySelector('small');if(hint)hint.textContent=valid?golemRosterHint(party,input.value,date,slot):'Data inválida';
    }
    form.querySelector('button[type="submit"]').disabled=!valid||!Array.from(form.querySelectorAll('input[name="character"]')).some(x=>!x.disabled);
  }
  function golemConfirmOff(p,date){
    return p.id===mainParty.id||golemScheduled(p.id,date)||dayOfWeek(date)===2||golemPartyMarked(p.id,date)||confirm(`${p.name} está fora da escala em ${fmt(date)}. Registrar mesmo assim e bloquear a PT vinculada neste dia?`);
  }
  function registerGolem(form){
    const party=findGolemParty(form.dataset.party),date=String(new FormData(form).get('date')||'');
    if(!party||!fromKey(date)||date>today()){toast('Escolha uma data válida até hoje.',true);return;}
    const slot=golemSlot(party.id,date,form.elements.shift.value);
    const selected=new Set([...form.querySelectorAll('input[name="character"]:checked')].map(x=>x.value).filter(ch=>party.members.includes(ch)));
    const additions=[...selected].filter(ch=>!golemDone(party.id,ch,date,slot));
    if(additions.some(ch=>!golemCanAdd(party.id,ch,date,slot))){toast('Existem personagens bloqueados ou com meta atingida. Revise as marcações.',true);return;}
    if(additions.length&&!golemConfirmOff(party,date))return;
    // Preserve os objetos e timestamps das participações que não mudaram.
    state.golems=state.golems.filter(g=>!(g.partyId===party.id&&g.date===date&&recordSlot(g)===slot&&party.members.includes(g.character)&&!selected.has(g.character)));
    for(const character of additions)state.golems.push({id:uid(),date,partyId:party.id,character,...slotFields(date,slot,party.id),updatedAt:isoTime()});
    ui.golemDate=date;ui.week=golemWeekStart(date);
    save();closeModal();render();toast(`${party.name}: marcações de ${fmt(date)}${slotSuffix(slot)} salvas (${selected.size}/${party.members.length} fizeram).`);
  }
  function toggleGolem(el){
    const partyId=el.dataset.party,char=el.dataset.char,date=el.dataset.date;
    const party=findGolemParty(partyId);
    if(!party||!party.members.includes(char)||!fromKey(date)||date>today())return;
    const slot=golemSlot(partyId,date,el.dataset.shift);
    if(golemDone(partyId,char,date,slot)){
      state.golems=state.golems.filter(g=>!(g.partyId===partyId&&g.character===char&&g.date===date&&recordSlot(g)===slot));
    }else{
      if(!golemCanAdd(partyId,char,date,slot)){toast('Quest bloqueada ou meta semanal atingida.',true);return;}
      if(!golemConfirmOff(party,date))return;
      state.golems.push({id:uid(),date,partyId,character:char,...slotFields(date,slot,partyId),updatedAt:isoTime()});
    }
    save();render();
  }
  function downloadBackup(){
    const blob=new Blob([JSON.stringify({...state,version:3,exportedAt:isoTime()},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=`dethrone-backup-${today()}.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    toast('Backup JSON exportado.');
  }
  function importLegacy(){
    if(!cloud.hasLegacy()){toast('Não encontrei dados antigos neste navegador.',true);return;}
    let migrated;
    try {
      const old=cloud.legacyJson();
      migrated=Array.isArray(old?.sessions)&&!Array.isArray(old.logs)?migrateOld(old):old;
      if(!validate(migrated))throw Error('O conteúdo antigo não é compatível.');
    } catch(err){toast(`Falha na migração: ${err.message}`,true);return;}
    if(!confirm('Importar os dados antigos da v1.3 para a nuvem? Essa ação substituirá os dados atuais de todos os dispositivos, mas preservará a cópia antiga neste navegador.'))return;
    state={...empty(),...migrated};deduplicateGolems();
    ui.clientId=state.clients[0]?.id||'';
    ui.tab='service';closeModal();save();render();
    cloud.notice('Importação solicitada. Confirme o status "Salvo na nuvem" antes de sair.');
    toast('Importação iniciada: acompanhe a sincronização no cabeçalho.');
  }
  window.DethroneApp={exportBackup:downloadBackup,importLegacy};
  function removeDemo(){
    if(!state.clients.some(c=>c.demo))return;
    if(!confirm('Remover o service e as horas de exemplo? Os demais registros serão mantidos.'))return;
    const ids=new Set(state.clients.filter(c=>c.demo).map(c=>c.id));
    state.clients=state.clients.filter(c=>!c.demo);state.logs=state.logs.filter(l=>!ids.has(l.clientId));state.demo=false;
    ui.clientId=state.clients[0]?.id||'';save();render();toast('Exemplo removido.');
  }
  function reset(){
    if(!confirm('Apagar todos os services, horas e registros de Golem da nuvem compartilhada?'))return;
    if(!confirm('Última confirmação: já exportou um backup?'))return;
    state=empty();ui.clientId='';save();closeModal();render();toast('Dados apagados.');
  }
  function deleteClient(id){
    const c=getClient(id);if(!c||!confirm(`Excluir "${c.name}" e todas as horas dos seus personagens?`))return;
    state.clients=state.clients.filter(x=>x.id!==id);state.logs=state.logs.filter(x=>x.clientId!==id);
    ui.clientId=state.clients[0]?.id||'';state.demo=state.clients.some(c=>c.demo);save();render();toast('Service excluído.');
  }
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-tab],[data-action]');if(!el)return;
    if(el.dataset.tab){ui.tab=el.dataset.tab;render();return;}
    if(el.dataset.action==='outside'&&e.target!==el)return;
    const action=el.dataset.action;
    switch(action){
      case 'new-client':clientForm();break;
      case 'finish-client':finishModal(getClient(el.dataset.id));break;
      case 'payment':paymentModal(getClient(el.dataset.id));break;
      case 'settle-payment':settlePayment();break;
      case 'copy-finance':copyFinance(getClient(el.dataset.id));break;
      case 'open-service':ui.tab='service';ui.clientId=el.dataset.id;render();break;
      case 'pending-filter':ui.historyService='closed';ui.historyPayment='pending';render();break;
      case 'edit-client':clientForm(getClient(el.dataset.id));break;
      case 'delete-client':deleteClient(el.dataset.id);break;
      case 'select-client':ui.clientId=el.dataset.id;render();break;
      case 'set-hours':setHours(el);break;
      case 'fill-day':bulkService();break;
      case 'clear-day':bulkService(true);break;
      case 'service-prev':ui.serviceDate=plusDays(ui.serviceDate,-1);render();break;
      case 'service-next':if(ui.serviceDate<today())ui.serviceDate=plusDays(ui.serviceDate,1);render();break;
      case 'service-today':ui.serviceDate=today();render();break;
      case 'see-demo':ui.serviceDate='2026-11-04';render();break;
      case 'week-prev':ui.week=plusDays(ui.week,-7);ui.golemDate=ui.week;render();break;
      case 'week-next':ui.week=plusDays(ui.week,7);ui.golemDate=ui.week;render();break;
      case 'week-today':ui.week=golemWeekStart(today());ui.golemDate=today();render();break;
      case 'golem-toggle':toggleGolem(el);break;
      case 'golem-finalize':golemFinalize(el);break;
      case 'golem-bulk':golemRegisterModal(el.dataset.party,el.dataset.date,el.dataset.shift);break;
      case 'golem-select-all':document.querySelectorAll('#golem-register-form input[name="character"]:not(:disabled)').forEach(x=>x.checked=true);break;
      case 'golem-select-none':document.querySelectorAll('#golem-register-form input[name="character"]:not(:disabled)').forEach(x=>x.checked=false);break;
      case 'backup':backupModal();break;
      case 'close-modal':case 'outside':closeModal();break;
      case 'export':downloadBackup();break;
      case 'import':$('#backup-input').click();break;
      case 'reset':reset();break;
      case 'remove-demo':removeDemo();break;
      case 'logout':cloud.logout();break;
      case 'import-legacy':importLegacy();break;
    }
  });
  document.addEventListener('input',e=>{if(e.target.closest('#finish-form'))updateFinish();if(e.target.closest('#payment-form'))updatePayment();});
  document.addEventListener('change',e=>{
    if(e.target.closest('#finish-form'))updateFinish();
    if(e.target.closest('#payment-form'))updatePayment();
    if(e.target.id==='history-service'){ui.historyService=e.target.value;render();}
    if(e.target.id==='history-payment'){ui.historyPayment=e.target.value;render();}
    if(e.target.id==='c-plan'&&!e.target.form.dataset.edit){const price=e.target.form.elements.price;if(Number(e.target.value)!==30&&price.value==='190')price.value='';else if(Number(e.target.value)===30&&!price.value)price.value='190';}
    if(e.target.id==='c-start'){
      const sel=document.getElementById('c-shift'),w=dayOfWeek(e.target.value);
      if(sel&&w>=0){if(w===2)sel.value='morning';else if([0,5,6].includes(w))sel.value='night';}
    }
    if(e.target.id==='service-date'){
      if(fromKey(e.target.value)&&e.target.value<=today())ui.serviceDate=e.target.value;
      else toast('Escolha uma data válida até hoje.',true);
      render();
    }
    if(e.target.id==='register-golem-shift')updateGolemRoster($('#register-golem-date').value);
    if(e.target.id==='register-golem-date'){
      updateGolemRoster(e.target.value);
      if(!fromKey(e.target.value)||e.target.value>today())toast('Data inválida.',true);
    }
    if(e.target.id==='golem-date'){
      if(fromKey(e.target.value)){ui.golemDate=e.target.value;ui.week=golemWeekStart(ui.golemDate);}
      else toast('Data inválida.',true);
      render();
    }
  });
  document.addEventListener('submit',e=>{
    if(e.target.id==='client-form'){e.preventDefault();saveClient(e.target);}
    if(e.target.id==='finish-form'){e.preventDefault();saveFinish(e.target);}
    if(e.target.id==='payment-form'){e.preventDefault();savePayment(e.target);}
    if(e.target.id==='golem-register-form'){e.preventDefault();registerGolem(e.target);}
  });
  $('#backup-input').addEventListener('change',async e=>{
    const file=e.target.files?.[0];if(!file)return;
    try{
      if(file.size>10*1024*1024)throw Error('O backup é muito grande (máximo 10 MB).');
      const json=JSON.parse(await file.text());
      const data=Array.isArray(json.sessions)&&!Array.isArray(json.logs)?migrateOld(json):json;
      if(!validate(data))throw Error('Arquivo incompatível. Selecione um backup válido.');
      if(confirm('Substituir os dados atuais NA NUVEM pelos registros do backup selecionado, para todos os dispositivos?')){
        state={...empty(),...data};deduplicateGolems();ui.clientId=state.clients[0]?.id||'';ui.tab='service';save();closeModal();render();toast('Backup recuperado com sucesso.');
      }
    }catch(err){toast(`Falha na importação: ${err.message}`,true);}
    e.target.value='';
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal();});
  let golemRenderDay=today();
  setInterval(()=>{const now=today();if(now!==golemRenderDay){if(ui.golemDate===golemRenderDay){ui.golemDate=now;ui.week=golemWeekStart(now);}golemRenderDay=now;if(['golem','golem-main'].includes(ui.tab)&&!$('#modal-root').firstChild)render();}},30000);
  render();
};
