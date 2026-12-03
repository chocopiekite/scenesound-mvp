// Metadata fit scores are ordering heuristics, never probabilities or listening judgments.
const words=s=>String(s||'').toLowerCase().replace(/[^a-z0-9 -]/g,' ');
const MATERIAL={wood:['wood','wooden','timber','hardwood'],metal:['metal','metallic','steel','iron'],glass:['glass','glazed'],carpet:['carpet','carpeted','rug'],concrete:['concrete','cement','pavement'],gravel:['gravel','pebble','stones'],grass:['grass','grassy'],water:['water','wet','splash'],tile:['tile','tiled','ceramic'],plastic:['plastic'],cloth:['cloth','fabric','cotton']};
const ACTION={footsteps:['footstep','footsteps','walking','walk','step','steps'],door_open:['door','opening','open','creak','hinge'],door_close:['door','closing','close','shut'],knock:['knock','knocking','tap'],object_place:['put','place','placing','set','drop'],impact:['impact','hit','thud','bang','crash'],clap:['clap','clapping'],water:['water','pour','pouring','splash'],cloth:['cloth','fabric','rustle','clothes'],scratch:['scratch','scratching','scrape']};
function has(text,terms){return terms.some(t=>new RegExp('\\b'+t+'(?:s|ing|ed)?\\b').test(text));}
function profile(e={}){const kind=Object.hasOwn(ACTION,e.kind)?e.kind:'impact';return {kind,material:Object.hasOwn(MATERIAL,e.material)?e.material:'unknown',materialConfidence:Math.max(0,Math.min(1,Number(e.materialConfidence)||0)),objectType:words(e.objectType).slice(0,60),actor:words(e.actor).slice(0,40),perspective:['near','mid','far'].includes(e.perspective)?e.perspective:'mid',intensity:['gentle','normal','hard'].includes(e.intensity)?e.intensity:'normal',query:words(e.searchQuery||e.query).trim().slice(0,80)};}
function queries(event){const p=profile(event),base={footsteps:'footsteps',door_open:'door open',door_close:'door close',knock:'knock',object_place:'object put down',impact:'impact',clap:'hand clap',water:'water pouring',cloth:'cloth rustle',scratch:'scratching'}[p.kind],material=p.material!=='unknown'&&p.materialConfidence>=.7?p.material:'',q=[p.query,[material,base].filter(Boolean).join(' '),base];return [...new Set(q.filter(Boolean))].slice(0,3);}
function rank(sound,event){const p=profile(event),title=words(sound.name),meta=words([sound.name,...(sound.tags||[]),sound.description].join(' ')),short=words([sound.name,...(sound.tags||[])].join(' ')),reject=[],reasons=[];let score=0;
 if(has(meta,['sci-fi','synthetic','synthesized','synthesizer','layered','spaceship','laser','swoosh','whoosh']))reject.push('합성·레이어 연출음이며 현장 동작용 원음이 아님');
 if(!has(short,ACTION[p.kind]))reject.push('동작 정보가 맞지 않음');else{score+=30;reasons.push('동작 단서 일치');}
 if(p.kind.startsWith('door_')){
  if(!has(short,['door','hinge']))reject.push('문 동작 단서 없음');
  const direction=p.kind==='door_open'?['open','opening','creak','hinge']:['close','closing','shut','slam'];if(!has(short,direction))reject.push('제목·태그에 해당 문 동작이 없음');
  if(has(short,['scratch','scratching','knock','meow','bark','music','spooky','horror','cinematic']))reject.push('다른 동작·동물소리·연출음이 섞인 후보');
  if(p.objectType.includes('room')||p.objectType.includes('interior')||p.objectType.includes('entrance')){if(has(short,['cupboard','cabinet','drawer','elevator','lift','car','vehicle','microwave','fridge','refrigerator','garage','shutter','push bar','panic bar','washing machine','washer','dryer','oven','appliance','locker','toilet seat','machine','mechanic']))reject.push('다른 종류의 문');else{score+=12;reasons.push('일반 문 후보');}}
  if(has(title,['dorm','bedroom','interior','room'])&&!has(title,['large','warehouse'])){score+=12;reasons.push('실내 방문 종류 단서');}
  if(p.kind==='door_open'&&has(short,['close','closing','slam','shut'])&&!has(short,['open','opening']))reject.push('닫는 동작 음원');
  if(p.kind==='door_close'&&has(short,['open','opening'])&&!has(short,['close','closing','shut','slam']))reject.push('여는 동작 음원');
 }
 if(p.kind==='footsteps'){
  if(p.actor.includes('cat')||p.actor.includes('dog')){if(!has(meta,[p.actor.includes('cat')?'cat':'dog','paw','paws','animal']))reject.push('동물 발걸음과 맞지 않음');}
  else if(has(short,['horse','hooves','cat','dog']))reject.push('다른 주체의 발걸음');
 }
 let materialMatch=p.material==='unknown'||p.materialConfidence<.7?'unknown':'missing';
 if(materialMatch==='missing'){
  if(has(meta,MATERIAL[p.material])){materialMatch='match';score+=28;reasons.push(p.material+' 재질 단서 일치');}
  else if(Object.entries(MATERIAL).some(([k,v])=>k!==p.material&&has(short,v))){materialMatch='conflict';reject.push('다른 재질');}
  else reasons.push('재질 확인 필요');
 }
 if(p.intensity==='gentle'&&has(short,['slam','explosion','crash','violent','heavy']))reject.push('동작보다 강한 소리');
 const mixed=has(short,['open','opening'])&&has(short,['close','closing','shut'])||p.kind.startsWith('door_')&&has(meta,['meow','bark','scratching']);if(mixed){score-=20;reasons.push('여러 동작 포함 · 직접 선택 필요');}
 if(has(title,ACTION[p.kind]))score+=12;
 if(p.perspective==='far'&&has(meta,['distant','far'])){score+=8;reasons.push('먼 거리 단서');}
 if(p.perspective==='near'&&has(short,['echo','reverberant','large room','distant'])){score-=18;reasons.push('거리·잔향이 다를 수 있어요');}
 if(p.perspective==='near'&&has(meta,['close','dry','foley'])){score+=6;reasons.push('근거리 단서');}
 if(sound.duration>.05&&sound.duration<=15)score+=5;
 const fit=reject.length?'reject':materialMatch==='missing'||mixed?'review':'matched';
 return {...sound,fit,fitScore:Math.max(0,Math.min(100,score)),materialMatch,matchReasons:reject.length?reject:reasons,autoSuitable:!reject.length&&!mixed&&materialMatch!=='missing'&&score>=45};
}
module.exports={profile,queries,rank,MATERIAL};
