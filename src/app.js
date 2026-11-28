/* Boxophone — keyboard, touch, MIDI, recording, and practice UI. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const notes=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
  const noteName=n=>notes[n%12]+(Math.floor(n/12)-1);
  const naturalKeySemitones={KeyC:0,KeyD:2,KeyE:4,KeyF:5,KeyG:7,KeyA:9,KeyB:11};
  const accidentalKeys={Minus:-1,NumpadSubtract:-1,Equal:1,NumpadAdd:1};
  const modifiers=new Map(); // physical key => semitone; latest held modifier wins
  const accidentalOffset=()=>[...modifiers.values()].at(-1)||0;
  const minComputerOctave=1, maxComputerOctave=7;
  const songs={
    twinkle:[60,60,67,67,69,69,67,65,65,64,64,62,62,60,67,67,65,65,64,64,62,67,67,65,65,64,64,62,60,60,67,67,69,69,67],
    ode:[64,64,65,67,67,65,64,62,60,60,62,64,64,62,62,64,64,65,67,67,65,64,62,60,60,62,64,62,60,60],
    frere:[60,62,64,60,60,62,64,60,64,65,67,64,65,67,67,69,67,65,64,60,67,69,67,65,64,60,60,55,60,60,55,60]
  };
  const engine=new window.BoxophoneAudio();
  const recorder=new window.BoxophoneMidiRecorder();
  let octaveBase=4;
  const availableInstruments=new Set(['piano']);
  let instrument='piano';
  const held=new Map();
  const velocities=new Map();
  const active=new Set();
  const sustainedBy=new Set();
  const pointerNotes=new Map();
  const codeNotes=new Map();
  let midi=null, demoTimers=[], demoPlaying=false, practice=null, timerInterval=null, lastNote=null;
  const activeKeys=()=>[...held.values()];
  const sustainOn=()=>sustainedBy.size>0;
  const track=name=>window.BuildifulAnalytics?.track(name);
  function status(text){$('audioStatus').textContent=text;}
  function updateAccidentals(){
    const offset=accidentalOffset();
    $('flatIndicator').classList.toggle('active',offset===-1);
    $('sharpIndicator').classList.toggle('active',offset===1);
  }
  function clearAccidentals(){modifiers.clear();updateAccidentals();}
  function updateKeyHighlights(){
    const playing=new Set([...active,...held.values()]);
    for(const el of $('keybed').querySelectorAll('[data-note]')){
      const note=Number(el.dataset.note);
      el.classList.toggle('active',playing.has(note));
      el.classList.toggle('target',practice?.seq[practice.step]===note);
    }
  }
  function showNote(note,spelling){
    lastNote=note;
    $('noteDisplay').textContent=spelling||noteName(note);
    const hz=440*Math.pow(2,(note-69)/12);
    $('noteFrequency').textContent=Math.round(hz*10)/10+' Hz';
    status('Audio ready');
  }
  async function soundNote(note,velocity){
    try{await engine.unlock();
      if(!active.has(note) || (!held.size&&!sustainOn())) return;
      engine.noteOn(note,velocity);
    }catch(err){status(err.message);}
  }
  function playActive(note,velocity){
    if(active.has(note))return;
    active.add(note);recorder.noteOn(note,velocity);soundNote(note,velocity);
  }
  function stopActive(note){
    if(!active.has(note))return;
    active.delete(note);engine.noteOff(note);recorder.noteOff(note);
  }
  function updateMono(){
    if(instrument==='piano')return;
    const values=activeKeys();const target=values.at(-1);
    if(target===undefined){if(!sustainOn())for(const n of [...active])stopActive(n);return;}
    for(const n of [...active])if(n!==target)stopActive(n);
    if(!active.has(target)){const lastSource=[...held.keys()].at(-1);playActive(target,velocities.get(lastSource)||100);}
  }
  function noteOn(note,velocity=100,source='unknown',spelling){
    if(!Number.isInteger(note)||note<21||note>127)return;
    if(held.has(source))noteOff(held.get(source),source);
    held.set(source,note);velocities.set(source,velocity);
    if(instrument==='piano')playActive(note,velocity);else updateMono();
    showNote(note,spelling);
    if(!source.startsWith('demo:'))onPracticeNote(note);
    updateKeyHighlights();
  }
  function noteOff(_note,source){
    if(!held.has(source))return;
    const note=held.get(source);held.delete(source);velocities.delete(source);
    if(instrument==='piano'){
      if(!activeKeys().includes(note)&&!sustainOn())stopActive(note);
    }else updateMono();
    updateKeyHighlights();
  }
  function sustain(source,enable){
    const wasOn=sustainOn();
    if(enable)sustainedBy.add(source);else sustainedBy.delete(source);
    const isOn=sustainOn();
    $('sustainBtn').setAttribute('aria-pressed',String(isOn));$('sustainState').textContent=isOn?'On':'Off';
    if(wasOn!==isOn)recorder.sustain(isOn);
    if(!isOn){
      if(instrument==='piano'){for(const n of [...active])if(!activeKeys().includes(n))stopActive(n);}
      else updateMono();
    }
    updateKeyHighlights();
  }
  function stopDemo(){demoTimers.forEach(clearTimeout);demoTimers=[];demoPlaying=false;$('demoBtn').textContent='♪ Demo';for(const source of [...held.keys()])if(source.startsWith('demo:'))noteOff(held.get(source),source);}
  function allOff(){
    stopDemo();if(sustainOn())recorder.sustain(false);
    held.clear();velocities.clear();pointerNotes.clear();codeNotes.clear();sustainedBy.clear();clearAccidentals();
    for(const n of [...active])stopActive(n);engine.allNotesOff();
    $('sustainBtn').setAttribute('aria-pressed','false');$('sustainState').textContent='Off';updateKeyHighlights();
  }
  function setInstrument(name){
    if(!availableInstruments.has(name)||name===instrument)return;
    allOff();instrument=name;engine.setInstrument(name);recorder.setInstrument(name);
    document.querySelectorAll('.instrument').forEach(btn=>{const current=btn.dataset.instrument===name;btn.classList.toggle('active',current);btn.setAttribute('aria-pressed',String(current));});
    if(lastNote!==null)$('noteFrequency').textContent=(instrument==='piano'?'Piano':instrument==='violin'?'Violin':'Alto saxophone')+' selected';
    track('instrument_change');
  }
  function renderKeyboard(){
    const el=$('keybed');el.replaceChildren();
    const first=12*(octaveBase+1), compact=window.matchMedia('(max-width:680px)').matches;
    const nkeys=compact?13:25, whiteCount=compact?8:15;
    const whites=[],blacks=[];let wi=0;
    for(let i=0;i<nkeys;i++){
      const note=first+i;const black=[1,3,6,8,10].includes(note%12);
      if(!black){whites.push({note,i,x:wi*100/whiteCount,width:100/whiteCount});wi++;}
      else{const bw=100/whiteCount*.63;blacks.push({note,i,x:(wi*100/whiteCount)-bw/2,width:bw});}
    }
    for(const k of [...whites,...blacks]){
      const b=document.createElement('button');const black=blacks.includes(k);
      b.className='key '+(black?'black':'white');b.type='button';b.style.left=k.x+'%';b.style.width=k.width+'%';b.dataset.note=k.note;
      b.setAttribute('aria-label','Play '+noteName(k.note));
      const s=document.createElement('span');s.className='key-label';
      if(!black){const name=notes[k.note%12];s.textContent=k.i<12?(name==='C'?noteName(k.note):name):noteName(k.note);if(k.i<12)s.title='Computer key '+name;}
      b.append(s);el.append(b);
    }
    $('rangeLabel').textContent='Octave '+octaveBase+' · '+noteName(first)+' – '+noteName(first+nkeys-1);
    $('octaveDown').disabled=octaveBase===minComputerOctave;$('octaveUp').disabled=octaveBase===maxComputerOctave;
    updateKeyHighlights();
  }
  function changeOctave(shift){
    const next=Math.max(minComputerOctave,Math.min(maxComputerOctave,octaveBase+shift));
    if(next===octaveBase)return;
    // Existing computer notes retain their original pitches and release IDs.
    // Release pointers before replacing the visual keyboard; MIDI is independent.
    for(const [pid,note] of pointerNotes)noteOff(note,'pointer:'+pid);
    pointerNotes.clear();octaveBase=next;renderKeyboard();saveSettings();track('keyboard_octave_change');
  }
  function bindTouch(){
    const el=$('keybed');
    const hitAt=(x,y)=>{const hit=document.elementFromPoint(x,y)?.closest('[data-note]');return hit&&el.contains(hit)?Number(hit.dataset.note):null;};
    const down=(pid,note)=>{
      const source='pointer:'+pid;const prev=pointerNotes.get(pid);
      if(prev===note)return;
      if(prev!==undefined&&prev!==null)noteOff(prev,source);
      pointerNotes.set(pid,note);
      if(note!==null)noteOn(note,105,source);
    };
    el.addEventListener('pointerdown',e=>{
      if(e.button!==0&&e.pointerType==='mouse')return;
      const target=e.target.closest('[data-note]');if(!target)return;
      e.preventDefault();el.setPointerCapture?.(e.pointerId);down(e.pointerId,Number(target.dataset.note));
    });
    el.addEventListener('pointermove',e=>{if(!pointerNotes.has(e.pointerId))return;e.preventDefault();down(e.pointerId,hitAt(e.clientX,e.clientY));});
    const up=e=>{if(!pointerNotes.has(e.pointerId))return;noteOff(pointerNotes.get(e.pointerId),'pointer:'+e.pointerId);pointerNotes.delete(e.pointerId);};
    el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('lostpointercapture',up);
    // Enter activates a focused piano key for keyboard-only accessibility.
    el.addEventListener('keydown',e=>{if(e.code==='Enter'&&!e.repeat&&!e.target.closest('[data-note]')?.disabled){const b=e.target.closest('[data-note]');if(b){e.preventDefault();noteOn(Number(b.dataset.note),105,'computer:Enter');}}});
    document.addEventListener('keyup',e=>{if(e.code==='Enter')noteOff(null,'computer:Enter');});
  }
  function bindComputer(){
    const editable=e=>e.target.closest?.('input,select,textarea,[contenteditable]:not([contenteditable="false"])');
    document.addEventListener('keydown',e=>{
      if(editable(e)||document.querySelector('#analyticsConsentRoot [role=dialog]')||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
      if(Object.hasOwn(accidentalKeys,e.code)){
        e.preventDefault();
        if(!e.repeat&&!modifiers.has(e.code)){modifiers.set(e.code,accidentalKeys[e.code]);updateAccidentals();}
        return;
      }
      if(e.code==='Space'){
        // Preserve normal keyboard activation for focused non-piano buttons/links.
        if(e.target.closest?.('button:not(.key),a,[role="button"]'))return;
        e.preventDefault();if(!e.repeat)sustain('space',true);return;
      }
      if(e.code==='BracketLeft'||e.code==='BracketRight'){e.preventDefault();if(!e.repeat)changeOctave(e.code==='BracketLeft'?-1:1);return;}
      const digit=/^(?:Digit|Numpad)([0-9])$/.exec(e.code);
      if(digit){const selected=Number(digit[1]);if(selected>=minComputerOctave&&selected<=maxComputerOctave){e.preventDefault();if(!e.repeat)changeOctave(selected-octaveBase);}return;}
      if(Object.hasOwn(naturalKeySemitones,e.code)){
        e.preventDefault();if(e.repeat||codeNotes.has(e.code))return;
        const offset=accidentalOffset();
        const note=12*(octaveBase+1)+naturalKeySemitones[e.code]+offset;
        // MIDI number carries the octave crossing; the readout preserves the chosen spelling.
        const spelling=e.code.slice(-1)+(offset===1?'♯':offset===-1?'♭':'')+octaveBase;
        codeNotes.set(e.code,note);noteOn(note,105,'computer:'+e.code,spelling);
      }
    });
    document.addEventListener('keyup',e=>{
      // Always release by physical key, even if focus or modifiers changed meanwhile.
      if(Object.hasOwn(accidentalKeys,e.code)){modifiers.delete(e.code);updateAccidentals();return;}
      if(e.code==='Space'){if(sustainedBy.has('space'))sustain('space',false);return;}
      if(codeNotes.has(e.code)){noteOff(codeNotes.get(e.code),'computer:'+e.code);codeNotes.delete(e.code);}
    });
    window.addEventListener('blur',()=>{
      for(const [code,note] of codeNotes)noteOff(note,'computer:'+code);
      codeNotes.clear();noteOff(null,'computer:Enter');clearAccidentals();if(sustainedBy.has('space'))sustain('space',false);
    });
    document.addEventListener('visibilitychange',()=>{if(document.hidden)allOff();});
  }
  function loadSettings(){
    try{const s=JSON.parse(localStorage.getItem('boxophone_settings_v1')||'{}');
      if(availableInstruments.has(s.instrument))setInstrument(s.instrument);
      if(Number.isInteger(s.octave)&&s.octave>=minComputerOctave&&s.octave<=maxComputerOctave)octaveBase=s.octave;
      if(Number.isInteger(s.low)&&s.low>=1&&s.low<=6)$('lowOctave').value=String(s.low);
      if(Number.isInteger(s.high)&&s.high>=1&&s.high<=6)$('highOctave').value=String(s.high);
      if(typeof s.split==='boolean')$('splitMidi').checked=s.split;
      if(Number.isInteger(s.volume)&&s.volume>=0&&s.volume<=100){$('volume').value=String(s.volume);engine.setVolume(s.volume/100);}
    }catch{}
    $('volumeValue').textContent=$('volume').value+'%';
  }
  function saveSettings(){
    try{localStorage.setItem('boxophone_settings_v1',JSON.stringify({instrument,octave:octaveBase,volume:Number($('volume').value),low:Number($('lowOctave').value),high:Number($('highOctave').value),split:$('splitMidi').checked}));}catch{}
  }
  function updateMidi(inputs,swapped){
    const a=swapped?inputs[1]:inputs[0],b=swapped?inputs[0]:inputs[1];
    $('lowDevice').textContent=a?.name||'Not connected';$('highDevice').textContent=b?.name||'Not connected';
    const count=inputs.length;$('midiStatus').className='status '+(count?'good':'warn');
    $('midiStatus').textContent=count?count+(count===1?' controller connected':' controllers connected')+(count>2?' · Extra controllers use original pitches':''):'Connect a USB MIDI keyboard.';
    $('connectMidiBtn').textContent='Refresh MIDI';
  }
  async function connectMidi(){
    try{
      await engine.unlock();if(midi?.access){midi.refresh();return;}
      midi=new window.BoxophoneMidiInputs({
        noteOn:(note,v,source)=>noteOn(note,v,source),noteOff:(note,source)=>noteOff(note,source),
        sustain:(v,source)=>sustain('midi:'+source,v),allOff:()=>allOff(),update:updateMidi,
        getOctave:role=>Number($(role+'Octave').value),getSplit:()=>$('splitMidi').checked
      });
      await midi.connect();track('midi_connected');
    }catch(err){$('midiStatus').className='status warn';$('midiStatus').textContent=err.message||'MIDI access denied or unavailable.';}
  }
  function setRecording(on){
    if(on){
      if(recorder.recording)return;
      allOff();recorder.start(instrument);$('recordTime').textContent='00:00';
      $('recordBtn').classList.add('recording');$('recordButtonLabel').textContent='Stop';$('recordStatus').textContent='Recording…';$('exportBtn').disabled=true;
      clearInterval(timerInterval);timerInterval=setInterval(()=>{const s=Math.floor(recorder.elapsed/1000);$('recordTime').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');},150);
      track('record_start');
    }else{
      if(!recorder.recording)return;
      allOff();recorder.stop();clearInterval(timerInterval);
      $('recordBtn').classList.remove('recording');$('recordButtonLabel').textContent='Record';$('recordStatus').textContent=recorder.hasNotes?'Recorded':'No notes recorded';$('exportBtn').disabled=!recorder.hasNotes;
      track('record_stop');
    }
  }
  function exportMidi(){
    try{const blob=recorder.exportMidi(),url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='boxophone-'+new Date().toISOString().slice(0,10)+'.mid';a.style.display='none';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);$('recordStatus').textContent='MIDI exported';track('midi_export');}
    catch(e){$('recordStatus').textContent=e.message;}
  }
  async function playDemo(){
    if(demoPlaying){stopDemo();return;}
    stopDemo();demoPlaying=true;$('demoBtn').textContent='■ Stop demo';
    try{await engine.unlock();}catch(e){stopDemo();status(e.message);return;}
    if(!demoPlaying)return;
    track('demo_play');const melody=[60,60,67,67,69,69,67,65,65,64,64,62,62,60];
    melody.forEach((n,i)=>{const s='demo:'+i;demoTimers.push(setTimeout(()=>noteOn(n,88,s),i*350));demoTimers.push(setTimeout(()=>noteOff(n,s),i*350+275));});
    demoTimers.push(setTimeout(stopDemo,melody.length*350+40));
  }
  function practiceUI(){
    if(!practice){$('practiceProgress').textContent='0 / 0';$('practiceStreak').textContent='0';$('targetNote').textContent='♪';$('practiceFeedback').textContent='';updateKeyHighlights();return;}
    $('practiceProgress').textContent=practice.step+' / '+practice.seq.length;$('practiceStreak').textContent=practice.streak;
    $('targetNote').textContent=practice.step<practice.seq.length?noteName(practice.seq[practice.step]):'★';updateKeyHighlights();
  }
  function togglePractice(){
    if(practice){practice=null;$('practiceBtn').textContent='Start practice';$('songSelect').disabled=false;practiceUI();return;}
    const song=$('songSelect').value;practice={song,seq:songs[song],step:0,streak:0};
    $('practiceBtn').textContent='End practice';$('songSelect').disabled=true;$('practiceFeedback').textContent='Play the next note.';practiceUI();track('practice_start');
  }
  function onPracticeNote(note){
    if(!practice)return;
    if(note!==practice.seq[practice.step]){practice.streak=0;$('practiceFeedback').textContent='Try '+noteName(practice.seq[practice.step]);practiceUI();return;}
    practice.step++;practice.streak++;
    if(practice.step>=practice.seq.length){$('practiceFeedback').textContent='Complete!';practiceUI();$('practiceBtn').textContent='Play again';$('songSelect').disabled=false;practice=null;track('practice_complete');return;}
    $('practiceFeedback').textContent='';practiceUI();
  }
  function startVisualization(){
    const el=$('visualizer');for(let i=0;i<27;i++)el.append(document.createElement('span'));const spans=[...el.children];
    function frame(){const level=engine.getLevel();const now=performance.now()/270;for(let i=0;i<spans.length;i++){const bell=Math.exp(-Math.pow((i-13)/10,2));spans[i].style.height=Math.round(5+(level*90*bell*(.50+.5*Math.abs(Math.sin(now+i*.5)))))+'px';}requestAnimationFrame(frame);}
    if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(frame);
  }
  function init(){
    loadSettings();renderKeyboard();bindTouch();bindComputer();startVisualization();
    let compactLayout=window.matchMedia('(max-width:680px)').matches;
    window.addEventListener('resize',()=>{const next=window.matchMedia('(max-width:680px)').matches;if(next!==compactLayout){compactLayout=next;for(const [pid,note] of pointerNotes)noteOff(note,'pointer:'+pid);pointerNotes.clear();renderKeyboard();}});
    document.querySelectorAll('.instrument:not(:disabled)').forEach(b=>b.addEventListener('click',()=>{setInstrument(b.dataset.instrument);saveSettings();}));
    $('volume').addEventListener('input',e=>{engine.setVolume(e.target.value/100);$('volumeValue').textContent=e.target.value+'%';saveSettings();});
    $('octaveDown').addEventListener('click',()=>changeOctave(-1));$('octaveUp').addEventListener('click',()=>changeOctave(1));
    $('sustainBtn').addEventListener('click',()=>sustain('onscreen',!sustainedBy.has('onscreen')));
    $('panicBtn').addEventListener('click',allOff);$('demoBtn').addEventListener('click',playDemo);
    $('connectMidiBtn').addEventListener('click',connectMidi);$('swapMidiBtn').addEventListener('click',()=>midi?.swap());
    for(const id of ['lowOctave','highOctave','splitMidi'])$(id).addEventListener('change',()=>{midi?.releaseHeld();allOff();saveSettings();});
    $('recordBtn').addEventListener('click',()=>setRecording(!recorder.recording));$('exportBtn').addEventListener('click',exportMidi);
    $('practiceBtn').addEventListener('click',togglePractice);
    $('songSelect').addEventListener('change',()=>{if(practice){practice=null;togglePractice();}});
    // A mouse/touch click should return keyboard focus to the instrument.
    document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(e.detail>0&&b?.closest('.page')&&document.activeElement===b)b.blur();});
    $('helpBtn').addEventListener('click',()=>{const open=$('helpPanel').hidden;$('helpPanel').hidden=!open;$('helpBtn').setAttribute('aria-expanded',String(open));});
    window.addEventListener('pagehide',()=>{allOff();if(recorder.recording){recorder.stop();clearInterval(timerInterval);}});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
