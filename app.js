const $=id=>document.getElementById(id), KEY='hulog-v2';
// World English Bible, British Edition (public domain)
const VERSES=[
['The LORD will keep your going out and your coming in, from this time forward, and forever more.','Psalm 121:8'],
['In all your ways acknowledge him, and he will make your paths straight.','Proverbs 3:6'],
['A man’s heart plans his course, but the LORD directs his steps.','Proverbs 16:9'],
['Haven’t I commanded you? Be strong and courageous. Don’t be afraid. Don’t be dismayed, for the LORD your God is with you wherever you go.','Joshua 1:9'],
['Your word is a lamp to my feet, and a light for my path.','Psalm 119:105'],
['Let’s not be weary in doing good, for we will reap in due season, if we don’t give up.','Galatians 6:9'],
['Come to me, all you who labour and are heavily burdened, and I will give you rest.','Matthew 11:28']];
const iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const peso=n=>'₱'+n.toLocaleString('en-PH'), sum=a=>a.reduce((t,e)=>t+e.amt,0);
let data={pay:15425,help:{'2026-12':8000},entries:[5,8,11,14,15,17,21,22,23,24].map((d,i)=>({id:i+1,date:'2026-12-'+String(d).padStart(2,'0'),amt:d===15?600:d===21?700:500,from:'dad'}))};
let view='day', editing=null, who='dad', armed, muted=false, ac, undoFn, timer;
try{data=JSON.parse(localStorage.getItem(KEY))||data;muted=localStorage.getItem('hulog-mute')==='1'}catch(e){}
// Older records kept Mom's help as a setting. Turn it into normal entries.
function migrate(){
 data.entries.forEach(e=>e.from??='dad');
 Object.entries(data.help||{}).forEach(([m,amt],i)=>{if(amt)data.entries.push({id:Date.now()+i,date:m+'-01',amt,from:'mom',note:'Check the amount and date'})});
 delete data.help;delete data.goal;
}
// The ₱960 unused from November belongs in November, not December
function moveCarry(){
 const old=data.entries.find(e=>e.from==='dad'&&e.date==='2026-12-01'&&e.amt===960&&e.note==='Carried over from last month');
 if(old){old.date='2026-11-30';old.note='Carried over'}
 else if(!data.nov960&&!data.entries.some(e=>e.from==='dad'&&e.date==='2026-11-30'&&e.amt===960))data.entries.push({id:11,date:'2026-11-30',amt:960,from:'dad',note:'Carried over'});
 data.nov960=true;
}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(data))}catch(e){toast('Could not save on this device.')}};
function tone(...notes){
 if(muted)return;
 try{ac??=new (window.AudioContext||window.webkitAudioContext)();ac.resume();
  notes.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.09;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.18);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.2)})}catch(e){}
}
function party(){for(let i=0;i<40;i++){const c=document.createElement('i');c.className='confetti';c.style.cssText=`left:${Math.random()*100}vw;background:${['#ffcb2f','#123a7a','#d9453b'][i%3]};animation-delay:${Math.random()/2}s`;document.body.append(c);setTimeout(()=>c.remove(),2500)}}
// Proclamation 1427 (2027), plus the last two holidays of 2026. Eid dates are proclaimed later.
const HOL={'2026-12-30':'Rizal Day','2026-12-31':'Last Day of the Year','2027-01-01':'New Year’s Day','2027-02-06':'Chinese New Year','2027-03-25':'Maundy Thursday','2027-03-26':'Good Friday','2027-03-27':'Black Saturday','2027-04-09':'Araw ng Kagitingan','2027-05-01':'Labor Day','2027-06-12':'Independence Day','2027-08-21':'Ninoy Aquino Day','2027-08-30':'National Heroes Day','2027-11-01':'All Saints’ Day','2027-11-02':'All Souls’ Day','2027-11-30':'Bonifacio Day','2027-12-08':'Immaculate Conception','2027-12-24':'Christmas Eve','2027-12-25':'Christmas Day','2027-12-30':'Rizal Day','2027-12-31':'Last Day of the Year'};
const nice=d=>d.toLocaleDateString('en-PH',{weekday:'short',month:'short',day:'numeric'});
function due(y,m){ // m is 0 to 11
 const end=new Date(y,m+1,0), by=new Date(end), why=[];
 while(HOL[iso(by)]||by.getDay()%6===0){why.push(`${nice(by)} is ${HOL[iso(by)]||'a weekend'}`);by.setDate(by.getDate()-1)}
 return{end,by,why};
}
$('cal').onclick=()=>{
 const stamp=d=>iso(d).replace(/-/g,''), ev=[];
 for(let i=0;i<11;i++){const {by}=due(2026,11+i);
  for(const k of[7,3,1,0]){const d=new Date(by);d.setDate(d.getDate()-k);if(iso(d)<iso(new Date()))continue;
   const title=k?`TVS payment: ${k} day${k>1?'s':''} left`:'TVS payment: pay today';
   ev.push(['BEGIN:VEVENT',`UID:hulog-${stamp(by)}-${k}`,`DTSTAMP:${stamp(new Date())}T000000Z`,`DTSTART:${stamp(d)}T090000`,'DURATION:PT30M',`SUMMARY:${title}`,'BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${title}`,'TRIGGER:PT0M','END:VALARM','END:VEVENT'].join('\r\n'))}}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Hulog//EN',...ev,'END:VCALENDAR'].join('\r\n')],{type:'text/calendar'}));a.download='hulog-reminders.ics';a.click();
};

function toast(msg,undo){undoFn=undo;$('msg').textContent=msg;$('undo').hidden=!undo;$('toast').className='show';clearTimeout(timer);timer=setTimeout(()=>$('toast').className='',7000)}
$('undo').onclick=()=>{if(!undoFn)return;undoFn();undoFn=null;save();render();toast('Undone.')};
const icon=p=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const PEN='M4 20h4L19 9l-4-4L4 16zM13 7l4 4', TRASH='M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5';
const monday=s=>{const d=new Date(s+'T00:00');d.setDate(d.getDate()-(d.getDay()+6)%7);return iso(d)};
const thisMonth=()=>{const m=iso(new Date()).slice(0,7);return m<'2026-11'?'2026-11':m>'2027-10'?'2027-10':m};
const month=()=>$('month').value||thisMonth();
function setWho(w){who=w;document.querySelectorAll('[data-who]').forEach(b=>{b.classList.toggle('on',b.dataset.who===w);b.setAttribute('aria-pressed',b.dataset.who===w)});$('quick').hidden=w!=='dad'}
function resetForm(){editing=null;$('amt').value='';$('date').value=iso(new Date());$('savebtn').textContent='Add money';$('cancel').hidden=true;setWho('dad')}
// Money above a month's payment moves on to the next month
function carried(m){let c=0;for(let d=new Date(2026,11,1);iso(d).slice(0,7)<m;d.setMonth(d.getMonth()+1)){const k=iso(d).slice(0,7);c=Math.max(c+sum(data.entries.filter(e=>e.date.startsWith(k)))-data.pay,0)}return c}
function render(){
 const m=month(), list=data.entries.filter(e=>e.date.startsWith(m)).sort((a,b)=>b.date.localeCompare(a.date));
 const mom=sum(list.filter(e=>e.from==='mom')), dad=sum(list.filter(e=>e.from==='dad')), goal=Math.max(data.pay-mom,0), carry=carried(m), extra=Math.max(mom+dad+carry-data.pay,0), left=data.paid?.[m]?0:Math.max(goal-dad-carry,0);
 $('left').textContent=peso(left);$('fill').style.width=(data.paid?.[m]?100:Math.min((mom+dad+carry)/(data.pay||1)*100,100))+'%';
 $('mpay').textContent=peso(data.pay);$('mmom').textContent=peso(mom);$('mgoal').textContent=peso(goal);$('mdad').textContent=peso(dad);
 const t=new Date(iso(new Date())+'T00:00'), current=m===iso(t).slice(0,7), d=due(+m.slice(0,4),+m.slice(5)-1);
 const n=Math.round((d.by-t)/864e5), paid=data.paid?.[m];
 $('duetext').textContent=paid?'Paid. Salamat!':!current?`Due ${nice(d.end)}.`:n>0?`Pay by ${nice(d.by)}, ${n} day${n>1?'s':''} from now${left?`, about ${peso(Math.ceil(left/(n+1)))} a day`:''}.`:n===0?'Pay today!':'The safe pay day has passed. Ask the dealer now.';
 $('why').textContent=paid?'':[...d.why,`Late payment is ${peso(data.late||15625)}`].join('. ')+'.';
 $('plate').classList.toggle('urgent',current&&!paid&&n<=7);
 $('paid').hidden=!(paid||left===0||(current&&n<=7));$('paid').textContent=paid?'Undo paid':'Mark as paid';
 $('paid').onclick=()=>{(data.paid??={})[m]=!paid;save();render();tone(660,880)};
 $('list').replaceChildren(...list.map(e=>{const li=document.createElement('li'),s=document.createElement('span'),amt=document.createElement('b');
  s.textContent=`${e.from==='mom'?'Mom':'Dad'}, ${nice(new Date(e.date+'T00:00'))}`;if(e.note){const x=document.createElement('small');x.textContent=e.note;s.append(x)}
  amt.textContent=peso(e.amt);li.append(s,amt);
  [[PEN,'Edit',()=>{editing=e.id;setWho(e.from);$('date').value=e.date;$('amt').value=e.amt;$('savebtn').textContent='Save changes';$('cancel').hidden=false;$('warn').textContent='';$('addbox').showModal()}],
   [TRASH,'Delete',()=>{data.entries=data.entries.filter(x=>x.id!==e.id);resetForm();save();render();tone(330,220);toast(`Deleted ${peso(e.amt)}.`,()=>data.entries.push(e))}]]
   .forEach(([p,label,fn])=>{const b=document.createElement('button');b.className='ic '+label;b.innerHTML=icon(p);b.title=label;b.setAttribute('aria-label',`${label} ${peso(e.amt)} on ${e.date}`);b.onclick=fn;li.append(b)});
  return li}));
 if(!list.length)$('list').textContent='No money added this month yet.';
 const own=data.entries, short=d=>new Date(d+'T00:00').toLocaleDateString('en-PH',{month:'short',day:'numeric'});
 const key=d=>view==='day'?d:view==='week'?monday(d):d.slice(0,7), g=new Map(), at=k=>g.get(k)||g.set(k,{dad:0,mom:0,days:new Set()}).get(k);
 const last=m===iso(t).slice(0,7)?t:new Date(+m.slice(0,4),+m.slice(5),0);
 for(let d=view==='month'?new Date(2026,10,1):new Date(m+'-01T00:00');d<=(view==='month'?t:last);d.setDate(d.getDate()+1))at(key(iso(d)));
 own.forEach(e=>{if(view!=='month'&&!e.date.startsWith(m))return;const o=at(key(e.date));o[e.from]+=e.amt;if(e.from==='dad')o.days.add(e.date)});
 const keys=[...g.keys()].sort(), vals=keys.map(k=>g.get(k).dad), total=vals.reduce((a,b)=>a+b,0), trips=keys.reduce((a,k)=>a+g.get(k).days.size,0);
 const name=k=>view==='month'?new Date(k+'-01T00:00').toLocaleDateString('en-PH',{month:'short',year:'numeric'}):view==='week'?'Week of '+short(k):short(k);
 const unit=Math.max(...vals)>4000?2000:Math.max(...vals)>1000?500:200, top=Math.ceil((Math.max(1,...vals)*1.15)/unit)*unit;
 const box0=$('chart').clientWidth||340, W=view==='day'?Math.max(box0,keys.length*34):box0, X=i=>keys.length<2?(W+40)/2:52+i*(W-80)/(keys.length-1), Y=v=>170-v/top*145;
 const avg=trips?Math.round(total/trips):0, pts=keys.map((k,i)=>X(i)+','+Y(vals[i])).join(' ');
 let grid='';for(let v=0;v<=top;v+=unit)grid+=`<path class="grid" d="M44 ${Y(v)}H${W-10}"/><text class="y" x="40" y="${Y(v)+3}">₱${v.toLocaleString()}</text>`;
 $('chart').innerHTML=`<div class="stats"><div>Dad earned<b>${peso(total)}</b></div><div>Per earning day<b>${peso(avg)}</b></div><div>Earning days<b>${trips}</b></div></div>
 <div class="ecg"><svg class="pro" width="${W}" height="200" viewBox="0 0 ${W} 200" role="img" aria-label="Dad’s earnings chart">${grid}<polygon points="${X(0)},170 ${pts} ${X(keys.length-1)},170"/><polyline points="${pts}"/>`+
  keys.map((k,i)=>`<circle cx="${X(i)}" cy="${Y(vals[i])}" r="${vals[i]?4:2}" data-i="${i}"/>`+(vals[i]?`<text class="val" x="${X(i)}" y="${Y(vals[i])-9}">${vals[i].toLocaleString()}</text>`:'')+`<text x="${X(i)}" y="188">${view==='day'?+k.slice(8):view==='week'?short(k):name(k).slice(0,3)}</text>`).join('')+
 `</svg></div><p id="pick">Tap a point for details.</p><table><tr><th>${view==='day'?'Date':view==='week'?'Week':'Month'}</th><th>Dad</th><th>Mom</th><th>Change</th></tr>`+
  keys.map((k,i)=>({k,o:g.get(k),c:i?vals[i]-vals[i-1]:0})).filter(r=>r.o.dad||r.o.mom).reverse().map(r=>`<tr><td>${name(r.k)}</td><td>${peso(r.o.dad)}</td><td>${r.o.mom?peso(r.o.mom):'-'}</td><td class="${r.c<0?'mom':'up'}">${r.c?(r.c>0?'▲ ':'▼ ')+Math.abs(r.c).toLocaleString():'-'}</td></tr>`).join('')+'</table>';
 $('chart').querySelectorAll('circle').forEach(c=>c.onclick=()=>{const k=keys[c.dataset.i],o=g.get(k);$('pick').textContent=`${name(k)}: Dad ${peso(o.dad)} over ${o.days.size} day${o.days.size===1?'':'s'}, Mom ${peso(o.mom)}.`;tone(700)});
 const box=$('chart').querySelector('.ecg');box.scrollLeft=box.scrollWidth;
 box.onpointerdown=ev=>{if(ev.pointerType!=='mouse'||ev.target.tagName==='circle')return;const x=ev.clientX,left=box.scrollLeft;box.setPointerCapture(ev.pointerId);box.onpointermove=v=>box.scrollLeft=left-(v.clientX-x);box.onpointerup=()=>box.onpointermove=null};
 const count=Object.values(data.paid).filter(Boolean).length;
 $('contract').textContent=`Contract: ${count} of 12 months paid. Paid so far with the ₱50,000 down payment: ${peso(50000+count*data.pay)}.`+(carry?` Carried into this month: ${peso(carry)}.`:'')+(extra?` Extra for next month: ${peso(extra)}.`:'');
 $('pay').value=data.pay;$('late').value=data.late||15625;
}
$('add').onsubmit=ev=>{
 ev.preventDefault();const amt=+$('amt').value,date=$('date').value,key=who+date+amt;
 if(!editing&&armed!==key&&(data.entries.some(e=>e.from===who&&e.date===date&&e.amt===amt)||(who==='dad'&&amt>3000))){armed=key;tone(200,200);toast('Please check this amount and date. Tap Add money again to save it.');return}
 armed=null;$('month').value=date.slice(0,7);
 let e=data.entries.find(x=>x.id===editing),undo;
 if(e){const old={...e};Object.assign(e,{date,amt,from:who});delete e.note;undo=()=>Object.assign(e,old)}
 else{e={id:Date.now(),date,amt,from:who};data.entries.push(e);undo=()=>data.entries=data.entries.filter(x=>x.id!==e.id)}
 resetForm();save();render();
 const done=$('left').textContent===peso(0);done?tone(523,659,784,1047):tone(660,880);if(done)party();
 toast(`Saved ${peso(amt)}. Still needed: ${$('left').textContent}.`,undo);
};
$('cancel').onclick=resetForm;
document.querySelectorAll('[data-who]').forEach(b=>b.onclick=()=>{setWho(b.dataset.who);tone(700)});
document.querySelectorAll('[data-amt]').forEach(b=>b.onclick=()=>{$('amt').value=b.dataset.amt;tone(700)});
document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{view=b.dataset.v;document.querySelectorAll('[data-v]').forEach(x=>x.classList.toggle('on',x===b));tone(587);render()});
$('gear').onclick=()=>{$('settings').showModal();tone(700)};
$('sound').onchange=()=>{muted=!$('sound').checked;try{localStorage.setItem('hulog-mute',muted?'1':'0')}catch(e){}tone(660)};
$('pay').onchange=()=>{data.pay=+$('pay').value;save();render()};
$('late').onchange=()=>{data.late=+$('late').value;save();render()};
$('month').onchange=()=>{resetForm();render()};
$('export').onclick=()=>{data.backupAt=Date.now();save();render();const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.download=`hulog-backup-${iso(new Date())}.json`;a.click()};
$('import').onchange=async ev=>{try{const d=JSON.parse(await ev.target.files[0].text());if(!Array.isArray(d.entries))throw 0;const old=data;data=d;migrate();data.entries.forEach(e=>{if(e.from==='mom'&&e.amt===7000&&e.note==='Check the amount and date'){e.amt=8000;e.note='Check the date'}});moveCarry();data.paid??={};data.paid['2026-11']??=true;save();render();$('settings').close();toast('Backup restored.',()=>data=old)}catch(e){toast('That file is not a Hulog backup.')}};
const today=new Date(), day=Math.floor((today-today.getTimezoneOffset()*6e4)/864e5);
$('verse').textContent=VERSES[day%VERSES.length][0];$('ref').textContent=VERSES[day%VERSES.length][1];
$('hello').textContent=today.toLocaleDateString('en-PH',{weekday:'long',month:'long',day:'numeric'});
try{if(localStorage.getItem('hulog-seen')===iso(today))$('welcome').hidden=true}catch(e){}
$('start').onclick=()=>{$('welcome').hidden=true;tone(587,880);try{localStorage.setItem('hulog-seen',iso(today))}catch(e){}};
$('month').value=thisMonth();$('date').min='2026-11-01';$('date').max=iso(today);$('sound').checked=!muted;
migrate();data.entries.forEach(e=>{if(e.from==='mom'&&e.amt===7000&&e.note==='Check the amount and date'){e.amt=8000;e.note='Check the date'}});moveCarry();data.paid??={};data.paid['2026-11']??=true;save();resetForm();render();
let downloads=null;
window.claude?.use?.('downloads').then(d=>downloads=d);
$('report').onclick=async()=>{
 if(!window.jspdf){toast('The PDF tool did not load. Connect to the internet and reopen the app.');return}
 const m=month(), list=data.entries.filter(e=>e.date.startsWith(m)).sort((a,b)=>a.date.localeCompare(b.date));
 const mom=sum(list.filter(e=>e.from==='mom')), dad=sum(list.filter(e=>e.from==='dad')), goal=Math.max(data.pay-mom,0);
 const doc=new window.jspdf.jsPDF(), P=n=>'PHP '+n.toLocaleString('en-PH'); // built-in PDF fonts have no peso sign
 let y=18;
 const line=(a,b='',bold=false)=>{if(y>280){doc.addPage();y=18}doc.setFont('helvetica',bold?'bold':'normal');doc.text(a,14,y);doc.text(b,196,y,{align:'right'});y+=7};
 doc.setFontSize(18);line(`TVS King payment report: ${new Date(m+'-01T00:00').toLocaleDateString('en-PH',{month:'long',year:'numeric'})}`,'',true);
 doc.setFontSize(11);line(`Made on ${iso(new Date())}. ${data.paid?.[m]?'Marked as paid.':'Not yet marked as paid.'}`);y+=4;
 line('Monthly payment',P(data.pay));line('From Mom',P(mom));line('Goal for Dad',P(goal));line('Dad added',P(dad));line('Carried over',P(carried(m)));line('Still needed',P(data.paid?.[m]?0:Math.max(goal-dad-carried(m),0)),true);
 y+=5;line('Money added','Amount',true);
 list.forEach(e=>line(`${e.date}   ${e.from==='mom'?'Mom':'Dad'}${e.note?'   ('+e.note+')':''}`,P(e.amt)));
 const weeks={};list.filter(e=>e.from==='dad').forEach(e=>weeks[monday(e.date)]=(weeks[monday(e.date)]||0)+e.amt);
 y+=5;line('Dad’s weekly totals (week starting)','',true);Object.entries(weeks).forEach(([k,v])=>line(k,P(v)));
 const filename=`hulog-report-${m}.pdf`;
 try{downloads?await downloads.save({filename,data:doc.output('blob')}):doc.save(filename);tone(660,880)}catch(e){toast('The PDF was not saved. Tap the button to try again.')}
};
// Visual dashboard and floating menu
function go(p){document.querySelectorAll('.page').forEach(x=>x.hidden=x.dataset.page!==p);document.querySelectorAll('[data-go]').forEach(x=>x.classList.toggle('on',x.dataset.go===p));render();scrollTo(0,0)}
function visual(){
 const m=month(), es=data.entries.filter(e=>e.date.startsWith(m)), paid=data.paid?.[m];
 const part=w=>sum(es.filter(e=>e.from===w))/(data.pay||1)*100, pm=Math.min(part('mom'),100), pd=Math.min(part('dad')+carried(m)/(data.pay||1)*100,100-pm);
 $('rmom').style.strokeDasharray=`${paid?100:pm} 100`;$('rdad').style.strokeDasharray=`${paid?0:pd} 100`;$('rdad').style.strokeDashoffset=-pm;
 $('rmom').style.stroke=paid?'#16794a':'';
 $('pct').textContent=paid?'Paid ✓':Math.floor(pm+pd)+'% saved';
 const t=new Date(iso(new Date())+'T00:00'), d=due(+m.slice(0,4),+m.slice(5)-1), n=Math.round((d.by-t)/864e5);
 $('dleft').textContent=paid?'✓':n<0?'!':n;$('dlabel').textContent=paid?'month paid':n<0?'pay day passed':n===0?'pay today':n===1?'day to pay':'days to pay';
 const left=+$('left').textContent.replace(/[^\d.]/g,'');
 $('perday').textContent=paid||!left?'₱0':n<0?'-':peso(Math.ceil(left/(n+1)));
 $('strip').replaceChildren(...[6,5,4,3,2,1,0].map(k=>{const x=new Date(d.end);x.setDate(x.getDate()-k);const c=document.createElement('div'),key=iso(x);
  c.className=[HOL[key]?'hol':'',key===iso(d.by)?'pay':'',key===iso(t)?'now':''].join(' ');c.title=HOL[key]||(key===iso(d.by)?'Pay day':'');
  c.innerHTML=`<small>${x.toLocaleDateString('en-PH',{weekday:'short'})}</small><b>${x.getDate()}</b>`;return c}));
 let done=0;
 $('months').replaceChildren(...[...$('month').options].map((o,i)=>{const b=document.createElement('button'),ok=data.paid?.[o.value];if(ok)done++;
  b.type='button';b.className=(ok?'ok ':'')+(o.value===m?'cur':'');b.innerHTML=`<b>${ok?'✓':i+1}</b><small>${o.text.slice(0,3)}</small>`;b.setAttribute('aria-label',`${o.text}, ${ok?'paid':'not paid'}`);
  b.onclick=()=>{$('month').value=o.value;resetForm();render();tone(700)};return b}));
 $('count').textContent=`${done} of 12 paid`;
 const btn=$('paid'), label=paid?'Undo paid':'Mark as paid', idle=()=>{taps=0;btn.textContent=label};
 btn.disabled=false;btn.className=paid?'quiet':'';idle();clearTimeout(tapTimer);
 btn.onclick=()=>{
  clearTimeout(tapTimer);
  if(!paid&&++taps<3){tone(400+taps*150);btn.textContent=`${label}  ${taps}/3`;tapTimer=setTimeout(idle,3000);return}
  const finish=()=>{(data.paid??={})[m]=!paid;save();render();toast(paid?'Marked as not paid.':'Marked as paid.',()=>data.paid[m]=!!paid)};
  taps=0;if(paid){tone(520,390);return finish()}
  btn.disabled=true;btn.textContent='Paid ✓';btn.className='done';tone(523,659,784,1047);party();setTimeout(finish,1600);
 };
}
let taps=0, tapTimer;
const draw=render;render=()=>{draw();visual()};
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{go(b.dataset.go);tone(587)});
$('fab').onclick=()=>{resetForm();$('warn').textContent='';$('addbox').showModal();tone(700)};
const submit=$('add').onsubmit;
$('add').onsubmit=ev=>{submit(ev);if(armed)$('warn').textContent='Please check the amount and date, then tap again to save.';else{$('addbox').close();$('warn').textContent=''}};
$('cancel').onclick=()=>{resetForm();$('addbox').close()};
const oldReset=resetForm;resetForm=()=>{oldReset();$('cancel').hidden=false};
// December 28 and 29 money, and the December payment made on the 29th
if(!data.dec29){[[28,1000],[29,500]].forEach(([d,amt])=>{const date='2026-12-'+d;if(!data.entries.some(e=>e.from==='dad'&&e.date===date&&e.amt===amt))data.entries.push({id:200+d,date,amt,from:'dad'})});(data.paid??={})['2026-12']=true;data.dec29=true;save()}
// Dad gets home at midnight, so a morning entry is dated yesterday
const plainReset=resetForm;resetForm=()=>{plainReset();const d=new Date();if(d.getHours()<12){d.setDate(d.getDate()-1);$('date').value=iso(d);$('savebtn').textContent='Add money for yesterday'}};
// Show extra or carried money on Home, and open the next month once this one is paid
const extraBox=document.createElement('button');extraBox.type='button';extraBox.id='extra';$('paid').before(extraBox);
const nextOption=m=>{const o=[...$('month').options],i=o.findIndex(x=>x.value===m);return o[i+1]};
const drawVisual=visual;visual=()=>{drawVisual();
 const m=month(), inMonth=sum(data.entries.filter(e=>e.date.startsWith(m))), c=carried(m), extra=Math.max(inMonth+c-data.pay,0), next=nextOption(m);
 if(data.paid?.[m])$('rmom').style.strokeDasharray='none';
 extraBox.hidden=!(extra||c);
 extraBox.textContent=extra&&next?`+${peso(extra)} extra → ${next.text}`:extra?`+${peso(extra)} extra`:`Includes ${peso(c)} carried over`;
 extraBox.onclick=extra&&next?()=>{$('month').value=next.value;resetForm();render();tone(660,880)}:null;
};
resetForm();go('home');
if(data.paid?.[thisMonth()]&&nextOption(thisMonth())){$('month').value=nextOption(thisMonth()).value;render()}

if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');

// Home reminds you when there is no backup from the last 7 days
const drawAll=render;render=()=>{drawAll();
 const days=data.backupAt?Math.floor((Date.now()-data.backupAt)/864e5):null;
 $('bk').hidden=days!==null&&days<=7;
 $('bk').firstChild.textContent=days===null?'No backup yet ':`Last backup: ${days} days ago `;
};
$('bk').onclick=()=>$('export').click();
render();
