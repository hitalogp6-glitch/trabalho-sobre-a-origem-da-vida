import { toast, qs } from "./main.js";
const title = qs("#title");
const desc = qs("#desc");
const bullets = qs("#bullets");
const c = qs("#pieces");
const ctx = c.getContext("2d");
const DPR = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
let W=0,H=0;
function resize(){
 const r = c.getBoundingClientRect();
 W = Math.floor(r.width * DPR);
 H = Math.floor(r.height * DPR);
 c.width=W; c.height=H;
}
window.addEventListener("resize", resize);
resize();
const DATA = {
 hetero: {
 title: "Hipótese heterotrófica (sopa primordial)",
 desc: `Compostos orgânicos se acumulam no ambiente; depois surgem
estruturas que os utilizam.`,
 score: { compartimento: 0.55, energia: 0.55, informacao: 0.35, replicacao: 0.30 },
 bullets: [
 ["Ponto forte", "Mostra como orgânicos podem se formar e se acumular."],
 ["Evidência", `Experimentos tipo Miller-Urey geram aminoácidos e outras
moléculas orgânicas.`],
 ["Limite", `Não explica sozinho como surgiu replicação/informação com alta
fidelidade.`],
  ]
},
 auto: {
 title: "Hipótese autotrófica (metabolismo primeiro)",
 ddesc: `A vida teria começado em ambientes geoquímicos (minerais/gradientes),
gerando reações antes de existir uma sopa rica.`,
 score: { compartimento: 0.35, energia: 0.85, informacao: 0.30, replicacao: 0.25 },
 bullets: [
 ["Ponto forte", `Explica uma fonte contínua de energia (gradientes, reações
redox).`],
 ["Evidência", `Chaminés hidrotermais e minerais catalisadores podem favorecer
reações.`],
 ["Limite", "Conectar isso ao surgimento de informação (genes) ainda é difícil."],
 ]
 },
 rna: {
 title: "Mundo do RNA (RNA world)",
 desc: `RNA poderia ser a ponte: armazena informação e catalisa reações
(ribozimas).`,
 score: { compartimento: 0.35, energia: 0.45, informacao: 0.90, replicacao: 0.70 },
 bullets: [
 ["Ponto forte", `Resolve a dupla função (informação + catálise) sem
proteínas/DNA no início.`],
 ["Evidência", "Ribozimas existem e podem catalisar reações importantes."],
 ["Limite", `Como nucleotídeos surgiram e se acumularam em quantidade ainda é
debate.`],
 ]
 },
 pan: {
 title: "Panspermia",
 desc: `A vida (ou precursores) pode ter chegado via meteoritos/cometas —
explica distribuição/chegada.`,
 score: { compartimento: 0.20, energia: 0.20, informacao: 0.20, replicacao: 0.20 },
 bullets: [
 ["Ponto forte", `Explica possível transporte de orgânicos e até microrganismos
em cenários extremos.`],
 ["Evidência", `Meteoritos podem conter moléculas orgânicas; há estudos sobre
resistência microbiana.`],
 ["Limite", "Desloca a pergunta: de onde a vida veio originalmente?"],
 ]
 },
 peças: {
 title: "Puzzle: um caminho plausível",
 desc: `Uma proposta combinada (exemplo): energia geoquímica → orgânicos
concentrados → membranas/protocélulas → RNA catalítico → evolução.`,
 score: { compartimento: 0.75, energia: 0.75, informacao: 0.75, replicacao: 0.75 },
 bullets: [
 ["Por que funciona", `Combina pontos fortes de hipóteses diferentes, em vez de
apostar numa só.`],
 ["O que ainda falta", `Detalhes: concentração, estabilidade, e transição para
sistemas celulares completos.`],
 ["Como fechar bem", `Explique que ciência trabalha com evidências + limites, e
que o tema é ativo até hoje.`],
  ]
}
};

let current = null;
function setTopic(k){
 const d = DATA[k];
 current = d;
 title.textContent = d.title;
 desc.textContent = d.desc;
 bullets.innerHTML = d.bullets.map(([h, t]) => `<div style="margin:8px
0"><b>${h}</b>: ${t}</div>`).join("");
 toast("Atualizado. Veja as peças acenderem.", 1600);
}
document.querySelectorAll("[data-topic]").forEach(btn => {
 btn.addEventListener("click", () => setTopic(btn.dataset.topic));
});
function drawPieces(){
 ctx.clearRect(0,0,W,H);
 const bg = ctx.createLinearGradient(0,0,0,H);
 bg.addColorStop(0, "rgba(0,0,0,0.25)");
 bg.addColorStop(1, "rgba(255,255,255,0.03)");
 ctx.fillStyle = bg;
 ctx.fillRect(0,0,W,H);
 const items = [
 { key:"compartimento", label:"Compartimento (membrana)" },
 { key:"energia", label:"Metabolismo / Energia" },
 { key:"informacao", label:"Informação (genes/RNA)" },
 { key:"replicacao", label:"Replicação + variação" },
 ];
 const pad = 18*DPR;
 const cardH = (H - pad*2 - 12*DPR*3) / 4;
 const cardW = W - pad*2;
 ctx.font = `${14*DPR}px ui-sans-serif, system-ui`;
 ctx.textBaseline = "middle";
 items.forEach((it, i) => {
 const x = pad;
 const y = pad + i*(cardH + 12*DPR);
 const score = current ? (current.score[it.key] ?? 0.15) : 0.12;
 // frame
 ctx.fillStyle = "rgba(255,255,255,0.04)";
 ctx.strokeStyle = "rgba(255,255,255,0.12)";
 ctx.lineWidth = 1.2*DPR;
 roundRect(ctx, x,y, cardW, cardH, 16*DPR, true, true);
 // bar
 const bw = (cardW - 18*DPR*2) * score;
 const gx = x + 18*DPR;
 const gy = y + cardH*0.58;
 const grad = ctx.createLinearGradient(gx,0,gx + bw,0);
 grad.addColorStop(0, "rgba(124,247,255,0.55)");
 grad.addColorStop(1, "rgba(179,140,255,0.55)");
 ctx.fillStyle = grad;
 roundRect(ctx, gx, gy, bw, 10*DPR, 999*DPR, true, false);
 ctx.fillStyle = "rgba(233,236,255,0.90)";
 ctx.fillText(it.label, x + 18*DPR, y + cardH*0.30);
 ctx.fillStyle = "rgba(233,236,255,0.75)";
 ctx.fillText(`${Math.round(score*100)}%`, x + cardW - 52*DPR, y + cardH*0.30);
 });
 requestAnimationFrame(drawPieces);
}
function roundRect(ctx, x,y,w,h,r, fill, stroke){
 ctx.beginPath();
 ctx.moveTo(x+r,y);
 ctx.arcTo(x+w,y,x+w,y+h,r);
 ctx.arcTo(x+w,y+h,x,y+h,r);
 ctx.arcTo(x,y+h,x,y,r);
 ctx.arcTo(x,y,x+w,y,r);
 if(fill) ctx.fill();
 if(stroke) ctx.stroke();
}
drawPieces();
toast("Clique em uma hipótese para começar.", 2200);