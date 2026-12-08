const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const KEY='treino_science_based_v1';
let db=load(), activeId=null, restInterval=null, restLeft=0;
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{exercises:[],workouts:[]}}catch{return{exercises:[],workouts:[]}}}
function save(){localStorage.setItem(KEY,JSON.stringify(db));$('#saveState').textContent='Salvo neste aparelho';renderHome()}
function id(){return crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random()}
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function toast(s){let t=$('#toast');t.textContent=s;t.style.display='block';setTimeout(()=>t.style.display='none',2200)}
function fmtDate(d){return new Date(d).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})}
function page(name){$$('.page').forEach(x=>x.classList.toggle('hidden',x.id!==name));$$('#tabs button').forEach(x=>x.classList.toggle('active',x.dataset.tab===name));if(name==='history')renderHistory();if(name==='library')renderLibrary();if(name==='sessions')renderSessions()}
$('#tabs').addEventListener('click',e=>{let b=e.target.closest('[data-tab]');if(b)page(b.dataset.tab)});
function renderHome(){
$('#statWorkouts').textContent=db.workouts.filter(w=>w.finished).length;
$('#statExercises').textContent=db.exercises.length;
let sets=db.workouts.flatMap(w=>w.items||[]).flatMap(x=>x.sets||[]).filter(s=>s.done&&s.type==='Work Set');
$('#statSets').textContent=sets.length;
$('#statVolume').textContent=Math.round(sets.reduce((a,s)=>a+(+s.weight||0)*(+s.reps||0),0)).toLocaleString('pt-BR');
let recent=db.workouts.filter(w=>w.finished).sort((a,b)=>b.updated-a).slice(0,4);
$('#recent').innerHTML=recent.length?recent.map(w=>`<div class="row between"><div><b>${esc(w.name)}</b><div class="muted small">${fmtDate(w.updated)}</div></div><span class="pill">${(w.items||[]).length} exercícios</span></div><hr>`).join(''):'<div class="empty">Seus treinos concluídos aparecerão aqui.</div>';
}
function openExercise(ex=null){
$('#exerciseForm').reset();$('#exerciseId').value=ex?.id||'';$('#exerciseDialogTitle').textContent=ex?'Editar exercício':'Novo exercício';
$('#exName').value=ex?.name||'';$('#exMuscle').value=ex?.muscle||'Quadríceps';$('#exEquipment').value=ex?.equipment||'';$('#exMedia').value=ex?.media||'';$('#exNotes').value=ex?.notes||'';
$('#deleteExercise').classList.toggle('hidden',!ex);$('#exerciseDialog').showModal();
}
$('#addExercise').onclick=$('#newExerciseHome').onclick=()=>openExercise();
$('#closeExercise').onclick=()=>$('#exerciseDialog').close();
$('#exerciseForm').onsubmit=e=>{e.preventDefault();let eid=$('#exerciseId').value, obj={id:eid||id(),name:$('#exName').value.trim(),muscle:$('#exMuscle').value,equipment:$('#exEquipment').value.trim(),media:$('#exMedia').value.trim(),notes:$('#exNotes').value.trim()};
if(!obj.name)return;let i=db.exercises.findIndex(x=>x.id===eid);if(i>=0)db.exercises[i]=obj;else db.exercises.push(obj);save();$('#exerciseDialog').close();renderLibrary();toast('Exercício salvo')};
$('#deleteExercise').onclick=()=>{let eid=$('#exerciseId').value;if(!confirm('Excluir este exercício da biblioteca? Os registros antigos serão mantidos.'))return;db.exercises=db.exercises.filter(x=>x.id!==eid);save();$('#exerciseDialog').close();renderLibrary()};
function renderLibrary(){let q=($('#exerciseSearch').value||'').toLowerCase();let arr=db.exercises.filter(x=>(x.name+' '+x.muscle).toLowerCase().includes(q));
$('#exerciseList').innerHTML=arr.length?arr.map(x=>`<div class="card exercise"><div class="thumb" style="display:grid;place-items:center;font-size:24px">🏋️</div><div style="flex:1;min-width:0"><b>${esc(x.name)}</b><div class="muted small">${esc(x.muscle)}${x.equipment?' • '+esc(x.equipment):''}</div>${x.media?`<a href="${esc(x.media)}" target="_blank" rel="noopener" class="small">Abrir demonstração ↗</a>`:''}</div><button data-edit="${x.id}">Editar</button></div>`).join(''):'<div class="empty">Nenhum exercício cadastrado. Adicione o primeiro.</div>'}
$('#exerciseList').onclick=e=>{let b=e.target.closest('[data-edit]');if(b)openExercise(db.exercises.find(x=>x.id===b.dataset.edit))};
$('#exerciseSearch').oninput=renderLibrary;
function newWorkout(name){let w={id:id(),name:name||'Treino sem título',created:Date.now(),updated:Date.now(),finished:false,items:[]};db.workouts.push(w);activeId=w.id;save();page('sessions');renderSessions()}
$('#startWorkout').onclick=()=>newWorkout($('#quickName').value.trim()||'Treino '+new Date().toLocaleDateString('pt-BR'));
$('#createWorkout').onclick=()=>{let n=prompt('Nome do treino:','Treino A');if(n?.trim())newWorkout(n.trim())};
function active(){return db.workouts.find(w=>w.id===activeId&&!w.finished)}
function renderSessions(){
let w=active();$('#activeWorkout').innerHTML=w?`<div class="card"><div class="row between"><div><span class="tag">TREINO EM ANDAMENTO</span><h2>${esc(w.name)}</h2><span class="muted small">Iniciado ${fmtDate(w.created)}</span></div><button class="primary" id="finishWorkout">Finalizar treino</button></div><div id="activeItems">${w.items.map((it,i)=>itemHTML(it,i)).join('')}</div><button id="addExerciseToWorkout" style="width:100%;margin-top:8px">＋ Adicionar exercício</button></div>`:'';
$('#workoutList').innerHTML=db.workouts.filter(x=>x.finished).sort((a,b)=>b.updated-a.updated).map(x=>`<div class="card row between"><div><b>${esc(x.name)}</b><div class="muted small">${fmtDate(x.updated)} • ${x.items.length} exercícios</div></div><button data-reopen="${x.id}">Ver registro</button></div>`).join('')||'<div class="empty">Nenhum treino concluído ainda.</div>';
}
function itemHTML(it,i){let ex=db.exercises.find(x=>x.id===it.exerciseId);return `<div class="card" data-item="${it.id}"><div class="row between"><div><b>${esc(ex?.name||it.name||'Exercício removido')}</b><div class="muted small">${esc(ex?.muscle||'')}</div></div><button class="ghost danger" data-remove-item="${it.id}">Remover</button></div>${ex?.notes?`<p class="muted small">${esc(ex.notes)}</p>`:''}${ex?.media?`<a href="${esc(ex.media)}" target="_blank" rel="noopener" class="small">Ver demonstração ↗</a>`:''}
<div class="sethead set"><span>Tipo</span><span>Carga kg</span><span>Reps</span><span>RIR</span><span class="rir">RPE</span><span>✓</span></div>
<div class="sets">${it.sets.map((s,j)=>setHTML(s,j)).join('')}</div><div class="row"><button data-add-set="${it.id}">＋ Série</button><button data-add-set="${it.id}" data-type="Work Set">＋ Work set</button></div></div>`}
function setHTML(s,j){return `<div class="set ${s.done?'done':''}" data-set="${s.id}"><select data-field="type"><option ${s.type==='Recognition Set'?'selected':''}>Recognition Set</option><option ${s.type==='Warm-up'?'selected':''}>Warm-up</option><option ${s.type==='Feeder Set'?'selected':''}>Feeder Set</option><option ${s.type==='Work Set'?'selected':''}>Work Set</option><option ${s.type==='Back-off Set'?'selected':''}>Back-off Set</option><option ${s.type==='Drop Set'?'selected':''}>Drop Set</option><option ${s.type==='Rest-pause'?'selected':''}>Rest-pause</option></select><input data-field="weight" type="number" min="0" step=".5" placeholder="kg" value="${s.weight??''}"><input data-field="reps" type="number" min="0" step="1" placeholder="reps" value="${s.reps??''}"><input data-field="rir" type="number" min="0" max="10" step=".5" placeholder="—" value="${s.rir??''}"><input class="rir" data-field="rpe" type="number" min="1" max="10" step=".5" placeholder="—" value="${s.rpe??''}"><button class="${s.done?'active':''}" data-done="${s.id}">${s.done?'✓':'○'}</button></div>`}
function addSet(itemId,type='Feeder Set'){let w=active();if(!w)return;let it=w.items.find(x=>x.id===itemId);it.sets.push({id:id(),type,weight:'',reps:'',rir:'',rpe:'',done:false});w.updated=Date.now();save();renderSessions()}
function refreshItem(itemId){let w=active();if(!w)return;let it=w.items.find(x=>x.id===itemId);let el=document.querySelector(`[data-item="${itemId}"]`);if(el)el.outerHTML=itemHTML(it,w.items.indexOf(it))}
$('#activeWorkout').onclick=e=>{
let w=active();if(!w)return;
if(e.target.id==='finishWorkout'){if(!confirm('Finalizar e salvar este treino?'))return;w.finished=true;w.updated=Date.now();activeId=null;save();renderSessions();toast('Treino finalizado');return}
if(e.target.id==='addExerciseToWorkout'){let sel=$('#addExerciseSelect');sel.innerHTML=db.exercises.map(x=>`<option value="${x.id}">${esc(x.name)} — ${esc(x.muscle)}</option>`).join('');$('#addToWorkoutDialog').showModal();return}
let add=e.target.closest('[data-add-set]');if(add){addSet(add.dataset.addSet,add.dataset.type||'Feeder Set');return}
let done=e.target.closest('[data-done]');if(done){let it=w.items.find(x=>x.sets.some(s=>s.id===done.dataset.done)),s=it.sets.find(s=>s.id===done.dataset.done);s.done=!s.done;w.updated=Date.now();save();refreshItem(it.id);return}
let rem=e.target.closest('[data-remove-item]');if(rem){if(confirm('Remover exercício deste treino?')){w.items=w.items.filter(x=>x.id!==rem.dataset.removeItem);save();renderSessions()}return}
};
$('#activeWorkout').onchange=e=>{let field=e.target.dataset.field;if(!field)return;let row=e.target.closest('[data-set]'),w=active();if(!row||!w)return;let it=w.items.find(x=>x.sets.some(s=>s.id===row.dataset.set)),s=it.sets.find(s=>s.id===row.dataset.set);s[field]=e.target.value;w.updated=Date.now();save()};
$('#closeAdd').onclick=()=>$('#addToWorkoutDialog').close();
$('#createFromWorkout').onclick=()=>{ $('#addToWorkoutDialog').close();openExercise();};
$('#confirmAdd').onclick=()=>{let w=active(),ex=db.exercises.find(x=>x.id===$('#addExerciseSelect').value);if(!w||!ex){toast('Cadastre ou selecione um exercício');return}w.items.push({id:id(),exerciseId:ex.id,sets:[{id:id(),type:'Work Set',weight:'',reps:'',rir:'',rpe:'',done:false}]});w.updated=Date.now();save();$('#addToWorkoutDialog').close();renderSessions()};
$('#workoutList').onclick=e=>{let b=e.target.closest('[data-reopen]');if(!b)return;let w=db.workouts.find(x=>x.id===b.dataset.reopen);alert(`${w.name}\n${w.items.map(it=>(db.exercises.find(x=>x.id===it.exerciseId)?.name||'Exercício')+': '+it.sets.map(s=>`${s.type} ${s.weight}kg × ${s.reps} (${s.done?'concluída':'não concluída'})`).join(', ')).join('\n')}`)};
function renderHistory(){let sel=$('#historyExercise'),old=sel.value;sel.innerHTML='<option value="">Selecione um exercício</option>'+db.exercises.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('');if(db.exercises.some(x=>x.id===old))sel.value=old;showHistory()}
$('#historyExercise').onchange=showHistory;
function showHistory(){let eid=$('#historyExercise').value,rows=[];db.workouts.forEach(w=>(w.items||[]).filter(it=>it.exerciseId===eid).forEach(it=>it.sets.filter(s=>s.done).forEach(s=>rows.push({date:w.updated,name:w.name,...s}))));
rows.sort((a,b)=>a.date-b.date);let best=rows.reduce((m,s)=>Math.max(m,+s.weight||0),0),vol=rows.reduce((a,s)=>a+(+s.weight||0)*(+s.reps||0),0);
$('#progressSummary').innerHTML=eid?`<div class="grid"><div><div class="stat">${best} kg</div><div class="statlabel">Maior carga registrada</div></div><div><div class="stat">${Math.round(vol).toLocaleString('pt-BR')} kg</div><div class="statlabel">Volume acumulado</div></div></div>`:'<span class="muted">Escolha um exercício para ver seus registros.</span>';
$('#historyList').innerHTML=rows.length?rows.slice().reverse().map(s=>`<div class="card"><div class="row between"><b>${fmtDate(s.date)}</b><span class="pill">${esc(s.type)}</span></div><div style="margin-top:8px">${s.weight||'—'} kg × ${s.reps||'—'} reps <span class="muted">• RIR ${s.rir||'—'} • RPE ${s.rpe||'—'}</span></div><div class="muted small">${esc(s.name)}</div></div>`).join(''):'<div class="empty">Ainda não há séries concluídas para este exercício.</div>'}
function exportData(){let blob=new Blob([JSON.stringify({version:1,exportedAt:new Date().toISOString(),data:db},null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='backup-treino-'+new Date().toISOString().slice(0,10)+'.json';a.click();URL.revokeObjectURL(a.href);toast('Backup exportado')}
$('#exportBtn').onclick=$('#backupTop').onclick=exportData;
$('#importBtn').onclick=()=>$('#importFile').click();
$('#importFile').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{let parsed=JSON.parse(await f.text()),incoming=parsed.data||parsed;if(!Array.isArray(incoming.exercises)||!Array.isArray(incoming.workouts))throw Error();if(!confirm('Importar substituirá os dados atuais. Continuar?'))return;db=incoming;save();renderSessions();renderLibrary();toast('Backup restaurado')}catch{alert('Arquivo inválido ou incompatível.')}e.target.value=''};
$('#clearData').onclick=()=>{if(confirm('Isso apagará permanentemente os dados locais. Faça backup antes. Deseja continuar?')){db={exercises:[],workouts:[]};activeId=null;save();renderSessions();renderLibrary();toast('Dados apagados')}};
renderHome();renderLibrary();renderSessions();
if('serviceWorker' in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
