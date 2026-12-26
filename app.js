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
let data={pay:15425,help:{'2026-12':7000},entries:[5,8,11,14,15,17,21,22,23,24].map((d,i)=>({id:i+1,date:'2026-12-'+String(d).padStart(2,'0'),amt:d===15?600:d===21?700:500,from:'dad'}))};
let view='day', editing=null, who='dad', armed, muted=false, ac, undoFn, timer;
try{data=JSON.parse(localStorage.getItem(KEY))||data;muted=localStorage.getItem('hulog-mute')==='1'}catch(e){}
// Older records kept Mom's help as a setting. Turn it into normal entries.
function migrate(){
 data.entries.forEach(e=>e.from??='dad');
 Object.entries(data.help||{}).forEach(([m,amt],i)=>{if(amt)data.entries.push({id:Date.now()+i,date:m+'-01',amt,from:'mom',note:'Check the amount and date'})});
 delete data.help;delete data.goal;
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
 for(let i=0;i<13;i++){const {by}=due(2026,11+i);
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
const month=()=>$('month').value||iso(new Date()).slice(0,7);
function setWho(w){who=w;document.querySelectorAll('[data-who]').forEach(b=>{b.classList.toggle('on',b.dataset.who===w);b.setAttribute('aria-pressed',b.dataset.who===w)});$('quick').hidden=w!=='dad'}
function resetForm(){editing=null;$('amt').value='';$('date').value=iso(new Date());$('savebtn').textContent='Add money';$('cancel').hidden=true;setWho('dad')}
function render(){
 const m=month(), list=data.entries.filter(e=>e.date.startsWith(m)).sort((a,b)=>b.date.localeCompare(a.date));
 const mom=sum(list.filter(e=>e.from==='mom')), dad=sum(list.filter(e=>e.from==='dad')), goal=Math.max(data.pay-mom,0), left=Math.max(goal-dad,0);
 $('left').textContent=peso(left);$('fill').style.width=Math.min((mom+dad)/(data.pay||1)*100,100)+'%';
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
  [[PEN,'Edit',()=>{editing=e.id;setWho(e.from);$('date').value=e.date;$('amt').value=e.amt;$('savebtn').textContent='Save changes';$('cancel').hidden=false;$('add').scrollIntoView({behavior:'smooth'})}],
   [TRASH,'Delete',()=>{data.entries=data.entries.filter(x=>x.id!==e.id);resetForm();save();render();tone(330,220);toast(`Deleted ${peso(e.amt)}.`,()=>data.entries.push(e))}]]
   .forEach(([p,label,fn])=>{const b=document.createElement('button');b.className='ic '+label;b.innerHTML=icon(p);b.title=label;b.setAttribute('aria-label',`${label} ${peso(e.amt)} on ${e.date}`);b.onclick=fn;li.append(b)});
  return li}));
 if(!list.length)$('list').textContent='No money added this month yet.';
 const trips=data.entries.filter(e=>e.from==='dad'), groups={};
 (view==='month'?trips:trips.filter(e=>e.date.startsWith(m))).forEach(e=>{const k=view==='day'?e.date:view==='week'?monday(e.date):e.date.slice(0,7);groups[k]=(groups[k]||0)+e.amt});
 const max=Math.max(1,...Object.values(groups));
 $('chart').innerHTML=Object.keys(groups).sort().map(k=>{const label=new Date((view==='month'?k+'-01':k)+'T00:00').toLocaleDateString('en-PH',view==='month'?{month:'short',year:'2-digit'}:{month:'short',day:'numeric'});
  return `<div class="row"><span>${label}</span><span><div style="width:${groups[k]/max*100}%"></div></span><b>${peso(groups[k])}</b></div>`}).join('')||'No trips yet.';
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
$('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.download=`hulog-backup-${iso(new Date())}.json`;a.click()};
$('import').onchange=async ev=>{try{const d=JSON.parse(await ev.target.files[0].text());if(!Array.isArray(d.entries))throw 0;const old=data;data=d;migrate();save();render();$('settings').close();toast('Backup restored.',()=>data=old)}catch(e){toast('That file is not a Hulog backup.')}};
const today=new Date(), day=Math.floor((today-today.getTimezoneOffset()*6e4)/864e5);
$('verse').textContent=VERSES[day%VERSES.length][0];$('ref').textContent=VERSES[day%VERSES.length][1];
$('hello').textContent=today.toLocaleDateString('en-PH',{weekday:'long',month:'long',day:'numeric'});
try{if(localStorage.getItem('hulog-seen')===iso(today))$('welcome').hidden=true}catch(e){}
$('start').onclick=()=>{$('welcome').hidden=true;tone(587,880);try{localStorage.setItem('hulog-seen',iso(today))}catch(e){}};
$('month').value=iso(today).slice(0,7);$('date').max=iso(today);$('sound').checked=!muted;
migrate();save();resetForm();render();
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
 line('Monthly payment',P(data.pay));line('From Mom',P(mom));line('Goal for Dad',P(goal));line('Dad added',P(dad));line('Still needed',P(Math.max(goal-dad,0)),true);
 y+=5;line('Money added','Amount',true);
 list.forEach(e=>line(`${e.date}   ${e.from==='mom'?'Mom':'Dad'}${e.note?'   ('+e.note+')':''}`,P(e.amt)));
 const weeks={};list.filter(e=>e.from==='dad').forEach(e=>weeks[monday(e.date)]=(weeks[monday(e.date)]||0)+e.amt);
 y+=5;line('Dad’s weekly totals (week starting)','',true);Object.entries(weeks).forEach(([k,v])=>line(k,P(v)));
 const filename=`hulog-report-${m}.pdf`;
 try{downloads?await downloads.save({filename,data:doc.output('blob')}):doc.save(filename);tone(660,880)}catch(e){toast('The PDF was not saved. Tap the button to try again.')}
};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
