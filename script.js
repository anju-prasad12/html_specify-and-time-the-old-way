(function(){
  var KEY='lab-time-the-old-way-v1';
  var $=function(s){return document.querySelector(s);};
  var $$=function(s){return [].slice.call(document.querySelectorAll(s));};

  var lanes={
    iti:{eg:'Example task: a weekly consumables summary for your workshop, using a made-up stock sheet.',
      ph:{task:'Weekly consumables summary',input:'Made-up stock sheet and issue slips',output:'Table: item, used, balance',
        good:'Every balance matches the stock sheet',steps:'Add up issue slips\nSubtract from opening count\nType the table\nMark low items',
        rework:'Re-added one column, 4 minutes',checks:'Recounted 3 items',special:'One damaged item'}},
    college:{eg:'Example task: organising your weekly reading notes into a summary table, using practice notes.',
      ph:{task:'Weekly reading notes summary',input:'Practice reading notes from 3 chapters',output:'Table: topic, key point, page',
        good:'Every key point has a page number',steps:'Read through notes\nPick key points\nFind page numbers\nType the table',
        rework:'Fixed two page numbers, 3 minutes',checks:'Matched page numbers to the book',special:'One chapter had no notes'}}
  };

  var data={};
  try{data=JSON.parse(localStorage.getItem(KEY))||{};}catch(e){data={};}
  data.lane=data.lane||'iti'; data.laps=data.laps||[]; data.sort=data.sort||{};

  var savedEl=$('#saved'),st;
  function save(){
    try{localStorage.setItem(KEY,JSON.stringify(data));savedEl.textContent='Saved on this device';}catch(e){savedEl.textContent='Could not save on this device. Download your record before closing.';}
    clearTimeout(st);st=setTimeout(function(){savedEl.textContent='';},2000);
    evidence();
  }

  /* lane */
  function setLane(l){
    data.lane=l;
    $$('[data-lane]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.lane===l);});
    $('#laneEg').textContent=lanes[l].eg;
    $$('[data-ph]').forEach(function(el){el.placeholder='Example: '+lanes[l].ph[el.dataset.ph].replace(/\n/g,', ');
      if(el.tagName==='TEXTAREA'&&el.dataset.ph==='steps')el.placeholder='Example:\n'+lanes[l].ph.steps;});
  }
  $$('[data-lane]').forEach(function(b){b.addEventListener('click',function(){setLane(b.dataset.lane);save();});});

  /* fields */
  var fields=$$('[data-k]');
  fields.forEach(function(el){
    var k=el.dataset.k,v=data[k];
    if(el.type==='checkbox')el.checked=!!v;
    else if(el.type==='radio')el.checked=(v===el.value);
    else if(v!=null)el.value=v;
    el.addEventListener(el.type==='checkbox'||el.type==='radio'?'change':'input',function(){
      if(el.type==='checkbox')data[k]=el.checked;
      else if(el.type==='radio'){if(el.checked)data[k]=el.value;}
      else data[k]=el.value;
      if(k==='steps')buildSort();
      save();
    });
  });
  function setField(k,v){data[k]=v;var el=$('[data-k="'+k+'"]');if(el)el.value=v;}

  /* timer */
  var t0=null,elapsed=data.tElapsed||0,wait=data.tWait||0,w0=null,tick=null,lastLap=data.lastLap||0;
  function fmt(ms){var s=Math.floor(ms/1000),m=Math.floor(s/60);s=s%60;return (m<10?'0':'')+m+':'+(s<10?'0':'')+s;}
  function mins(ms){return String(Math.round(ms/60000));}
  function clock(){return new Date().toTimeString().slice(0,5);}
  function now(){return elapsed+(t0?Date.now()-t0:0);}
  function nowWait(){return wait+(w0?Date.now()-w0:0);}
  function render(){$('#tTotal').textContent=fmt(now());$('#tWait').textContent=fmt(nowWait());}
  var startTimerBtn=$('#startTimerBtn'),waitBtn=$('#waitBtn'),stopBtn=$('#stopBtn'),lapBtn=$('#lapBtn');
  startTimerBtn.addEventListener('click',function(){
    if(t0)return;
    if(!elapsed){setField('start',clock());data.laps=[];lastLap=0;drawLaps();}
    t0=Date.now();tick=setInterval(render,250);
    startTimerBtn.disabled=true;startTimerBtn.textContent='Running';waitBtn.disabled=false;stopBtn.disabled=false;lapBtn.disabled=false;save();
  });
  waitBtn.addEventListener('click',function(){
    if(w0){wait+=Date.now()-w0;w0=null;waitBtn.setAttribute('aria-pressed','false');waitBtn.textContent='I am waiting';}
    else{w0=Date.now();waitBtn.setAttribute('aria-pressed','true');waitBtn.textContent='Back to work';}
    render();
  });
  lapBtn.addEventListener('click',function(){
    var name=$('#lapName').value.trim()||('Step '+(data.laps.length+1));
    var n=now();data.laps.push({name:name,ms:n-lastLap});lastLap=n;data.lastLap=n;
    $('#lapName').value='';$('#lapName').focus();drawLaps();save();
  });
  $('#lapName').addEventListener('keydown',function(e){if(e.key==='Enter'&&!lapBtn.disabled){e.preventDefault();lapBtn.click();}});
  stopBtn.addEventListener('click',function(){
    if(w0){wait+=Date.now()-w0;w0=null;}
    elapsed=now();t0=null;clearInterval(tick);render();
    data.tElapsed=elapsed;data.tWait=wait;
    setField('end',clock());setField('total',mins(elapsed));setField('wait',mins(wait));
    startTimerBtn.disabled=true;startTimerBtn.textContent='Finished';waitBtn.disabled=true;waitBtn.setAttribute('aria-pressed','false');waitBtn.textContent='I am waiting';
    stopBtn.disabled=true;lapBtn.disabled=true;save();
  });
  function drawLaps(){
    var tb=$('#lapTable tbody');tb.innerHTML='';
    data.laps.forEach(function(l,i){var tr=document.createElement('tr');
      tr.innerHTML='<td>'+(i+1)+'</td><td></td><td>'+fmt(l.ms)+'</td>';tr.children[1].textContent=l.name;tb.appendChild(tr);});
    $('#lapTable').hidden=!data.laps.length;
  }
  if(elapsed){startTimerBtn.disabled=true;startTimerBtn.textContent='Finished';}
  render();drawLaps();

  /* sort steps */
  var opts=['AI could help','A person must decide','Ask a senior'];
  function stepList(){return (data.steps||'').split('\n').map(function(s){return s.trim();}).filter(Boolean);}
  function buildSort(){
    var box=$('#sortList'),list=stepList();box.innerHTML='';
    $('#sortEmpty').hidden=!!list.length;
    list.forEach(function(s,i){
      var row=document.createElement('div');row.className='row';
      var p=document.createElement('p');p.textContent=(i+1)+'. '+s;row.appendChild(p);
      var g=document.createElement('div');g.className='chips';g.setAttribute('role','radiogroup');g.setAttribute('aria-label','Sort: '+s);
      opts.forEach(function(o){
        var lb=document.createElement('label'),inp=document.createElement('input');
        inp.type='radio';inp.name='sort'+i;inp.value=o;inp.checked=data.sort[s]===o;
        inp.addEventListener('change',function(){data.sort[s]=o;save();});
        lb.appendChild(inp);lb.appendChild(document.createTextNode(' '+o));g.appendChild(lb);
      });
      row.appendChild(g);box.appendChild(row);
    });
  }
  buildSort();

  /* evidence */
  var ev=[
    {t:'Task card: task, input, output, "good" line and steps',ok:function(){return data.task&&data.input&&data.output&&data.good&&stepList().length;}},
    {t:'Baseline run: one full run by hand, with no AI',ok:function(){return data.end||data.laps.length;}},
    {t:'Timing record: start, end, waiting and rework',ok:function(){return data.start&&data.end&&data.wait!==undefined&&data.wait!==''&&data.rework;}},
    {t:'Output sample: copy, description or photo',ok:function(){return !!data.sample;}},
    {t:'Reflection: all three questions answered',ok:function(){return data.r1&&data.r2&&data.r3;}}
  ];
  function evidence(){
    var ul=$('#evList'),n=0;ul.innerHTML='';
    ev.forEach(function(e){var ok=!!e.ok();if(ok)n++;
      var li=document.createElement('li');li.innerHTML='<span class="st'+(ok?' done':'')+'">'+(ok?'Done':'To do')+'</span><span></span>';
      li.children[1].textContent=e.t;ul.appendChild(li);});
    var tl=$('#evTally');
    if(n===5){tl.textContent='All 5 ready. Download your record and submit it.';tl.className='tally ok';}
    else{tl.textContent=n+' of 5 ready';tl.className='tally';}
  }

  /* download */
  $('#dlBtn').addEventListener('click',function(){
    var L=[],d=data;
    function line(a,b){L.push(a+': '+(b||'-'));}
    L.push('SPECIFY AND TIME THE OLD WAY | AAI-E-MC4-S01-LAB01','Group: '+(d.lane==='iti'?'ITI trade':'College first year'),'Saved: '+new Date().toLocaleString(),'');
    L.push('1. TASK CARD');line('Task',d.task);line('How often',d.freq);line('Input',d.input);line('Output',d.output);line('Good looks like',d.good);
    L.push('Steps:');stepList().forEach(function(s,i){L.push('  '+(i+1)+'. '+s+'  ['+(d.sort[s]||'not sorted')+']');});
    line('Safe-use ticks',['safe1','safe2','safe3','safe4'].filter(function(k){return d[k];}).length+' of 4');L.push('');
    L.push('2-3. BASELINE RUN AND TIMING');line('Start',d.start);line('End',d.end);line('Total minutes',d.total);line('Waiting minutes',d.wait);
    line('Rework',d.rework);line('Checks',d.checks);line('Special cases',d.special);
    if(d.laps.length){L.push('Step times:');d.laps.forEach(function(l,i){L.push('  '+(i+1)+'. '+l.name+' - '+fmt(l.ms));});}
    L.push('');L.push('4. OUTPUT SAMPLE AND CHECK');line('Sample',d.sample);line('Met the standard?',d.quality);L.push('');
    L.push('5. REFLECTION');line('Longest step',d.r1);line('Likely or costly mistake',d.r2);line('Where to check',d.r3);
    var blob=new Blob([L.join('\n')],{type:'text/plain'}),a=document.createElement('a');
    a.href=URL.createObjectURL(blob);a.download='lab01-baseline-record.txt';document.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},500);
  });
  $('#printBtn').addEventListener('click',function(){window.print();});
  $('#clearBtn').addEventListener('click',function(){
    if(!confirm('Clear everything on this page, including your times?'))return;
    try{localStorage.removeItem(KEY);}catch(e){}location.reload();
  });

  /* rubric */
  var crit=[
    {n:'Task card',l:['Input or output is missing.','Input and output are written, but there is no "good" line to check against.','Input, output and a "good" line that can be checked are all written.','All of that, plus special cases, clear enough for another person to do the task from it.']},
    {n:'Timing record',l:['No times are written.','Only a total time is written.','Start, end, waiting and rework are written for one full run.','All of that, plus a time for each step and the checks done.']},
    {n:'Sorting the steps',l:['Steps are not sorted.','Some steps are sorted.','Every step is marked as "AI could help", "A person must decide" or "Ask a senior".','All of that, plus who to ask and why, for each step that needs a person.']},
    {n:'Reflection',l:['Reflection is blank.','It only says what happened.','It names the slowest step and where a mistake is likely.','It also says where to put a check, with a reason from the timing record.']}
  ];
  var lvNames=['1 Not demonstrated','2 Emerging','3 Meets standard','4 Secure transfer'];
  var rr=$('#rubricRows');
  crit.forEach(function(c,i){
    var w=document.createElement('div');w.className='crit';
    var b=document.createElement('button');b.type='button';b.textContent=c.n;b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls','lv'+i);
    var lv=document.createElement('div');lv.className='lv';lv.id='lv'+i;lv.hidden=true;
    c.l.forEach(function(t,j){var d=document.createElement('div');if(j===2)d.className='meets';
      d.innerHTML='<b>'+lvNames[j]+'</b>';d.appendChild(document.createTextNode(t));lv.appendChild(d);});
    b.addEventListener('click',function(){var o=b.getAttribute('aria-expanded')==='true';b.setAttribute('aria-expanded',!o);lv.hidden=o;});
    w.appendChild(b);w.appendChild(lv);rr.appendChild(w);
  });

  setLane(data.lane);evidence();

  /* ---- slide deck: cover + Back / Next paging ---- */
  var cover=$('#cover'),deck=$('#deck'),deckFoot=$('#deckFoot');
  var pages=$$('#deck > .page');
  var backBtn=$('#backBtn'),nextBtn=$('#nextBtn'),deckCount=$('#deckCount'),deckFill=$('#deckFill');
  var coverHint=$('#coverHint');
  if(coverHint)coverHint.textContent=pages.length+' slides · your answers save on this device as you go';
  var cur=0;

  function showPage(i){
    cur=Math.max(0,Math.min(pages.length-1,i));
    pages.forEach(function(p,idx){p.hidden=idx!==cur;});
    backBtn.disabled=cur===0;
    var last=cur===pages.length-1;
    nextBtn.hidden=last;
    deckCount.textContent=(cur+1)+' / '+pages.length;
    deckFill.style.width=((cur+1)/pages.length*100)+'%';
    window.scrollTo(0,0);
  }

  function openDeck(i){
    cover.hidden=true;deck.hidden=false;deckFoot.hidden=false;
    showPage(i);
  }

  $('#startBtn').addEventListener('click',function(){openDeck(0);});
  backBtn.addEventListener('click',function(){showPage(cur-1);});
  nextBtn.addEventListener('click',function(){showPage(cur+1);});
  $$('[data-goto]').forEach(function(b){
    b.addEventListener('click',function(){openDeck(parseInt(b.dataset.goto,10));});
  });
  var restartBtn=$('#restartBtn');
  if(restartBtn)restartBtn.addEventListener('click',function(){
    deck.hidden=true;deckFoot.hidden=true;cover.hidden=false;window.scrollTo(0,0);
  });
})();
