let context, master, noiseBuffer;

export async function unlockAudio() {
  try {
    if (!context) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      context = new Audio();
      master = context.createGain(); master.gain.value = .65;
      const compressor = context.createDynamicsCompressor();
      compressor.threshold.value = -12; compressor.knee.value = 18;
      compressor.ratio.value = 3; compressor.attack.value = .004; compressor.release.value = .14;
      master.connect(compressor); compressor.connect(context.destination);
      noiseBuffer = context.createBuffer(1, Math.ceil(context.sampleRate * .75), context.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i=0;i<data.length;i++) data[i]=(Math.random()*2-1)*.65;
    }
    await context.resume();
    document.querySelector('#scene').dataset.sound=context.state;
  } catch {}
}

function note(frequency,duration,volume=.12,type='sine',delay=0,endFrequency=frequency) {
  const t=context.currentTime+delay;
  const oscillator=context.createOscillator(),gain=context.createGain();
  oscillator.type=type;oscillator.frequency.setValueAtTime(frequency,t);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(20,endFrequency),t+duration);
  gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(volume,t+.008);
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  oscillator.connect(gain);gain.connect(master);
  oscillator.start(t);oscillator.stop(t+duration+.015);
}

function noise(duration,volume,from,to,delay=0) {
  const t=context.currentTime+delay,source=context.createBufferSource();source.buffer=noiseBuffer;
  const filter=context.createBiquadFilter(),gain=context.createGain();
  filter.type='lowpass';filter.frequency.setValueAtTime(from,t);
  filter.frequency.exponentialRampToValueAtTime(to,t+duration);
  gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(volume,t+.015);
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  source.connect(filter);filter.connect(gain);gain.connect(master);
  source.start(t);source.stop(t+duration+.015);
}

export function playSfx(kind,value=0) {
  if (!context || context.state!=='running') return;
  try {
    const scene=document.querySelector('#scene');
    scene.dataset.lastSound=kind;scene.dataset.soundEvents=String(Number(scene.dataset.soundEvents||0)+1);
    switch(kind) {
      case 'button':note(700,.07,.09,'sine',0,1000);break;
      case 'countdown':note(value===1?920:650,.14,.15,'triangle');break;
      case 'drop':noise(.43,.12,2200,300);break;
      case 'land':note(145,.13,.14,'sine',0,65);noise(.07,.035,900,180);break;
      case 'go':[880,1174,1568].forEach((n,i)=>note(n,.18,.09,'triangle',i*.055));break;
      case 'correct':note(850,.10,.12,'sine',0,1200);note(1568,.17,.095,'sine',.055);break;
      case 'wrong':note(220,.11,.07,'triangle',0,135);break;
      case 'win':[523.25,659.25,783.99,1046.5].forEach((n,i)=>note(n,.28,.15,'triangle',i*.10));break;
      case 'lose':[392,329.63,261.63].forEach((n,i)=>note(n,.23,.115,'triangle',i*.12));break;
    }
  } catch {}
}
