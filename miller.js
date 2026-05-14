import { toast, clamp, qs } from "./main.js";
const c = qs("#miller");
const ctx = c.getContext("2d");
const DPR = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
const statusEl = qs("#status");
const mixEl = qs("#mix");
const customBox = qs("#customBox");
const heatEl = qs("#heat");
const sparkEl = qs("#spark");
const coolEl = qs("#cool");
const startBtn = qs("#start");
const pauseBtn = qs("#pause");
const resetBtn = qs("#reset");
const yieldEl = qs("#yield");
const colorEl = qs("#color");
const ch4 = qs("#ch4");
const nh3 = qs("#nh3");
const h2 = qs("#h2");
const co2n2 = qs("#co2n2");
let W=0,H=0;
function resize(){
 const r = c.getBoundingClientRect();
 W = Math.floor(r.width * DPR);
 H = Math.floor(r.height * DPR);
 c.width=W; c.height=H;
}
window.addEventListener("resize", resize);
resize();
let running = false;
let paused = false;
let t = 0;
const state = {
 vapor: 0,
 droplets: [],
 sparkPhase: 0,
 collector: 0, // 0..1
 organics: 0, // 0..1
};
function mixProfile(){
 const mode = mixEl.value;
 if(mode === "classic") return { reducing: 0.85, label: "clássico" };
 if(mode === "lessReducing") return { reducing: 0.25, label: "menos redutor" };
 // custom: compute rough reducing-ness
 const a = +ch4.value, b = +nh3.value, d = +h2.value, e = +co2n2.value;
 const sum = Math.max(1, a+b+d+e);
 const red = clamp((a*0.55 + b*0.35 + d*0.25 - e*0.45) / sum + 0.35, 0, 1);
 return { reducing: red, label: "personalizado" };
}
mixEl.addEventListener("change", () => {
 customBox.style.display = (mixEl.value === "custom") ? "block" : "none";
});
function setStatus(s){ statusEl.textContent = s; }
function draw(){
 ctx.clearRect(0,0,W,H);
 // background panel
 const bg = ctx.createLinearGradient(0,0,0,H);
 bg.addColorStop(0, "rgba(255,255,255,0.02)");
 bg.addColorStop(1, "rgba(0,0,0,0.25)");
 ctx.fillStyle = bg;
 ctx.fillRect(0,0,W,H);
 // Layout coords (simplified apparatus)
 const left = W*0.18, right = W*0.82, top = H*0.12, bottom = H*0.85;
 // tubes
 ctx.lineCap = "round";
 ctx.lineJoin = "round";
 ctx.strokeStyle = "rgba(180,190,255,0.55)";
 ctx.lineWidth = 10*DPR;
 // main loop path
 ctx.beginPath();
 ctx.moveTo(right, bottom-40*DPR);
 ctx.lineTo(right, top+50*DPR);
 ctx.lineTo(left, top+50*DPR);
 ctx.lineTo(left, bottom-120*DPR);
 ctx.stroke();
 // collector trap
 ctx.beginPath();
 ctx.moveTo(left, bottom-120*DPR);
 ctx.lineTo(W*0.48, bottom-120*DPR);
 ctx.lineTo(W*0.48, bottom-40*DPR);
 ctx.lineTo(left, bottom-40*DPR);
 ctx.stroke();
 // heat flask (right bottom)
 drawFlask(right, bottom-25*DPR, 44*DPR, 64*DPR, true);
 // spark chamber (left top)
 drawChamber(left, top+70*DPR, 55*DPR);
 // condenser (left middle)
 drawCondenser(left-70*DPR, H*0.48, 28*DPR, 120*DPR);
 // collector (bottom middle)
 drawCollector(W*0.48, bottom-40*DPR, 42*DPR, 56*DPR);
 // flow overlay (vapor/liquid)
 drawFlow(left, right, top, bottom);
 // labels
 ctx.fillStyle = "rgba(233,236,255,0.86)";
 ctx.font = `${14*DPR}px ui-sans-serif, system-ui`;
 ctx.fillText("Câmara de faísca", left-70*DPR, top+20*DPR);
 ctx.fillText("Condensador", left-130*DPR, H*0.40);
 ctx.fillText("Coletor", W*0.48-32*DPR, bottom+18*DPR);
 ctx.fillText("Fonte de calor", right-62*DPR, bottom+18*DPR);
 requestAnimationFrame(draw);
}
function drawFlask(x,y,w,h, withFlame){
 // glass
 ctx.save();
 ctx.translate(x,y);
 ctx.strokeStyle = "rgba(220,230,255,0.55)";
 ctx.lineWidth = 3*DPR;
 ctx.fillStyle = "rgba(124,247,255,0.05)";
 ctx.beginPath();
 ctx.ellipse(0,0,w,h,0,0,Math.PI*2);
 ctx.fill();
 ctx.stroke();
 // water
 const heat = +heatEl.value / 100;
 const boil = clamp((heat-0.55)/0.45, 0, 1);
 const level = 0.22 + 0.05*Math.sin(t*2) + 0.03*boil*Math.sin(t*10);
 ctx.fillStyle = `rgba(124,247,255,${0.08 + 0.10*boil})`;
 ctx.beginPath();
 ctx.ellipse(0,h*level,w*0.82,h*0.46,0,0,Math.PI*2);
 ctx.fill();
 // vapor bubbles
 for(let i=0;i<10;i++){
 const rx = (Math.random()-0.5)*w*0.9;
 const ry = (Math.random()*h*0.5) - h*0.1;
 const r = (Math.random()*2+1)*DPR*(0.6+1.4*boil);
 ctx.fillStyle = `rgba(233,236,255,${0.06+0.08*boil})`;
 ctx.beginPath(); ctx.arc(rx, ry, r, 0, Math.PI*2); ctx.fill();
 }
 if(withFlame){
 const flame = 0.15 + 0.85*(+heatEl.value/100);
 ctx.fillStyle = `rgba(255,107,122,${0.20*flame})`;
 ctx.beginPath();
 ctx.ellipse(0, h+22*DPR, 18*DPR, 12*DPR, 0, 0, Math.PI*2);
 ctx.fill();
 ctx.fillStyle = `rgba(255,160,80,${0.18*flame})`;
 ctx.beginPath();
 ctx.ellipse(0, h+26*DPR, 10*DPR, 26*DPR, 0, 0, Math.PI*2);
 ctx.fill();
 }
 ctx.restore();
}
function drawChamber(x,y,r){
 // chamber glass
 ctx.save();
 ctx.translate(x,y);
 ctx.strokeStyle = "rgba(220,230,255,0.55)";
 ctx.lineWidth = 3*DPR;
 ctx.fillStyle = "rgba(179,140,255,0.05)";
 ctx.beginPath();
 ctx.arc(0,0,r,0,Math.PI*2);
 ctx.fill();
 ctx.stroke();
 // electrodes
 ctx.strokeStyle = "rgba(233,236,255,0.60)";
 ctx.lineWidth = 4*DPR;
 ctx.beginPath();
 ctx.moveTo(-r*0.25, -r*0.55);
 ctx.lineTo(-r*0.10, -r*0.15);
 ctx.moveTo(r*0.25, -r*0.55);
 ctx.lineTo(r*0.10, -r*0.15);
 ctx.stroke();
 // spark
 const spark = (+sparkEl.value/100);
 const on = running && !paused && (Math.sin(state.sparkPhase) > 0.35);
 if(on){
 ctx.strokeStyle = `rgba(124,247,255,${0.25 + 0.55*spark})`;
 ctx.lineWidth = (2 + 3*spark)*DPR;
 ctx.beginPath();
 const steps = 8;
 for(let i=0;i<=steps;i++){
 const u = i/steps;
 const px = (-r*0.10) + u*(r*0.20) + (Math.random()-0.5)*6*DPR;
 const py = (-r*0.15) + (Math.random()-0.5)*10*DPR;
 if(i===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
 }
 ctx.stroke();
 // flash
 ctx.fillStyle = `rgba(255,255,255,${0.04 + 0.10*spark})`;
 ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2); ctx.fill();
 }
 ctx.restore();
}
function drawCondenser(x,y,w,h){
 ctx.save();
 ctx.translate(x,y);
 ctx.strokeStyle = "rgba(220,230,255,0.55)";
 ctx.lineWidth = 3*DPR;
 ctx.fillStyle = "rgba(124,247,255,0.04)";
 ctx.beginPath();
 ctx.roundRect(-w, -h/2, w*2, h, 14*DPR);
 ctx.fill();
 ctx.stroke();
 // cooling intensity
 const cool = (+coolEl.value/100);
 ctx.fillStyle = `rgba(124,247,255,${0.06 + 0.10*cool})`;
 for(let i=0;i<6;i++){
 const yy = -h/2 + (i+0.5)*(h/6);
 ctx.fillRect(-w*0.9, yy-2*DPR, w*1.8, 3*DPR);
 }
 ctx.restore();
}
function drawCollector(x,y,w,h){
 ctx.save();
 ctx.translate(x,y);
 ctx.strokeStyle = "rgba(220,230,255,0.55)";
 ctx.lineWidth = 3*DPR;
 ctx.fillStyle = "rgba(233,236,255,0.03)";
 ctx.beginPath();
 ctx.ellipse(0,0,w,h,0,0,Math.PI*2);
 ctx.fill();
 ctx.stroke();
 // collected liquid color
 const o = state.organics; // 0..1
 const r = Math.floor(40 + 180*o);
 const g = Math.floor(120 + 70*(1-o));
 const b = Math.floor(200 - 150*o);
 ctx.fillStyle = `rgba(${r},${g},${b},${0.14 + 0.20*state.collector})`;
 ctx.beginPath();
 ctx.ellipse(0, h*0.20, w*0.82, h*0.55, 0, 0, Math.PI*2);
 ctx.fill();
 ctx.restore();
}
function drawFlow(left, right, top, bottom){
 if(!running) return;
 const heat = +heatEl.value/100;
 const cool = +coolEl.value/100;
 const spark = +sparkEl.value/100;
 // vapor amount
 const boil = clamp((heat-0.50)/0.50, 0, 1);
 state.vapor = clamp(state.vapor + (boil*0.7 - state.vapor)*0.02, 0, 1);
 // droplets spawn near condenser when cooling
 const condense = clamp((cool-0.25)/0.75, 0, 1) * state.vapor;
 if(!paused && Math.random() < 0.08*condense){
 state.droplets.push({
 x: left-70*DPR,
 y: H*0.48 - 40*DPR,
 vy: (1.1+Math.random()*1.2)*DPR,
 r: (1.5+Math.random()*2.0)*DPR
 });
 }
 // droplets fall into collector
 ctx.fillStyle = "rgba(124,247,255,0.55)";
 for(const d of state.droplets){
 if(!paused) d.y += d.vy;
 ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI*2); ctx.fill();
 }
 state.droplets = state.droplets.filter(d => d.y < bottom-55*DPR);
 // collector fills slowly
 if(!paused){
 state.collector = clamp(state.collector + 0.0015*(condense+0.15), 0, 1);
 const { reducing } = mixProfile();
 // pseudo-yield curve
 const energy = clamp(0.25 + 0.75*spark, 0, 1) * clamp(0.35 + 0.65*boil, 0, 1);
 const effective = reducing * energy * (0.35 + 0.65*condense);
 state.organics = clamp(state.organics + 0.0025*effective, 0, 1);
 // advance spark phase
 state.sparkPhase += 0.25 + 0.85*spark;
 }
 // update UI
 const y = Math.round(state.organics*100);
 yieldEl.textContent = String(y);
 if(state.organics < 0.12) colorEl.textContent = "transparente";
 else if(state.organics < 0.35) colorEl.textContent = "amarelado";
 else if(state.organics < 0.65) colorEl.textContent = "âmbar";
 else colorEl.textContent = "escuro (rico em orgânicos)";
}
// buttons
startBtn.addEventListener("click", () => {
 running = true;
 paused = false;
 setStatus("rodando");
 toast("Experimento iniciado. Observe o ciclo e a mudança no coletor.", 2600);
});
pauseBtn.addEventListener("click", () => {
 if(!running) return;
 paused = !paused;
 setStatus(paused ? "pausado" : "rodando");
});
resetBtn.addEventListener("click", () => {
 running = false;
 paused = false;
 t = 0;
 state.vapor = 0;
 state.droplets = [];
 state.sparkPhase = 0;
 state.collector = 0;
 state.organics = 0;
 yieldEl.textContent = "0";
 colorEl.textContent = "transparente";
 setStatus("pronto");
 toast("Resetado.", 1200);
});
function loop(){
 t += 0.016;
 if(running && paused) {
 // keep UI stable, but still draw
 }
 requestAnimationFrame(loop);
}
draw();
loop();
toast("Ajuste os controles e clique em Iniciar.", 2400);