/* MCU Tracker schedule generator. Pure functions: also loaded by node tests. */
(function(root){'use strict';
var TOL=10;
function ymd(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function addDays(d,n){var x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()+n);return x}
function baseId(u){return String(u).split('#')[0]}
/* Split titles into watchable units: a film is one unit, a TV season one unit per episode. */
function units(items,done){var out=[];items.forEach(function(t){if(!t.runtime)return;
 if(t.type==='tv'&&t.eps>1){var per=Math.round(t.runtime/t.eps);for(var e=1;e<=t.eps;e++){var id=t.id+'#'+e;if(done[id]||done[t.id])continue;out.push({id:id,base:t.id,title:t.title,ep:e,eps:t.eps,mins:per,date:t.date,prereqs:t.prereqs||[],type:'tv'})}}
 else if(!done[t.id])out.push({id:t.id,base:t.id,title:t.title,ep:null,eps:null,mins:t.runtime,date:t.date,prereqs:t.prereqs||[],type:t.type})});return out}
function dayBudget(cfg,d){var w=d.getDay();return cfg.mode==='items'?{items:cfg.items[w]||0,mins:Infinity}:{items:Infinity,mins:cfg.mins[w]||0}}
/* opts: items (titles in order), cfg {mode:'time'|'items', mins[7], items[7], cutoff 'HH:MM', order, flex, targetDate}, done (id->true), now Date */
function plan(opts){var cfg=opts.cfg,now=opts.now||new Date(),done=opts.done||{};
 var items=opts.items.slice().sort(cfg.order==='release'?function(a,b){return (a.date||'9999')<(b.date||'9999')?-1:(a.date||'9999')>(b.date||'9999')?1:a.story-b.story}:function(a,b){return a.story-b.story});
 var U=units(items,done),inPlan={};U.forEach(function(u){inPlan[u.base]=1});
 var hasCap=[0,1,2,3,4,5,6].some(function(w){return cfg.mode==='items'?cfg.items[w]>0:cfg.mins[w]>0});
 if(!U.length||!hasCap)return {days:[],finish:null,complete:!U.length,error:!U.length?'empty':'nocapacity'};
 var hm=(cfg.cutoff||'23:59').split(':'),cut=new Date(now.getFullYear(),now.getMonth(),now.getDate(),+hm[0],+hm[1]);
 var day=now<cut?addDays(now,0):addDays(now,1),placed={},left=U.length,days=[],guard=0,idx=0;
 function released(u,d){return !u.date||u.date<=ymd(d)}
 function ready(u){if(u.ep>1&&!placed[u.base+'#'+(u.ep-1)])return false;return u.prereqs.every(function(p){return !inPlan[p]||placed[p]||placed[p+'#done']})}
 function mark(u){placed[u.id]=1;if(!u.ep||u.ep===u.eps)placed[u.base+'#done']=1;if(!u.ep||u.ep===u.eps)placed[u.base]=1;left--}
 while(left>0&&guard++<3650){var b=dayBudget(cfg,day),used=0,list=[];
  if(b.items>0&&b.mins>0){
   if(!cfg.flex){while(idx<U.length&&list.length<b.items){var u=U[idx];if(!released(u,day))break;
     if(list.length&&used+u.mins>b.mins+TOL)break;list.push(u);used+=u.mins;mark(u);idx++}}
   else{for(;;){if(list.length>=b.items)break;var pick=null,first=null;
     for(var i=0;i<U.length;i++){var c=U[i];if(placed[c.id]||!released(c,day)||!ready(c))continue;if(!first)first=c;if(used+c.mins<=b.mins+TOL){pick=c;break}}
     if(!pick&&!list.length&&first)pick=first;
     if(!pick)break;list.push(pick);used+=pick.mins;mark(pick)}}
  }
  if(list.length)days.push({date:ymd(day),used:used,budget:b.mins===Infinity?null:b.mins,afterTarget:!!(cfg.targetDate&&ymd(day)>cfg.targetDate),units:list.map(function(u){return {id:u.id,base:u.base,title:u.title,ep:u.ep,eps:u.eps,mins:u.mins,type:u.type}})});
  day=addDays(day,1)}
 var finish=days.length?days[days.length-1].date:null;
 return {days:days,finish:finish,complete:left===0,onTrack:!cfg.targetDate||!finish||finish<=cfg.targetDate,totalUnits:U.length,error:left>0?'toolong':null}}
function daysBetween(a,b){return Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/864e5)}
var api={plan:plan,units:units,ymd:ymd,addDays:addDays,daysBetween:daysBetween,baseId:baseId};
if(typeof module!=='undefined')module.exports=api;else root.MCUPlanner=api})(this);
