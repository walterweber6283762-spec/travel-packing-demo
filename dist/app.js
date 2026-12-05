import { ROUND_SECONDS, inside, acceptsDrop, displaySeconds } from './game-logic.js';
import { unlockAudio, playSfx } from './audio.js';
const $ = id => document.getElementById(id);
let phase = 'loading', config, items = [], placed = new Set(), selected = null, drag = null;
let remaining = ROUND_SECONDS * 1000, deadline = 0, frame = 0, sequence = 0, resultTimer;
let impactTimers=[],fallingAnimations=[];
const images = new Map(), masks = new Map();
function setPhase(next) { phase = next; $('scene').dataset.phase = next; }
function fit() {
  const gap = innerWidth >= 600 ? 24 : 0;
  const scale = Math.min(innerWidth / 375, (innerHeight - gap) / 812, 460 / 375);
  $('stage').style.width = `${375 * scale}px`; $('stage').style.height = `${812 * scale}px`;
  $('scene').style.transform = `scale(${scale})`;
}
addEventListener('resize', fit); fit();
function rectStyle(el, r) { Object.assign(el.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.width}px`, height: `${r.height}px` }); }
function announce(message) { $('live-region').textContent = message; }

function hud() {
  const seconds=displaySeconds(remaining);
  $('seconds').textContent=seconds;
  $('time-value').setAttribute('aria-label',`剩余${seconds}秒`);
  $('score').textContent=placed.size*30;
  $('score').setAttribute('aria-label',`得分${placed.size*30}`);
  $('hud').classList.toggle('urgent',phase==='playing'&&remaining<=5000);
}
function shuffle(list) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function arrange() {
  const stack = ['10','05','04','11','03','02','06','07','13','08','09','01','12'];
  items = stack.map(id => {
    const data = config.items.find(item => item.id === id);
    const r = data.initialRect;
    return { ...data, displayRect: {
      x: Math.max(12, Math.min(363-r.width, r.x+(Math.random()-.5)*7)),
      y: Math.max(599, Math.min(769-r.height, r.y+(Math.random()-.5)*7)),
      width: r.width, height: r.height
    }, element: null };
  });
}
function makeItems() {
  $('items').replaceChildren(); $('placed-items').replaceChildren(); $('targets').replaceChildren();
  for (const item of items) {
    const el = document.createElement('button'); el.className = 'item'; el.dataset.item = item.id;
    el.setAttribute('aria-label', `收纳${item.name}`); el.title = item.name;
    const image = document.createElement('img'); image.src = item.dragImage; image.alt = item.name; image.draggable = false; el.append(image);
    rectStyle(el, item.displayRect); item.element = el; $('items').append(el);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (phase === 'playing') selectItem(item); } });
    const target = document.createElement('button'); target.className = 'target'; target.dataset.target = item.id;
    target.tabIndex = -1; target.setAttribute('aria-label', `${item.name}的收纳位置`); rectStyle(target, item.targetRect);
    target.addEventListener('click', e => { if (e.detail === 0 && selected && phase === 'playing') {
      if (selected.id === item.id) place(selected); else playSfx('wrong');
    } });
    $('targets').append(target);
  }
}

function prepare() {
  sequence++; cancelAnimationFrame(frame); clearTimeout(resultTimer);
  impactTimers.forEach(clearTimeout);impactTimers=[];fallingAnimations.forEach(a=>a.cancel());fallingAnimations=[];
  drag=null;selected=null;placed=new Set();remaining=ROUND_SECONDS*1000;
  $('modal').hidden=true;$('countdown').hidden=true;
  $('drop-highlight').style.display='none';$('start-button').hidden=false;
  $('gesture').hidden=true;$('gesture').classList.remove('result-hand');
  $('items').hidden=true;$('targets').hidden=true;$('items').inert=false;setPhase('ready');arrange();makeItems();hud();
}
async function begin() {
  if(phase!=='ready')return;
  const seq=++sequence;setPhase('countdown');
  $('start-button').hidden=true;$('countdown-number').textContent='3';$('countdown').hidden=false;
  await unlockAudio();playSfx('button');
  for(const n of [3,2,1]) {
    if(seq!==sequence)return;
    $('countdown-number').textContent=n;playSfx('countdown',n);
    await new Promise(resolve=>setTimeout(resolve,1000));
  }
  if(seq!==sequence)return;
  $('countdown').hidden=true;setPhase('dropping');$('items').hidden=false;$('targets').hidden=false;
  playSfx('drop');await dropItems(seq);
  if(seq!==sequence)return;
  setPhase('playing');deadline=performance.now()+remaining;playSfx('go');tick();
  rectStyle($('gesture'),{x:295,y:687,width:68,height:64});$('gesture').hidden=false;
  announce('挑战开始，请在30秒内收好全部物品');
}
async function dropItems(seq) {
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){playSfx('land');return;}
  const falling=shuffle(items).map((item,i)=>{
    const fromY=-item.displayRect.y-item.displayRect.height-40;
    const fromX=(Math.random()-.5)*60,rotation=(Math.random()-.5)*26;
    const duration=860+i%3*40,delay=i*48;
    impactTimers.push(setTimeout(()=>{if(seq===sequence&&phase==='dropping')playSfx('land');},delay+duration*.76));
    return item.element.animate([
      {transform:`translate3d(${fromX}px,${fromY}px,0) rotate(${rotation}deg)`,opacity:0,offset:0,easing:'cubic-bezier(.6,.05,.8,.4)'},
      {transform:`translate3d(${fromX*.7}px,${fromY*.85}px,0) rotate(${rotation*.75}deg)`,opacity:1,offset:.12,easing:'cubic-bezier(.6,.05,.8,.4)'},
      {transform:'translate3d(0,0,0) rotate(0deg)',opacity:1,offset:.76,easing:'ease-out'},
      {transform:'translate3d(0,-17px,0) rotate(-2deg)',opacity:1,offset:.89,easing:'ease-in'},
      {transform:'translate3d(0,0,0) rotate(0deg)',opacity:1,offset:1}
    ],{duration,delay,fill:'both'});
  });
  fallingAnimations=falling;
  await Promise.all(falling.map(animation=>animation.finished.catch(()=>{})));
  falling.forEach(animation=>animation.cancel());fallingAnimations=[];
}
function tick() {
  if (phase !== 'playing') return;
  remaining = Math.max(0, deadline - performance.now()); hud();
  if (remaining <= 0) { fail(); return; }
  frame = requestAnimationFrame(tick);
}
function deadlineExpired() { if (phase !== 'playing') return true; remaining = Math.max(0, deadline - performance.now()); if (!remaining) { fail(); return true; } return false; }
function point(e) { const r = $('scene').getBoundingClientRect(); return { x: (e.clientX - r.left) * 375 / r.width, y: (e.clientY - r.top) * 812 / r.height }; }
function pixelHit(item, p) {
  const r = item.displayRect; if (!inside(r, p)) return false;
  const mask = masks.get(item.dragImage); if (!mask) return true;
  const x = Math.min(mask.width - 1, Math.max(0, Math.floor((p.x - r.x) / r.width * mask.width)));
  const y = Math.min(mask.height - 1, Math.max(0, Math.floor((p.y - r.y) / r.height * mask.height)));
  return mask.data[(y * mask.width + x) * 4 + 3] > 25;
}
function selectItem(item) {
  if (selected?.element) selected.element.classList.remove('selected');
  selected = item; item.element.classList.add('selected');
  for (const target of $('targets').children) target.tabIndex = 0;
  announce(`已选中${item.name}，拖动或点按对应轮廓`);
}
function nearestTarget(p) {
  return config.items.filter(i => !placed.has(i.id) && inside(i.targetRect, p, 8))
    .sort((a, b) => Math.hypot(a.targetRect.x + a.targetRect.width / 2 - p.x, a.targetRect.y + a.targetRect.height / 2 - p.y) - Math.hypot(b.targetRect.x + b.targetRect.width / 2 - p.x, b.targetRect.y + b.targetRect.height / 2 - p.y))[0];
}
$('scene').addEventListener('pointerdown', e => {
  if (phase !== 'playing' || e.button > 0 || e.target.closest('.result-overlay,#start-button')) return;
  if (deadlineExpired()) return;
  const p = point(e);
  if (selected) {
    const zone = nearestTarget(p);
    if (zone) { e.preventDefault(); if (zone.id === selected.id) place(selected); else playSfx('wrong'); return; }
  }
  const candidates = [...items].reverse().filter(i => !placed.has(i.id) && inside(i.displayRect, p));
  const item = candidates.find(i => pixelHit(i, p)) || candidates.sort((a, b) =>
    Math.hypot(a.displayRect.x + a.displayRect.width / 2 - p.x, a.displayRect.y + a.displayRect.height / 2 - p.y) -
    Math.hypot(b.displayRect.x + b.displayRect.width / 2 - p.x, b.displayRect.y + b.displayRect.height / 2 - p.y))[0];
  if (!item) return;
  e.preventDefault(); selectItem(item);
  drag = { item, pointerId: e.pointerId, start: p, point: p, moved: false, center: { x: item.displayRect.x + item.displayRect.width / 2, y: item.displayRect.y + item.displayRect.height / 2 } };
  drag.offset = { x: p.x - drag.center.x, y: p.y - drag.center.y };
  try { $('scene').setPointerCapture(e.pointerId); } catch {}
});
$('scene').addEventListener('pointermove', e => {
  if (!drag || drag.pointerId !== e.pointerId || phase !== 'playing') return;
  e.preventDefault(); const p = point(e); drag.point = p;
  if (!drag.moved && Math.hypot(p.x - drag.start.x, p.y - drag.start.y) < 5) return;
  drag.moved = true;$('gesture').hidden=true;
  const item = drag.item; item.element.classList.add('dragging'); item.element.classList.remove('returning');
  drag.center = { x: p.x - drag.offset.x * .3, y: p.y - drag.offset.y * .3 - (e.pointerType === 'touch' ? 12 : 0) };
  const inBox = drag.center.y < 559;
  const width = inBox ? item.placedRect.width * 1.12 : item.displayRect.width;
  const height = inBox ? item.placedRect.height * 1.12 : item.displayRect.height;
  item.element.firstChild.src = inBox ? item.placedImage : item.dragImage;
  rectStyle(item.element, { x: drag.center.x - width / 2, y: drag.center.y - height / 2, width, height });
  const highlight = $('drop-highlight');
  if (acceptsDrop(item, p, drag.center)) { rectStyle(highlight, item.targetRect); highlight.style.display = 'block'; } else highlight.style.display = 'none';
});
function release(e, cancel = false) {
  if (!drag || drag.pointerId !== e.pointerId) return;
  const d = drag; drag = null; $('drop-highlight').style.display = 'none';
  try { $('scene').releasePointerCapture(e.pointerId); } catch {}
  d.item.element.classList.remove('dragging');
  if (phase !== 'playing') { restoreItem(d.item); return; }
  if (deadlineExpired()) { restoreItem(d.item); return; }
  if (!d.moved && !cancel) return;
  if (!cancel && acceptsDrop(d.item, point(e), d.center)) place(d.item);
  else { restoreItem(d.item); if (!cancel) playSfx('wrong'); }
}
function restoreItem(item) { item.element.classList.add('returning'); item.element.firstChild.src = item.dragImage; rectStyle(item.element, item.displayRect); setTimeout(() => item.element.classList.remove('returning'), 300); }
$('scene').addEventListener('pointerup', e => release(e));
$('scene').addEventListener('pointercancel', e => release(e, true));
function place(item) {
  if (placed.has(item.id) || deadlineExpired()) return;
  placed.add(item.id); item.element.hidden = true; item.element.classList.remove('selected'); selected = null;
  const image = document.createElement('img'); image.className = 'placed-item'; image.dataset.placed = item.id;
  image.src = item.placedImage; image.alt = `已收纳${item.name}`; rectStyle(image, item.placedRect); $('placed-items').append(image);
  $('targets').querySelector(`[data-target="${item.id}"]`).disabled = true;
  for (const target of $('targets').children) target.tabIndex = -1;
  particles(item.placedRect); playSfx('correct'); try { navigator.vibrate?.(12); } catch {}
  hud(); announce(`${item.name}已收好，已完成${placed.size}件`);
  if (placed.size === 13) win();
}
function particles(r, many = false) {
  const colors = ['#ffcc4d', '#fff4c9', '#08c998', '#6bbefb', '#ff986e'];
  for (let i = 0; i < (many ? 35 : 8); i++) {
    const el = document.createElement('i'); el.className = 'particle';
    el.style.left = `${r.x + r.width / 2}px`; el.style.top = `${r.y + r.height / 2}px`;
    el.style.background = colors[i % colors.length]; el.style.setProperty('--dx', `${(Math.random() - .5) * (many ? 320 : 75)}px`); el.style.setProperty('--dy', `${(Math.random() - .7) * (many ? 400 : 90)}px`);
    $('particles').append(el); setTimeout(() => el.remove(), 700);
  }
}

function win() {
  remaining=Math.max(0,deadline-performance.now());setPhase('complete');cancelAnimationFrame(frame);hud();
  $('hud').classList.remove('urgent');
  $('gesture').hidden=true;
  playSfx('win');
  particles({x:120,y:330,width:120,height:80},true);
  const seq=sequence;resultTimer=setTimeout(()=>{if(seq===sequence&&phase==='complete')showResult(true);},800);
}
function fail() {
  if(phase!=='playing')return;
  remaining=0;cancelAnimationFrame(frame);setPhase('lost');
  if(drag){restoreItem(drag.item);drag.item.element.classList.remove('dragging');drag=null;}
  $('drop-highlight').style.display='none';hud();$('hud').classList.remove('urgent');playSfx('lose');showResult(false);
}
function showResult(success) {
  $('gesture').hidden=true;
  setPhase(success?'won':'lost');$('modal').hidden=false;$('targets').hidden=true;$('items').inert=true;
  $('modal-art').src=success?'assets/result-success.png':'assets/result-failure.png';
  $('modal').setAttribute('aria-label',success?'收纳完成':'挑战失败');
  $('modal-art').alt=success?'恭喜获得新地标，圣索菲亚教堂，奖励已在主会场点亮':'遗憾错过新地标，圣索菲亚教堂，重新挑战';
  $('result-button').setAttribute('aria-label',success?'立即领取':'重新挑战');
  announce(success?'挑战完成，获得390分':'时间到，挑战失败');
}
$('start-button').addEventListener('click',begin);
$('result-button').addEventListener('click',()=>{if(phase==='won'){prepare();}else if(phase==='lost'){prepare();begin();}});
$('result-close').addEventListener('click',()=>{if(phase==='won'||phase==='lost')prepare();});
async function loadImage(path) {
  return new Promise((resolve, reject) => { const image = new Image(); image.onload = () => { images.set(path, image); resolve(image); }; image.onerror = () => reject(new Error(`无法加载图片：${path}`)); image.src = path; });
}

async function init() {
  try {
    const response=await fetch('config.json');if(!response.ok)throw new Error('配置加载失败');config=await response.json();
    const paths=[...new Set([...Array.from(document.querySelectorAll('img[src]'),i=>i.getAttribute('src')),'assets/result-failure.png',...config.items.flatMap(i=>[i.dragImage,i.placedImage])])];
    let loaded=0;
    await Promise.all(paths.map(async path=>{await loadImage(path);loaded++;$('loading-bar').style.width=`${loaded/paths.length*100}%`;}));
    for(const item of config.items){const image=images.get(item.dragImage),canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(image,0,0);masks.set(item.dragImage,context.getImageData(0,0,canvas.width,canvas.height));}
    await document.fonts.load('27px ScoreRound');$('loading').hidden=true;prepare();
  }catch(error){console.error(error);$('loading-text').textContent='点此重新加载';$('loading').addEventListener('click',()=>location.reload(),{once:true});}
}
init();
