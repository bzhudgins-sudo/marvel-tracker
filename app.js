(function(){'use strict';
var D=window.MCU_DATA,LISTS=window.MCU_LISTS,PL=window.MCUPlanner,BY={},$=function(i){return document.getElementById(i)};
D.forEach(function(d){BY[d.id]=d});
var K={prog:'mcuTracker.v1',pref:'mcuTracker.prefs.v1',sched:'mcuTracker.schedule.v1',seen:'mcuTracker.seenVersion'};
var VERSION='2.0.0',DOOM='avengers-doomsday';
var OUTSIDE={fox:'Fox',sony:'Sony','sony-ssu':"Sony's Spider-Man Universe",'sony-animation':'Sony Animation','new-line':'New Line',universal:'Universal',lionsgate:'Lionsgate','amazon-mgm':'Amazon MGM',republic:'Republic','columbia-tv':'Columbia TV','universal-tv':'Universal TV',lucasfilm:'Lucasfilm','new-world':'New World','21st-century':'21st Century','fox-tv':'Fox TV',ctw:'CTW',toei:'Toei'};
function load(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}}
var prog=load(K.prog,{});Object.keys(prog).forEach(function(k){if(typeof prog[k]==='number'||prog[k]===true)prog[k]='watched'});
var P=Object.assign({path:'all',target:DOOM,importance:'all',type:'all',expanded:false,other:false,order:'story',credits:true,context:false,spoilers:false,q:''},load(K.pref,{}));
var S=load(K.sched,null);
function save(){localStorage.setItem(K.prog,JSON.stringify(prog));localStorage.setItem(K.pref,JSON.stringify(P));if(S)localStorage.setItem(K.sched,JSON.stringify(S));else localStorage.removeItem(K.sched)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function rt(m){if(!m)return '?';return m>=60?Math.floor(m/60)+'h'+(m%60?' '+m%60+'m':''):m+'m'}
function today(){return PL.ymd(new Date())}
function isDone(id){return prog[id]==='watched'||prog[id]==='skipped'}
function epDone(d){if(isDone(d.id))return d.eps||1;var n=0;for(var e=1;e<=(d.eps||0);e++)if(isDone(d.id+'#'+e))n++;return n}
function syncSeason(d){if(d.type!=='tv'||!d.eps)return;var all=true;for(var e=1;e<=d.eps;e++)if(!isDone(d.id+'#'+e))all=false;if(all)prog[d.id]='watched'}
function upcoming(d){return !d.date||d.date>today()}
/* ---------- path / grade logic ---------- */
function pathList(){return P.path==='doom'?LISTS[DOOM]:P.path==='custom'?LISTS[P.target]:null}
function grade(d){if(P.path==='all')return d.grade;if(P.path==='ess')return d.rewatch?'essential':null;var l=pathList();return l?l[d.id]||null:d.grade}
var GL={essential:'★ Essential',recommended:'◆ Recommended',optional:'○ Optional',unconfirmed:'? Unconfirmed'};
function badgeText(g){if(!g)return'';var t=GL[g];if(P.path==='doom')return t.replace(/^(\S+) (\w+)/,'$1 $2 for Doomsday');if(P.path==='custom'&&BY[P.target])return t+' before '+BY[P.target].title;if(P.path==='all')return t+' to the MCU';return t}
function hideReasons(d){var r=[],g=grade(d);
 if(P.credits&&d.creditsOf)r.push('credits');
 if(!g||(P.importance==='essential'&&g!=='essential'))r.push('path');
 if(d.group==='other'&&!P.other)r.push('studio');
 if(d.group==='expanded'&&!P.expanded&&!(P.path==='custom'&&g))r.push('archive');
 if(P.type==='unwatched'&&isDone(d.id))r.push('watched');
 if((P.type==='movie'||P.type==='tv'||P.type==='special')&&d.type!==P.type)r.push('type');return r}
var REASON={credits:'the "watch credits with movie" toggle',path:'your current path / importance filter',studio:'the Non-Marvel Studios switch',archive:'the Expanded Marvel switch',watched:'the Unwatched filter',type:'the type filter'};
function scopeItems(){return D.filter(function(d){var r=hideReasons(d).filter(function(x){return x!=='watched'&&x!=='type'});return !r.length})}
function sortFn(a,b){if(P.order==='release'){var x=(a.date||'9999'),y=(b.date||'9999');if(x!==y)return x<y?-1:1}return a.story-b.story}
function pathTitle(){return P.path==='doom'?'Your Doomsday Prep List':P.path==='ess'?'Your Essentials Rewatch':P.path==='custom'&&BY[P.target]?'Watch before '+BY[P.target].title:'The Complete MCU Story'}
/* ---------- watchlist view ---------- */
function statsHtml(scope){var tot=scope.length,w=0,ess=0,mins=0;scope.forEach(function(d){var dn=isDone(d.id);if(dn)w++;else{if(grade(d)==='essential')ess++;var fr=d.eps?1-epDone(d)/d.eps:1;mins+=(d.runtime||0)*fr}});
 var pc=tot?Math.round(w/tot*1000)/10:0;
 return '<div class="stats"><div><b>'+tot+'</b>Total</div><div><b>'+w+'</b>Watched</div><div><b>'+(tot-w)+'</b>Remaining</div><div><b>'+ess+'</b>Essential left</div><div><b>'+Math.round(mins/60)+'</b>Hours left</div></div><div class="bar"><div data-pct="'+pc+'"></div></div><p class="muted">'+(w?pc+'% complete':'Check off titles to start tracking your progress.')+'</p>'}
function seg(id,opts,cur){return '<div class="seg" data-pref="'+id+'">'+opts.map(function(o){return '<button data-v="'+o[0]+'"'+(o[0]===cur?' class="on"':'')+'>'+o[1]+'</button>'}).join('')+'</div>'}
function chk(id,label,on){return '<label class="tg"><input type="checkbox" data-pref="'+id+'"'+(on?' checked':'')+'> '+label+'</label>'}
function targetOptions(sel){return Object.keys(LISTS).map(function(id){return BY[id]}).filter(Boolean).sort(function(a,b){return a.story-b.story}).map(function(d){return '<option value="'+d.id+'"'+(d.id===sel?' selected':'')+'>'+esc(d.title)+'</option>'}).join('')}
function itemHtml(d,forced){var g=grade(d),dn=prog[d.id],ed=d.eps?epDone(d):0;
 var meta=[(d.date||'TBA'),rt(d.runtime)];if(d.eps)meta.push(d.eps+' eps'+(ed&&!dn?' · '+ed+' seen':''));if(d.rating)meta.push('★ '+d.rating.toFixed(1));if(d.watch.length)meta.push(esc(d.watch.join(', ')));
 var out=OUTSIDE[d.universe];
 return '<div class="item '+d.type+(d.milestone?' milestone':'')+(dn?' '+dn:'')+(forced?' forced':'')+'" data-id="'+d.id+'">'+
 '<button class="chk" data-act="watched" aria-label="Mark watched" aria-pressed="'+(dn==='watched')+'"></button>'+
 '<div class="body"><a class="t" href="#/title/'+d.id+'">'+esc(d.title)+'</a><div class="meta"><span class="tag">'+({movie:'Film',tv:'TV',special:'SPC'}[d.type])+'</span>'+
 (g?'<span class="tag g-'+g+'">'+esc(badgeText(g))+'</span>':'')+(upcoming(d)?'<span class="tag up">Upcoming</span>':'')+(out?'<span class="tag out" title="Made outside Marvel Studios">'+esc(out)+'</span>':'')+(d.group==='expanded'?'<span class="tag out">Expanded</span>':'')+'</div>'+
 '<div class="meta">'+meta.join(' · ')+'</div>'+
 (P.context&&d.note?'<p class="ctx">'+esc(d.note)+'</p>':'')+(P.spoilers&&d.spoiler?'<p class="spo">⚠ '+esc(d.spoiler)+'</p>':'')+
 (!P.credits?'':creditsLine(d))+'</div><button class="skip" data-act="skipped"'+(dn==='skipped'?' aria-pressed="true"':'')+'>Skip</button></div>'}
function creditsLine(d){var c=D.filter(function(x){return x.creditsOf===d.id});return c.length?'<div class="meta credit">+ '+c.length+' credit scene'+(c.length>1?'s':'')+': watch through the credits</div>':''}
function renderList(){var v=$('view'),q=P.q.trim().toLowerCase(),scope=scopeItems();
 var all=D.slice().sort(sortFn),shown=[],hiddenMatches=[];
 all.forEach(function(d){var r=hideReasons(d);var m=!q||d.title.toLowerCase().indexOf(q)>=0;if(!m)return;if(!r.length)shown.push(d);else if(q)hiddenMatches.push([d,r])});
 if(P.showAnyway&&q)hiddenMatches.forEach(function(h){shown.push(h[0])}),shown.sort(sortFn);
 var h='<section class="hero"><p>Every Marvel film, series and special in story or release order. Track what you\'ve seen, follow a guided path, and plan a schedule.</p>'+
 '<div class="paths">'+[['all','I\'m New to Marvel','Start at the beginning and see it all'],['doom','Prepare for Doomsday','Only what builds toward Avengers: Doomsday'],['ess','Rewatch the Essentials','Caught up already? Revisit the highlights']].map(function(p){return '<button class="path'+(P.path===p[0]?' on':'')+'" data-path="'+p[0]+'"><b>'+p[1]+'</b><small>'+p[2]+'</small></button>'}).join('')+'</div>'+
 '<label class="upto">Watch up to: <select id="target"><option value="">All content</option>'+targetOptions(P.path==='custom'?P.target:(P.path==='doom'?DOOM:''))+'</select></label></section>'+
 '<section class="panel"><h2 class="ptitle">'+esc(pathTitle())+'</h2>'+statsHtml(scope)+'</section>'+
 '<nav class="controls">'+seg('importance',[['all','All (incl. optional)'],['essential','Only essential']],P.importance)+seg('type',[['all','All'],['unwatched','Unwatched'],['movie','Films'],['tv','TV'],['special','Specials']],P.type)+
 seg('order',[['story','Story order'],['release','Release order']],P.order)+'<div class="row">'+chk('other','Non‑Marvel Studios',P.other)+chk('expanded','Expanded Marvel',P.expanded)+chk('credits','Watch credits with movie',P.credits)+chk('context','Context',P.context)+chk('spoilers','Spoilers',P.spoilers)+'</div>'+
 '<input type="search" id="q" placeholder="Search…" value="'+esc(P.q)+'"></nav>'+
 '<div class="legend"><span class="tag lm">Movie</span><span class="tag lt">TV</span><span class="tag ls">Special</span><span class="tag lmi">Milestone</span><span class="tag g-essential">★ Essential</span><span class="tag g-recommended">◆ Recommended</span><span class="tag g-optional">○ Optional</span><span class="tag g-unconfirmed">? Unconfirmed</span></div>';
 var grp=null;shown.forEach(function(d){var g=P.order==='release'?(d.date?d.date.slice(0,4):'TBA'):d.era;if(g!==grp){grp=g;var n=shown.filter(function(x){return (P.order==='release'?(x.date?x.date.slice(0,4):'TBA'):x.era)===g});h+='<h3 class="grp">'+esc(g)+'<small>'+n.filter(function(x){return isDone(x.id)}).length+'/'+n.length+'</small></h3>'}
  h+=itemHtml(d,hideReasons(d).length>0)});
 if(!shown.length)h+='<p class="muted pad">No matching titles found.</p>';
 if(q&&hiddenMatches.length&&!P.showAnyway){var rs={};hiddenMatches.forEach(function(x){x[1].forEach(function(r){rs[r]=1})});h+='<div class="notice">'+hiddenMatches.length+' more match'+(hiddenMatches.length>1?'es are':' is')+' hidden by '+Object.keys(rs).map(function(r){return REASON[r]}).join(', ')+'. <button id="showAnyway">Show them anyway</button></div>'}
 v.innerHTML=h;v.querySelectorAll('[data-pct]').forEach(function(e){e.style.width=e.dataset.pct+'%'});bindList()}
function bindList(){var v=$('view');
 v.querySelectorAll('[data-path]').forEach(function(b){b.onclick=function(){P.path=b.dataset.path;rerender()}});
 v.querySelectorAll('.seg[data-pref]').forEach(function(s){s.onclick=function(e){var b=e.target.closest('button');if(b){P[s.dataset.pref]=b.dataset.v;rerender()}}});
 v.querySelectorAll('input[data-pref]').forEach(function(c){c.onchange=function(){P[c.dataset.pref]=c.checked;rerender()}});
 $('target').onchange=function(){var t=this.value;if(!t){P.path='all'}else if(t===DOOM){P.path='doom'}else{P.path='custom';P.target=t}rerender()};
 var q=$('q');q.oninput=function(){P.q=q.value;P.showAnyway=false;rerender();var n=$('q');n.focus();n.setSelectionRange(n.value.length,n.value.length)};
 if($('showAnyway'))$('showAnyway').onclick=function(){P.showAnyway=true;rerender()};
 v.querySelectorAll('.item [data-act]').forEach(function(b){b.onclick=function(){setStatus(b.closest('.item').dataset.id,b.dataset.act)}})}
function setStatus(id,st){var d=BY[id];if(prog[id]===st){delete prog[id];if(d&&d.eps)for(var e=1;e<=d.eps;e++)delete prog[id+'#'+e]}else{prog[id]=st}
 if(P.credits&&d)D.forEach(function(x){if(x.creditsOf===id){if(prog[id])prog[x.id]=prog[id];else delete prog[x.id]}});rerender()}
/* ---------- detail ---------- */
function leadsInto(id){return Object.keys(LISTS).filter(function(t){return t!==id&&LISTS[t][id]==='essential'}).map(function(t){return BY[t]}).filter(Boolean).sort(function(a,b){return a.story-b.story})}
function watchFirst(id){var l=LISTS[id];if(!l)return [];return Object.keys(l).filter(function(x){return x!==id&&l[x]==='essential'}).map(function(x){return BY[x]}).filter(Boolean).sort(function(a,b){return a.story-b.story})}
function linkList(a){return a.length?a.map(function(d){return '<a href="#/title/'+d.id+'">'+esc(d.title)+'</a>'}).join(', '):'<span class="muted">—</span>'}
function autoNote(d){var li=leadsInto(d.id),wf=watchFirst(d.id);var s=(d.phase?'Phase '+d.phase+' ':'')+({movie:'film',tv:'series season',special:'special'}[d.type])+(d.date?' released '+d.date.slice(0,4):'')+'.';
 if(li.length)s+=' Directly sets up '+li.length+' later title'+(li.length>1?'s':'')+'.';if(wf.length)s+=' Builds on '+wf.length+' earlier title'+(wf.length>1?'s':'')+'.';return s}
function detail(id){var d=BY[id];if(!d){$('modal').hidden=true;return}var st=prog[d.id],tm=d.type==='movie'?'movie':'tv';
 var eps='';if(d.eps>1){eps='<h4>Episodes</h4><div class="eps">';for(var e=1;e<=d.eps;e++)eps+='<button class="ep'+(isDone(d.id+'#'+e)||isDone(d.id)?' on':'')+'" data-ep="'+e+'">'+e+'</button>';eps+='</div>'}
 var yt=d.trailerKey?'https://www.youtube.com/watch?v='+encodeURIComponent(d.trailerKey):'https://www.youtube.com/results?search_query='+encodeURIComponent(d.title+' official trailer Marvel');
 var credits=D.filter(function(x){return x.creditsOf===d.id});
 $('modalBody').innerHTML='<h2>'+esc(d.title)+'</h2><div class="meta"><span class="tag">'+({movie:'Film',tv:'TV',special:'Special'}[d.type])+'</span><span class="tag g-'+d.grade+'">'+GL[d.grade]+' to the MCU</span>'+(LISTS[DOOM][d.id]?'<span class="tag g-'+LISTS[DOOM][d.id]+'">'+GL[LISTS[DOOM][d.id]].split(' ')[1]+' for Doomsday</span>':'')+(d.rewatch?'<span class="tag">Rewatch pick</span>':'')+(d.milestone?'<span class="tag lmi">Milestone</span>':'')+'</div>'+
 '<p class="meta">'+[d.era,d.date||'TBA',rt(d.runtime),d.eps?d.eps+' episodes':null,OUTSIDE[d.universe]?'Made by '+OUTSIDE[d.universe]:null].filter(Boolean).map(esc).join(' · ')+'</p>'+
 '<p>'+esc(d.note||autoNote(d))+'</p>'+(d.spoiler?'<details><summary>Show spoiler</summary><p class="spo">'+esc(d.spoiler)+'</p></details>':'')+
 '<div class="btns"><button data-st="watched" class="'+(st==='watched'?'on':'')+'">✓ Watched</button><button data-st="skipped" class="'+(st==='skipped'?'on':'')+'">Skip</button><button id="planUpTo">Plan up to this</button></div>'+eps+
 '<h4>Watch these first</h4><p>'+linkList(watchFirst(d.id))+'</p><h4>Sets up</h4><p>'+linkList(leadsInto(d.id))+'</p>'+(d.prereqs.length?'<h4>Direct prerequisite</h4><p>'+linkList(d.prereqs.map(function(x){return BY[x]}).filter(Boolean))+'</p>':'')+
 (credits.length?'<h4>Credit scenes</h4><p>'+linkList(credits)+'</p>':'')+(d.creditsOf?'<h4>Credit scene of</h4><p>'+linkList([BY[d.creditsOf]])+'</p>':'')+
 '<h4>Where it fits</h4><p class="muted">#'+(D.slice().sort(function(a,b){return a.story-b.story}).indexOf(d)+1)+' in story order · '+(d.watch.length?'Streaming (US): '+esc(d.watch.join(', ')):'No US streaming listed')+(d.rating?' · TMDB ★ '+d.rating.toFixed(1)+' ('+d.ratingCount.toLocaleString()+' votes)':'')+'</p>'+
 '<div class="btns ext"><a target="_blank" rel="noopener noreferrer" href="'+yt+'">▶ Trailer (YouTube)</a>'+(d.tmdbId?'<a target="_blank" rel="noopener noreferrer" href="https://www.themoviedb.org/'+tm+'/'+d.tmdbId+'">TMDB page / poster</a>':'')+'</div>';
 $('modal').hidden=false;
 $('modalBody').querySelectorAll('[data-st]').forEach(function(b){b.onclick=function(){setStatus(d.id,b.dataset.st);detail(d.id)}});
 $('modalBody').querySelectorAll('[data-ep]').forEach(function(b){b.onclick=function(){var k=d.id+'#'+b.dataset.ep;if(isDone(d.id)){for(var e=1;e<=d.eps;e++)prog[d.id+'#'+e]='watched';delete prog[d.id]}if(isDone(k))delete prog[k];else prog[k]='watched';syncSeason(d);save();detail(d.id)}});
 $('planUpTo').onclick=function(){if(LISTS[d.id]){P.path=d.id===DOOM?'doom':'custom';P.target=d.id}save();location.hash='#/';openPlanner()}}
/* ---------- other pages ---------- */
function table(rows){return '<div class="mini">'+rows.map(function(d){return '<div class="mrow'+(isDone(d.id)?' done':'')+'"><a href="#/title/'+d.id+'">'+esc(d.title)+'</a><span>'+(d.date||'TBA').slice(0,4)+' · '+rt(d.runtime)+'</span></div>'}).join('')+'</div>'}
var coreish=function(d){return d.group!=='expanded'};
var PAGES={
 phases:function(){var eras={};D.slice().sort(function(a,b){return a.story-b.story}).filter(coreish).forEach(function(d){(eras[d.era]=eras[d.era]||[]).push(d)});
  return '<h2>Phases &amp; eras</h2>'+Object.keys(eras).map(function(e){var a=eras[e],m=a.reduce(function(s,d){return s+(d.runtime||0)},0);return '<details class="card"><summary><b>'+esc(e)+'</b> <span class="muted">'+a.length+' titles · '+Math.round(m/60)+'h · '+a.filter(function(d){return isDone(d.id)}).length+' watched</span></summary>'+table(a)+'</details>'}).join('')},
 years:function(){var y={};D.filter(function(d){return d.date&&coreish(d)}).sort(sortRel).forEach(function(d){(y[d.date.slice(0,4)]=y[d.date.slice(0,4)]||[]).push(d)});
  return '<h2>Releases by year</h2>'+Object.keys(y).sort().reverse().map(function(k){return '<details class="card"><summary><b>'+k+'</b> <span class="muted">'+y[k].length+' releases</span></summary>'+table(y[k])+'</details>'}).join('')},
 services:function(){var s={};D.filter(coreish).forEach(function(d){d.watch.forEach(function(w){(s[w]=s[w]||[]).push(d)})});
  return '<h2>Where to watch (US)</h2><p class="muted">Streaming availability as recorded on 2026-10-19; it changes often.</p>'+Object.keys(s).sort(function(a,b){return s[b].length-s[a].length}).map(function(k){return '<details class="card"><summary><b>'+esc(k)+'</b> <span class="muted">'+s[k].length+' titles</span></summary>'+table(s[k].sort(function(a,b){return a.story-b.story}))+'</details>'}).join('')},
 ranked:function(){var f=function(t){return D.filter(function(d){return d.type===t&&d.group==='core'&&d.rating&&d.ratingCount>=50}).sort(function(a,b){return b.rating-a.rating})};
  var rk=function(a){return '<ol class="rank">'+a.map(function(d){return '<li><a href="#/title/'+d.id+'">'+esc(d.title)+'</a> <span class="muted">★ '+d.rating.toFixed(1)+'</span></li>'}).join('')+'</ol>'};
  return '<h2>Top rated (TMDB user ratings)</h2><h3>Films</h3>'+rk(f('movie'))+'<h3>Series</h3>'+rk(f('tv'))},
 runtime:function(){var core=D.filter(function(d){return d.group==='core'&&!d.creditsOf}),sum=function(a){return a.reduce(function(s,d){return s+(d.runtime||0)},0)};
  var films=core.filter(function(d){return d.type==='movie'}),ess=core.filter(function(d){return d.grade==='essential'});
  return '<h2>How long is the MCU?</h2><div class="stats s3"><div><b>'+Math.round(sum(core)/60)+'h</b>Everything</div><div><b>'+Math.round(sum(films)/60)+'h</b>Films only</div><div><b>'+Math.round(sum(ess)/60)+'h</b>Essentials</div></div>'+
  '<h3>Marathon calculator</h3><label>Hours per day <input type="number" id="hpd" value="3" min="0.5" step="0.5"></label> <select id="calcSet"><option value="all">Everything</option><option value="films">Films only</option><option value="ess">Essentials</option></select><p id="calcOut" class="big"></p>'},
 timeline:function(){var a=D.filter(function(d){return d.group==='core'&&d.date&&!d.creditsOf}),s=a.slice().sort(function(x,y){return x.story-y.story}),r=a.slice().sort(sortRel);
  var gap=a.map(function(d){return [d,Math.abs(s.indexOf(d)-r.indexOf(d))]}).sort(function(x,y){return y[1]-x[1]}).slice(0,10);
  return '<h2>Story order vs release order</h2><p>Story order follows events as they happen in-universe; release order follows the dates titles came out. Release order keeps reveals in the sequence audiences got them; story order makes the timeline easier to follow.</p><h3>Biggest differences</h3><ol class="rank">'+gap.map(function(g){return '<li><a href="#/title/'+g[0].id+'">'+esc(g[0].title)+'</a> <span class="muted">story #'+(s.indexOf(g[0])+1)+' vs release #'+(r.indexOf(g[0])+1)+'</span></li>'}).join('')+'</ol>'},
 before:function(){return '<h2>What to watch before…</h2><p class="muted">Pick any title to see the list that leads into it, then set it as your path.</p><select id="beforeSel">'+targetOptions(P.target)+'</select><div id="beforeOut"></div>'},
 settings:function(){return '<h2>Backup &amp; settings</h2><div class="btns"><button id="exportBtn">Export backup</button><label class="btnl">Import backup<input type="file" id="importFile" accept="application/json" hidden></label><button id="resetBtn">Reset progress</button></div><p class="muted">Everything is stored on this device only (localStorage keys <code>'+K.prog+'</code>, <code>'+K.pref+'</code>, <code>'+K.sched+'</code>). No ads, no analytics, no network requests.</p>'},
 whatsnew:function(){return '<h2>What\'s new</h2><div class="card"><b>v2.0.0 · 2026-10-19</b><ul><li>Viewing planner with weekly capacity, target date, strict or flexible order and a calendar.</li><li>Guided paths, importance badges, "watch up to" lists for 178 titles.</li><li>Title details with episode tracking, context notes, spoilers, ratings and links.</li><li>Phases, years, services, top rated, runtime calculator and timeline pages.</li></ul></div><div class="card"><b>v1.0.0 · 2026-10-19</b><ul><li>Watchlist with story/release order, filters, progress and backups.</li></ul></div>'}};
function sortRel(a,b){return (a.date||'9999')<(b.date||'9999')?-1:(a.date||'9999')>(b.date||'9999')?1:a.story-b.story}
function bindPage(name){if(name==='runtime'){var f=function(){var set=$('calcSet').value,core=D.filter(function(d){return d.group==='core'&&!d.creditsOf&&(set==='all'||(set==='films'&&d.type==='movie')||(set==='ess'&&d.grade==='essential'))});var m=core.reduce(function(s,d){return s+(d.runtime||0)},0),h=parseFloat($('hpd').value)||1,days=Math.ceil(m/60/h);$('calcOut').textContent=Math.round(m/60)+' hours ≈ '+days+' days at '+h+' h/day (finish '+PL.ymd(PL.addDays(new Date(),days-1))+')'};$('hpd').oninput=f;$('calcSet').onchange=f;f()}
 if(name==='before'){var g=function(){var t=$('beforeSel').value,l=LISTS[t]||{},ids=Object.keys(l).filter(function(x){return BY[x]}).sort(function(a,b){return BY[a].story-BY[b].story});var by={};ids.forEach(function(x){(by[l[x]]=by[l[x]]||[]).push(BY[x])});
  $('beforeOut').innerHTML=['essential','recommended','optional','unconfirmed'].filter(function(k){return by[k]}).map(function(k){return '<h3>'+GL[k]+' ('+by[k].length+')</h3>'+table(by[k])}).join('')+'<button id="useList">Use this as my path</button>';$('useList').onclick=function(){P.path=t===DOOM?'doom':'custom';P.target=t;save();location.hash='#/'}};$('beforeSel').onchange=g;g()}
 if(name==='settings'){$('exportBtn').onclick=exportData;$('importFile').onchange=importData;$('resetBtn').onclick=function(){if(confirm('Clear all watched titles?')){prog={};save();route()}}}}
function exportData(){var b=new Blob([JSON.stringify({app:'mcu-tracker',version:2,exported:new Date().toISOString(),progress:prog,prefs:P,schedule:S},null,1)],{type:'application/json'});var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='mcu-tracker-backup-'+today()+'.json';document.body.appendChild(a);a.click();a.remove()}
function importData(){var f=this.files[0];if(!f)return;f.text().then(function(t){var o=JSON.parse(t),src=o.progress||o.watched;if(!src||typeof src!=='object')throw 0;prog={};Object.keys(src).forEach(function(k){if(BY[k.split('#')[0]])prog[k]=(src[k]==='skipped'?'skipped':'watched')});if(o.prefs)Object.assign(P,o.prefs);if(o.schedule)S=o.schedule;save();alert('Imported '+Object.keys(prog).length+' entries.');route()}).catch(function(){alert('That file is not a valid MCU Tracker backup.')});this.value=''}
/* ---------- planner ---------- */
var DAYS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
function defCfg(){return {mode:'time',mins:[120,60,60,60,60,120,0],items:[2,1,1,1,1,2,0],cutoff:'23:00',useTarget:true,targetDate:BY[DOOM].date,order:'story',flex:false}}
function planItems(){return scopeItems().filter(function(d){return !(P.credits&&d.creditsOf)})}
function doneMap(){var m={};Object.keys(prog).forEach(function(k){if(isDone(k))m[k]=true});return m}
function generate(cfg){var c=Object.assign({},cfg);if(!c.useTarget)c.targetDate=null;var r=PL.plan({items:planItems(),cfg:c,done:doneMap(),now:new Date()});S={cfg:cfg,result:r,made:today(),path:pathTitle()};save();return r}
function openPlanner(){$('drawer').hidden=false;renderPlanner()}
function renderPlanner(){var cfg=(S&&S.cfg)||defCfg(),b=$('drawerBody'),h='';
 if(S&&S.result){var r=S.result,t=today(),dm=doneMap();
  var past=[],todayD=null,next=null;r.days.forEach(function(d){if(d.date<t)past.push(d);else if(d.date===t)todayD=d;else if(!next)next=d});
  var overdue=[];past.forEach(function(d){d.units.forEach(function(u){if(!dm[u.id]&&!dm[u.base])overdue.push(u)})});
  var planned=0,doneN=0;r.days.forEach(function(d){d.units.forEach(function(u){if(d.date<=t)planned++;if(dm[u.id]||dm[u.base])doneN++})});
  h+='<section class="dash"><h3>Watching dashboard</h3><p class="muted">'+esc(S.path)+' · made '+S.made+'</p><div class="stats s3"><div><b>'+doneN+'/'+r.totalUnits+'</b>Units done</div><div><b>'+planned+'</b>Planned by today</div><div><b>'+(r.finish||'—')+'</b>Finish</div></div>'+
  (doneN>=r.totalUnits&&r.totalUnits?'<p class="ok">🎉 Schedule complete! Recalculate to extend.</p>':'')+
  (r.error==='toolong'?'<p class="warn">⚠ Your capacity is too low to fit every title within 10 years. Add more time.</p>':'')+
  (cfg.useTarget&&cfg.targetDate&&r.finish?(r.onTrack?'<p class="ok">On track: finishes '+PL.daysBetween(r.finish,cfg.targetDate)+' day(s) before your target ('+cfg.targetDate+').</p>':'<p class="warn">⚠ Finishes '+PL.daysBetween(cfg.targetDate,r.finish)+' day(s) after your target ('+cfg.targetDate+'). Add viewing time or switch to Flexible.</p>'):'')+
  '<div class="btns"><button id="recalc">↻ Recalculate</button><button id="clearSched">✕ Clear schedule</button></div>'+
  (overdue.length?'<h4 class="warn">⚠ Overdue</h4>'+unitList(overdue):'')+
  '<h4>Today\'s mission</h4>'+(todayD?unitList(todayD.units):'<p class="muted">Nothing scheduled for today.</p>')+(next?'<h4>Next up · '+fmtDate(next.date)+'</h4>'+unitList(next.units):'')+
  '<h4>Upcoming journey</h4><div class="cal">'+r.days.filter(function(d){return d.date>=t}).map(function(d){return '<div class="day'+(d.afterTarget?' late':'')+'"><div class="dd">'+fmtDate(d.date)+'<small>'+(d.budget?rt(d.used)+' / '+rt(d.budget):d.units.length+' title(s)')+'</small></div>'+unitList(d.units)+'</div>'}).join('')+'</div></section>'}
 h+='<details class="card" '+(S?'':'open')+'><summary><b>Planner settings</b></summary><p class="muted">Set your weekly availability and we\'ll work out when you\'ll finish.</p>'+
 '<div class="seg" id="capMode"><button data-v="time" class="'+(cfg.mode==='time'?'on':'')+'">By time</button><button data-v="items" class="'+(cfg.mode==='items'?'on':'')+'">By titles</button></div><p class="muted">'+(cfg.mode==='time'?'Minutes available each day.':'Titles per day (one film or one episode each).')+'</p><div class="caps">'+
 DAYS.map(function(n,i){var opts=cfg.mode==='time'?[0,30,45,60,90,120,150,180,240,300,360]:[0,1,2,3,4,5,6,8];var cur=cfg.mode==='time'?cfg.mins[i]:cfg.items[i];return '<label>'+n+'<select class="cap" data-d="'+i+'">'+opts.map(function(o){return '<option value="'+o+'"'+(o===cur?' selected':'')+'>'+(cfg.mode==='time'?(o?rt(o):'—'):(o||'—'))+'</option>'}).join('')+'</select></label>'}).join('')+'</div>'+
 '<label class="tg">No watching after <input type="time" id="cutoff" value="'+cfg.cutoff+'"> local time</label>'+
 '<label class="tg"><input type="checkbox" id="useTarget"'+(cfg.useTarget?' checked':'')+'> Target finish date</label> <input type="date" id="targetDate" value="'+(cfg.targetDate||'')+'">'+
 '<h4>Watch sequence</h4><div class="seg" id="seq"><button data-v="story" class="'+(cfg.order==='story'?'on':'')+'">Story</button><button data-v="release" class="'+(cfg.order==='release'?'on':'')+'">Release</button></div>'+
 '<h4>Order mode</h4><div class="seg" id="flex"><button data-v="0" class="'+(!cfg.flex?'on':'')+'">Strict</button><button data-v="1" class="'+(cfg.flex?'on':'')+'">Flexible</button></div><p class="muted">'+(cfg.flex?'Fits the best available title into each day to waste less time, but never before its prerequisites or earlier episodes.':'Follows the order exactly, one title after another. Best for a first watch.')+'</p>'+
 '<button id="gen" class="primary">⚡ Generate my schedule</button><p class="muted">Schedules the '+planItems().length+' titles in your current path and filters ('+esc(pathTitle())+'). Unreleased titles are placed on or after their release date.</p></details>';
 b.innerHTML=h;
 var read=function(){var c=JSON.parse(JSON.stringify(cfg));b.querySelectorAll('.cap').forEach(function(s){c[c.mode==='time'?'mins':'items'][+s.dataset.d]=+s.value});c.cutoff=$('cutoff').value||'23:00';c.useTarget=$('useTarget').checked;c.targetDate=$('targetDate').value||null;return c};
 var segset=function(id,fn){$(id).onclick=function(e){var x=e.target.closest('button');if(!x)return;var c=read();fn(c,x.dataset.v);if(S)S.cfg=c;else S={cfg:c,result:null};renderPlanner()}};
 segset('capMode',function(c,v){c.mode=v});segset('seq',function(c,v){c.order=v});segset('flex',function(c,v){c.flex=v==='1'});
 $('gen').onclick=function(){var c=read(),r=generate(c);if(r.error==='empty')alert('No titles match your filters, or everything is already watched.');else if(r.error==='nocapacity')alert('Every day is set to zero. Add some viewing time.');renderPlanner();updateFab()};
 if($('recalc'))$('recalc').onclick=function(){generate(read());renderPlanner()};
 if($('clearSched'))$('clearSched').onclick=function(){if(confirm('Reset your viewing schedule?')){S=null;save();renderPlanner();updateFab()}};
 b.querySelectorAll('.u [data-u]').forEach(function(x){x.onclick=function(){var id=x.dataset.u,base=id.split('#')[0];if(isDone(id))delete prog[id];else prog[id]='watched';if(BY[base])syncSeason(BY[base]);save();renderPlanner();if(location.hash===''||location.hash==='#/')renderList()}})}
function fmtDate(s){var d=new Date(s+'T00:00:00');return d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})}
function unitList(us){var dm=doneMap();return '<ul class="ul">'+us.map(function(u){var dn=dm[u.id]||dm[u.base];return '<li class="u'+(dn?' done':'')+'"><button data-u="'+u.id+'" aria-pressed="'+!!dn+'"></button><span>'+esc(u.title)+(u.ep?' <small>E'+u.ep+'/'+u.eps+'</small>':'')+'</span><small>'+rt(u.mins)+'</small></li>'}).join('')+'</ul>'}
function updateFab(){$('fab').textContent=S&&S.result?'📅 View Schedule':'📅 Create Schedule'}
/* ---------- routing ---------- */
function route(){var h=location.hash.replace(/^#\/?/,''),parts=h.split('/');$('menu').hidden=true;
 if(parts[0]==='title'){if(!$('view').innerHTML)renderList();detail(parts[1]);return}
 $('modal').hidden=true;
 if(PAGES[parts[0]]){$('view').innerHTML='<section class="page">'+PAGES[parts[0]]()+'</section>';bindPage(parts[0]);window.scrollTo(0,0)}else renderList()}
function rerender(){save();var y=window.scrollY;renderList();window.scrollTo(0,y)}
$('menuBtn').onclick=function(){$('menu').hidden=!$('menu').hidden};
$('modalClose').onclick=function(){history.length>1&&/title/.test(location.hash)?history.back():(location.hash='#/')};
$('modal').onclick=function(e){if(e.target===$('modal'))$('modalClose').onclick()};
$('fab').onclick=openPlanner;$('drawerClose').onclick=function(){$('drawer').hidden=true;route()};
window.addEventListener('hashchange',route);
if(load(K.seen,null)!==VERSION&&Object.keys(prog).length){var n=$('whatsnew');n.hidden=false;n.innerHTML='<b>What\'s new in v'+VERSION+':</b> viewing planner, guided paths and title details. <a href="#/whatsnew">See all changes</a> <button id="wnx">Dismiss</button>';$('wnx').onclick=function(){n.hidden=true;localStorage.setItem(K.seen,JSON.stringify(VERSION))}}else localStorage.setItem(K.seen,JSON.stringify(VERSION));
window.MCUApp={setStatus:setStatus,generate:generate,openPlanner:openPlanner};
updateFab();route();})();
