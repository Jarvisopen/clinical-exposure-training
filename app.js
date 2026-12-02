'use strict';
const app=document.querySelector('#app'), modal=document.querySelector('#modal');
const storageKey='yuan.exposure.sim.v1';
const empty=()=>({runs:{},history:[]});
function loadState(){try{const v=JSON.parse(localStorage.getItem(storageKey));return v?.runs&&Array.isArray(v.history)?v:empty()}catch{return empty()}}
let db=loadState(), selection=[],status='',feedback='', recordFilter='all',storageFailed=false;
function save(){try{localStorage.setItem(storageKey,JSON.stringify(db))}catch{storageFailed=true}}
const safe=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function keyFor(m,r){return m+'-'+r}
function newRun(m,r,pathogen='HIV'){return {id:crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random(),mode:m,route:r,pathogen,started:Date.now(),log:{},miss:{},finished:0}}
function runFor(m,r){return db.runs[keyFor(m,r)]}
function getRun(m,r){const k=keyFor(m,r);if(!db.runs[k]){db.runs[k]=newRun(m,r);save()}return db.runs[k]}
function count(run,i){return Object.keys(run?.log??{}).filter(k=>k.startsWith(i+'.')).length}
function unlocked(run,mods){let i=mods.findIndex((x,j)=>count(run,j)<x.steps.length);return i===-1?mods.length:i}
const titleFor=r=>paths[r];
const icons={home:'<path d="m3 10 9-7 9 7v10H4z"/><path d="M10 20v-6h4v6"/>',back:'<path d="m9 5-6 6 6 6M4 11h10a6 6 0 0 1 6 6"/>',records:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 9h6m-6 4h6m-6 4h4"/>',full:'<path d="M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'};
function navButton(icon,label,action){return '<button class="navicon" data-act="'+action+'" aria-label="'+label+'" title="'+label+'"><svg viewBox="0 0 24 24" aria-hidden="true">'+icons[icon]+'</svg></button>'}
function nav(back,mod=''){return '<nav>'+ (back?navButton('back','返回','go:'+back):'')+navButton('home','首页','go:home')+(mod?navButton('grid','模块目录','go:'+mod):'')+navButton('records','成绩记录','go:records')+navButton('full','全屏显示','full')+'</nav>'}
function btn(label,action,cls='primary',disabled=false){return '<button class="'+cls+'" data-act="'+safe(action)+'" '+(disabled?'disabled':'')+'>'+safe(label)+'</button>'}
function pic(name,cls=''){return '<img alt="" class="'+cls+'" src="./assets/'+name+'.webp">'}
function go(p){if(location.hash.slice(1)===p)resetView();else location.hash=p}
function resetView(){if(modal.open)modal.close();selection=[];feedback='';status='';render();window.scrollTo(0,0)}
function routeInfo(){const [view='home',m,r,ix,sub]=location.hash.slice(1).split('/');return {view:view||'home',m,r,ix:Number(ix),sub}}
function overlay(content){modal.innerHTML='<div class="modalinner">'+content+'</div>';if(!modal.open)modal.showModal()}
function page(content,cls=''){app.className=cls;app.innerHTML=content+(storageFailed?'<p class="storage">浏览器存储不可用，本次成绩仅在此页保留。</p>':'')}
function heading(k,title,body){return '<header class="heading"><small>'+k+'</small><h1>'+title+'</h1><p>'+body+'</p></header>'}
function displayHome(){page(nav('')+'<section class="hero"><p class="hero-meta">风险识别 · 即时控制 · 医学评估 · 随访复盘</p><img class="cross" src="./assets/cross.svg" alt=""><h1><span>医务人员</span><strong>职业暴露</strong><span>应急处置</span></h1><p class="intro">在感染科床旁完成风险识别、防护准备与应急处置，<br>体验一次职业暴露事件的完整护理流程。</p><div class="actions">'+btn('开始实验','go:background')+btn('成绩记录','go:records','ghost')+'</div></section>','home')}
function background(){page(nav('home')+'<section class="brief glass"><small>CASE BRIEF</small><h1>案例背景</h1><p>你是感染科责任护士，刚接到为隔离患者静脉采血的任务。患者腕带、医嘱和执行单等待核对。</p><p>操作中将出现针刺或呼吸道防护失效事件。你需要与辅助护士、护士长及院感人员配合，完成紧急处置、报告和后续追踪。</p>'+btn('选择模式','go:modes')+'</section>','home')}
function modeSelect(){let cards=Object.entries(modes).map(([k,n])=>{let any=Object.values(db.runs).filter(r=>r.mode===k),active=any.some(r=>!r.finished&&Object.keys(r.log).length);return '<article class="glass modecard">'+pic(k==='learn'?'book':'clipboard','modeimg')+'<small>'+(k==='learn'?'LEARNING':'ASSESSMENT')+'</small><h2>'+n+'</h2><p>'+(k==='learn'?'跟随操作提示练习，逐步核对处置要点。':'独立判断并完成操作，按首次作答计分。')+'</p><div class="state">'+(active?'进行中':any.some(r=>r.finished)?'已有完成记录':'待开始')+'</div><div class="actions">'+btn(active?'继续训练':k==='learn'?'开始学习':'开始考核','go:paths/'+k)+btn('重置进度','reset:'+k,'ghost',!any.some(r=>!r.finished&&Object.keys(r.log).length+Object.keys(r.miss).length))+'</div></article>'}).join('');page(nav('background')+heading('MODE SELECTION','模式选择','医务人员职业暴露应急处置')+'<section class="modegrid">'+cards+'</section>','lobby')}
function routes(m){page(nav('modes')+'<div class="routes"><div>'+heading(modes[m],'医务人员职业暴露<br>应急处置','请选择本次训练的暴露途径。')+'<div class="kit" aria-hidden="true"></div></div><section>'+Object.keys(paths).map((r,i)=>'<article class="glass routecard">'+pic(r==='air'?'lung':'drop','routeimg')+'<small>0'+(i+1)+'</small><h2>'+paths[r]+'</h2><p>'+(r==='air'?'从防护失效到撤离、评估与观察':'从针刺伤风险识别到随访复盘')+'</p>'+btn('进入'+(r==='air'?'呼吸道':'血源性')+'路径','go:modules/'+m+'/'+r)+'</article>').join('')+'</section></div>','lobby')}
function overview(m,r){const run=getRun(m,r),mods=curriculum(r,run.pathogen),u=unlocked(run,mods);
 let select=r==='blood'?'<label class="branch">病原情境 <select id="pathogen" '+(Object.keys(run.log).length||Object.keys(run.miss).length?'disabled':'')+'>'+Object.entries(conditions).map(([k,v])=>'<option value="'+k+'" '+(run.pathogen===k?'selected':'')+'>'+v[0]+'</option>').join('')+'</select></label>':'';
 page(nav('paths/'+m)+heading(modes[m],titleFor(r),mods.length+' 个模块 · 30 分钟 · 满分 100 分')+'<div class="catalogue"><div class="catalogue-meta">'+select+'<span>已完成 '+u+' / '+mods.length+'</span></div><section class="modules">'+mods.map((x,i)=>'<button class="glass module '+(i===u?'active':'')+'" data-act="go:'+(i<u?'summary':'task')+'/'+m+'/'+r+'/'+i+'" '+(i>u?'disabled':'')+'>'+pic((r==='air'?'r':'b')+(i+1))+'<small>'+String(i+1).padStart(2,'0')+'</small><h2>'+x.title+'</h2><span>'+(i<u?'✓ 已完成':i===u?(count(run,i)?'继续操作':'开始操作'):'待解锁')+'</span></button>').join('')+'</section>'+(run.finished?'<div class="actions">'+btn('查看本次成绩','detail:'+run.id)+btn('重新训练','again:'+m+':'+r,'ghost')+'</div>':'')+'</div>','lobby')}
function displayOrder(task, seed) {
 const first = task.answer[0];
 const rest = task.options.map((_, index) => index).filter(index => index !== first);
 let hash = 2166136261;
 for (const ch of seed) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619) >>> 0;
 for (let i = rest.length - 1; i > 0; i--) {
  hash = (Math.imul(hash, 1664525) + 1013904223) >>> 0;
  const j = hash % (i + 1);
  [rest[i], rest[j]] = [rest[j], rest[i]];
 }
 return [first, ...rest];
}
function taskView(m,r,i){const run=getRun(m,r),mods=curriculum(r,run.pathogen),u=unlocked(run,mods);
 if(i!==u||!mods[i])return go('modules/'+m+'/'+r);
 const j=count(run,i),s=mods[i].steps[j],id=i+'.'+j,opened=status!=='',correct=status==='correct',options=displayOrder(s,run.id+id);
 const kind=s.kind==='order'?'按顺序选择':s.kind==='check'?'多选':'单选';
 let panel=opened?'<section class="taskbox glass"><header><small>'+safe(s.sheet||kind)+'</small><span>'+String(j+1).padStart(2,'0')+' / '+String(mods[i].steps.length).padStart(2,'0')+'</span></header><h2>'+s.title+'</h2>'+(s.facts?'<ul class="facts">'+s.facts.map(a=>'<li>'+safe(a)+'</li>').join('')+'</ul>':'')+'<p>'+s.prompt+'</p><div class="opts">'+options.map(idx=>{let pos=selection.indexOf(idx);return '<button class="option '+(pos>=0?'sel':'')+'" aria-pressed="'+(pos>=0)+'" data-act="pick:'+idx+'" '+(correct?'disabled':'')+'><i>'+(pos>=0?(s.kind==='order'?pos+1:'✓'):'')+'</i>'+safe(s.options[idx])+'</button>'}).join('')+'</div><div role="status" class="feedback '+(correct?'good':'')+'">'+safe(feedback)+'</div><div class="actions">'+(correct?btn(j===mods[i].steps.length-1?'完成本模块':'继续下一步','advance'):btn('确认操作','submit','primary',!selection.length))+(s.kind==='order'&&!correct&&selection.length?btn('重新排序','clear','ghost'):'')+'</div></section>':btn('◎　'+(s.sheet?'查看'+s.sheet:s.title),'open','hotspot');
 page(nav('modules/'+m+'/'+r,'modules/'+m+'/'+r)+'<div class="scene" style="background-image:url(./assets/'+mods[i].scene+'.webp)"></div><div class="tasklayout"><aside class="taskrail"><small>'+titleFor(r)+' · '+modes[m]+'</small><h1>'+mods[i].title+'</h1><ol>'+mods[i].steps.map((x,k)=>'<li class="'+(k<j?'done':k===j?'now':'')+'"><span>'+(k<j?'✓':String(k+1).padStart(2,'0'))+'</span>'+x.title+'</li>').join('')+'</ol></aside><div class="work">'+panel+'</div></div>'+(!opened?'<p class="caption">'+safe(m==='learn'?s.hint:'请独立完成当前任务。')+'</p>':''),'training')}
function score(run,mods,i){let good=mods[i].steps.filter((s,j)=>run.log[i+'.'+j]?.first).length;return good*mods[i].points/mods[i].steps.length}
function rounded(x){return Number(x.toFixed(1))}
function summary(m,r,i){const run=getRun(m,r),mods=curriculum(r,run.pathogen);if(!mods[i]||count(run,i)!==mods[i].steps.length)return go('modules/'+m+'/'+r);
 page(nav('modules/'+m+'/'+r)+ '<section class="summary glass"><small>MODULE COMPLETE</small><h1>模块已完成</h1><h2>'+mods[i].title+'</h2><p class="mark">'+rounded(score(run,mods,i))+' <span>/ '+mods[i].points+' 分</span></p><p>已完成 '+mods[i].steps.length+' 项操作，首次判断正确的步骤计入成绩。</p><div class="actions">'+(i+1<mods.length?btn('进入下一模块','go:task/'+m+'/'+r+'/'+(i+1)):btn('查看本次成绩','detail:'+run.id))+btn('返回模块目录','go:modules/'+m+'/'+r,'ghost')+'</div></section>','lobby')}
function timestamp(t){return new Date(t).toLocaleString('zh-CN',{hour12:false})}
function recordPage(){const rows=db.history.slice().reverse().filter(x=>recordFilter==='all'||recordFilter===x.mode);
 page(nav('modes')+'<section class="records">'+heading('TRAINING RECORDS','成绩记录','在当前浏览器保存已完成的整条路径，可打开查看逐步得分。')+'<div class="tabs">'+['all','learn','exam'].map(k=>btn(modes[k]||'全部','filter:'+k,k===recordFilter?'primary':'ghost')).join('')+'</div><div class="recordlist">'+(rows.length?rows.map(x=>'<button class="record glass" data-act="detail:'+x.id+'"><div><small>'+modes[x.mode]+' · '+timestamp(x.finished)+'</small><h2>'+titleFor(x.route)+'</h2></div><strong>'+rounded(x.total)+' <small>分 · 查看明细</small></strong></button>').join(''):'<div class="glass empty"><h2>暂无'+(modes[recordFilter]||'')+'成绩</h2><p>完成一条路径的所有模块后，成绩会出现在这里。</p>'+btn('进入模式选择','go:modes')+'</div>')+'</div></section>','lobby')}
function detail(id){const rec=db.history.find(x=>x.id===id);if(!rec)return go('records');const mods=curriculum(rec.route,rec.pathogen);
 page(nav('records')+'<section class="records">'+heading(modes[rec.mode]+' · '+timestamp(rec.finished),titleFor(rec.route),'首次判断正确得分。纠正后可继续，重复操作不会重复计分。')+'<div class="result glass"><strong>'+rounded(rec.total)+' <small>/ 100 分</small></strong><span>'+mods.length+' 个模块 · '+(rec.route==='blood'?conditions[rec.pathogen][0]:'呼吸道')+'</span></div>'+mods.map((x,i)=>'<details class="glass"><summary>'+x.title+'<b>'+rounded(score(rec,mods,i))+' / '+x.points+'</b></summary>'+x.steps.map((s,j)=>'<p class="detailrow"><span>'+s.title+'</span><span>'+(rec.log[i+'.'+j]?.first?'首次正确':'纠正后完成')+'</span></p>').join('')+'</details>').join('')+'<div class="actions">'+btn('全部成绩','go:records')+btn('返回首页','go:home','ghost')+'</div></section>','lobby')}
function render(){const {view,m,r,ix}=routeInfo();if(view==='home')return displayHome();if(view==='background')return background();if(view==='modes')return modeSelect();if(view==='records')return recordPage();if(view==='result')return detail(m);
 if(!Object.hasOwn(modes,m))return go('home');if(view==='paths')return routes(m);if(!Object.hasOwn(paths,r))return go('paths/'+m);if(view==='modules')return overview(m,r);if(view==='task')return taskView(m,r,ix);if(view==='summary')return summary(m,r,ix);go('home')}
function interact(action){const [a,b,c]=action.split(':');const {m,r,ix}=routeInfo();
 if(a==='go')return go(b);if(a==='detail')return go('result/'+b);if(a==='filter'){recordFilter=b;return render()}
 if(a==='full'){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{});return}
 if(a==='reset'||a==='again'){overlay('<h2>'+(a==='reset'?'重置此模式的训练进度？':'开始新一轮训练？')+'</h2><p>已完成的成绩记录会保留。</p><div class="actions">'+btn('取消','cancel','ghost')+btn('确认','confirm'+a+':'+b+(c?':'+c:''))+'</div>');return}
 if(a==='cancel')return modal.close();
 if(a==='confirmreset'){for(const [k,v] of Object.entries(db.runs))if(v.mode===b&&!v.finished)delete db.runs[k];save();modal.close();return resetView()}
 if(a==='confirmagain'){db.runs[keyFor(b,c)]=newRun(b,c);save();modal.close();return resetView()}
 const run=runFor(m,r);if(!run||routeInfo().view!=='task')return;const mods=curriculum(r,run.pathogen),j=count(run,ix),id=ix+'.'+j,s=mods[ix]?.steps[j];if(!s)return;
 if(a==='open' && status===''){selection=[s.answer[0]];status='open';return render()}
 if(a==='pick'&&status!=='correct'){const n=Number(b);if(s.kind==='check')selection=selection.includes(n)?selection.filter(x=>x!==n):[...selection,n];else if(s.kind==='order'){if(!selection.includes(n))selection.push(n);else selection=selection.slice(0,selection.indexOf(n))}else selection=[n];feedback='';return render()}
 if(a==='clear'){selection=[];feedback='';return render()}
 if(a==='submit'&&status!=='correct'){const same=selection.length===s.answer.length&&(s.kind==='order'?selection.every((x,k)=>x===s.answer[k]):s.answer.every(x=>selection.includes(x)));if(!same){run.miss[id]=true;save();feedback=m==='learn'?s.hint:'操作未通过，请重新核对。';if(s.kind==='order')selection=[]}else{status='correct';feedback=s.reply?(s.speaker||'同事')+'：“'+s.reply+'”':'操作已确认。'}return render()}
 if(a==='advance'&&status==='correct'){run.log[id]={first:!run.miss[id]};const end=count(run,ix)===mods[ix].steps.length;if(end&&ix===mods.length-1&&!run.finished){run.finished=Date.now();run.total=mods.reduce((v,_,i)=>v+score(run,mods,i),0);if(!db.history.some(h=>h.id===run.id))db.history.push(structuredClone(run))}save();if(end)return go('summary/'+m+'/'+r+'/'+ix);return resetView()}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&!b.disabled)interact(b.dataset.act)});
document.addEventListener('change',e=>{if(e.target.id==='pathogen'&&Object.hasOwn(conditions,e.target.value)){const {m,r}=routeInfo();const run=getRun(m,r);if(!Object.keys(run.log).length&&!Object.keys(run.miss).length){run.pathogen=e.target.value;save();render()}}});
window.addEventListener('hashchange',resetView);window.addEventListener('storage',e=>{if(e.key===storageKey){db=loadState();resetView()}});render();
