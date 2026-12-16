import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { Buffer } from "node:buffer";
import config from "./config.json" with { type: "json" };

const data = JSON.parse(await readFile("profile/data/github.json","utf8"));
const out = "profile/cards";
await mkdir(out,{recursive:true});
const themes = {
 dark:{bg:"#140A0B",border:"#2E1A1C",text:"#FBF3EC",muted:"#A98F8B",empty:"#24100F",mid:"#9A1218",accent:"#E1141A",bright:"#FF5A5E"},
 light:{bg:"#FBF3EC",border:"#EAD3CC",text:"#1E0B0C",muted:"#7A5E5A",empty:"#F1E2DD",mid:"#F08A80",accent:"#E1141A",bright:"#9A0B10"}
};
const esc = s => String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));
const svgStart = (w,h,t) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><style>
@keyframes pop{0%,8%{opacity:0;transform:translateY(7px)}22%,78%{opacity:1;transform:translateY(0)}92%,100%{opacity:0}}
@keyframes sweep{0%,15%{opacity:0;transform:translateX(-40px)}35%,75%{opacity:.55;transform:translateX(500px)}100%{opacity:0;transform:translateX(800px)}}
.tile{animation:pop 12s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@media(prefers-reduced-motion:reduce){.tile{animation:none;opacity:1;transform:none}.sweep{display:none}}
</style></defs><rect width="100%" height="100%" rx="22" fill="${t.bg}"/><rect x="1" y="1" width="${w-2}" height="${h-2}" rx="21" fill="none" stroke="${t.border}"/> `;
const svgEnd = `</svg>`;
function squareGrid(x,y,cols,rows,size,gap,t,seed=0){
 let s="";
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
  const v=(r*17+c*13+seed*7)%19, color=v<3?t.empty:v<8?t.mid:v<14?t.accent:t.bright;
  s+=`<rect class="tile" style="animation-delay:${((r*cols+c)%90)*.035}s" x="${x+c*(size+gap)}" y="${y+r*(size+gap)}" width="${size}" height="${size}" rx="2.4" fill="${color}"/>`;
 }
 return s;
}
function card(name,render){for(const [mode,t] of Object.entries(themes)){const body=render(t);const w=body.w,h=body.h;writeFile(`${out}/${name}.${mode}.svg`,svgStart(w,h,t)+body.content+svgEnd);}}
const avatarPath="profile/data/avatar.png";
let avatar="";
if(existsSync(avatarPath)){const b=await readFile(avatarPath);avatar=`<image href="data:image/png;base64,${b.toString("base64")}" x="52" y="48" width="300" height="300" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatarClip)"/>`;}
card("header",t=>({w:1280,h:420,content:`<defs><clipPath id="avatarClip"><circle cx="202" cy="198" r="150"/></clipPath></defs><circle cx="202" cy="198" r="154" fill="${t.accent}" opacity=".2"/>${avatar || squareGrid(65,65,16,16,16,3,t,4)}<text x="430" y="158" font-family="monospace" font-size="70" font-weight="800" letter-spacing="5" fill="${t.text}">${esc(config.name)}</text><rect class="sweep" x="425" y="90" width="330" height="90" fill="${t.bright}" opacity=".18"/><text x="434" y="220" font-family="monospace" font-size="23" fill="${t.accent}">${esc(config.role)}</text><text x="434" y="264" font-family="monospace" font-size="19" fill="${t.muted}">${esc(config.location)} · Building useful software</text><text x="434" y="330" font-family="monospace" font-size="14" fill="${t.muted}">FULL-STACK DEVELOPMENT  /  AI  /  OPEN SOURCE</text>${squareGrid(930,270,22,5,10,4,t,9)}`}));
const aboutLines=["Building practical full-stack applications","Exploring machine learning and explainable AI","Developing tools that solve real-world problems","Learning, shipping and improving every day"];
card("about",t=>({w:1280,h:260,content:`<text x="42" y="52" font-family="monospace" font-size="20" fill="${t.accent}">$ git log --graph --oneline</text><path d="M55 80 V220" stroke="${t.accent}" stroke-width="3" stroke-linecap="round"/>${aboutLines.map((line,i)=>`<circle cx="55" cy="${100+i*38}" r="6" fill="${t.bright}"/><text x="78" y="${105+i*38}" font-family="monospace" font-size="16" fill="${t.muted}">${["a91c2f1","7bd20e4","c42f18a","d1e8b73"][i]}</text><text x="165" y="${105+i*38}" font-family="monospace" font-size="17" fill="${t.text}">${esc(line)}${i===0?" (HEAD -> main)":""}</text>`).join("")}`}));
card("stack",t=>({w:1280,h:220,content:`<text x="42" y="48" font-family="monospace" font-size="20" fill="${t.accent}">TECH STACK / TOOLBOX</text>${config.stack.map((item,i)=>{const x=42+(i%8)*151,y=72+Math.floor(i/8)*68;return `<rect class="tile" style="animation-delay:${i*.08}s" x="${x}" y="${y}" width="136" height="52" rx="9" fill="${t.empty}" stroke="${t.border}"/><text x="${x+68}" y="${y+32}" text-anchor="middle" font-family="monospace" font-size="14" fill="${t.text}">${esc(item)}</text>`;}).join("")}`}));
const stats=[["PUBLIC REPOS",data.stats.repositories],["STARS",data.stats.stars],["FOLLOWERS",data.user.followers],["PUSH EVENTS / 90D",data.stats.pushesLast90Days],["PULL REQUESTS",data.stats.prs ?? "—"],["ISSUES",data.stats.issues ?? "—"]];
card("stats",t=>({w:630,h:310,content:`<text x="32" y="48" font-family="monospace" font-size="20" fill="${t.accent}">GITHUB / PUBLIC METRICS</text>${stats.map(([label,val],i)=>{const x=32+(i%2)*300,y=85+Math.floor(i/2)*70;const n=Number(val)||0;const blocks=Math.min(8,Math.ceil(Math.log10(n+1)*2));return `<text x="${x}" y="${y}" font-family="monospace" font-size="12" fill="${t.muted}">${label}</text><text x="${x}" y="${y+30}" font-family="monospace" font-size="26" font-weight="bold" fill="${t.text}">${esc(val)}</text>${Array.from({length:blocks},(_,j)=>`<rect class="tile" style="animation-delay:${(i*8+j)*.04}s" x="${x+j*18}" y="${y+39}" width="13" height="8" rx="2" fill="${t.accent}"/>`).join("")}`;}).join("")}<text x="32" y="294" font-family="monospace" font-size="10" fill="${t.muted}">Public GitHub data · fetched ${esc(data.fetchedAt.slice(0,10))}</text>`}));
const langs=data.languages.slice(0,5);
card("languages",t=>({w:630,h:310,content:`<text x="32" y="48" font-family="monospace" font-size="20" fill="${t.accent}">LANGUAGE COMPOSITION</text>${squareGrid(32,76,20,7,20,5,t,11)}<text x="32" y="270" font-family="monospace" font-size="10" fill="${t.muted}">Estimated from public non-fork repository sizes</text>${langs.map((l,i)=>`<circle cx="350" cy="${100+i*32}" r="6" fill="${[t.accent,t.bright,t.mid,t.muted,t.text][i]}"/><text x="368" y="${105+i*32}" font-family="monospace" font-size="14" fill="${t.text}">${esc(l.name)} · ${l.percent}%</text>`).join("")}`}));
const days=data.contributionCalendar?.weeks?.flatMap(w=>w.contributionDays)||Object.entries(data.publicActivityByDay).map(([date,contributionCount])=>({date,contributionCount}));
card("streak",t=>({w:1280,h:230,content:`<text x="42" y="48" font-family="monospace" font-size="20" fill="${t.accent}">CONTRIBUTION ACTIVITY</text>${days.length?days.slice(-364).map((d,i)=>{const x=42+(i%52)*22,y=72+Math.floor(i/52)*22;const fill=d.contributionCount===0?t.empty:d.contributionCount<3?t.mid:d.contributionCount<7?t.accent:t.bright;return `<rect class="tile" style="animation-delay:${(i%90)*.01}s" x="${x}" y="${y}" width="16" height="16" rx="3" fill="${fill}"/>`;}).join(""):squareGrid(42,72,52,7,16,6,t,5)}<text x="42" y="216" font-family="monospace" font-size="12" fill="${t.muted}">${data.contributionCalendar?data.contributionCalendar.totalContributions+" contributions in 2026":"Public events snapshot · full contribution calendar unavailable"}</text>`}));
card("projects",t=>({w:1280,h:320,content:`<text x="42" y="48" font-family="monospace" font-size="20" fill="${t.accent}">SELECTED BUILDS / PROJECTS</text>${config.projects.filter(p=>!p.private).map((p,i)=>{const x=42+(i%2)*610,y=75+Math.floor(i/2)*112;return `<rect x="${x}" y="${y}" width="580" height="92" rx="12" fill="${t.empty}" stroke="${t.border}"/><text x="${x+20}" y="${y+30}" font-family="monospace" font-size="18" font-weight="bold" fill="${t.text}">${esc(p.name)}</text><text x="${x+20}" y="${y+54}" font-family="monospace" font-size="12" fill="${t.muted}">${esc(p.description.slice(0,68))}</text><text x="${x+20}" y="${y+76}" font-family="monospace" font-size="11" fill="${t.accent}">${esc(p.language)} · ${esc(p.tags.join(" / "))}</text>`;}).join("")}`}));
card("footer",t=>({w:1280,h:110,content:`<text x="42" y="42" font-family="monospace" font-size="16" fill="${t.accent}">$ git push origin main</text>${squareGrid(42,60,50,1,14,5,t,14)}<text x="950" y="73" font-family="monospace" font-size="15" fill="${t.muted}">Everything up-to-date ✓</text>`}));
// Generated assets are committed by the workflow after rebasing against the latest main branch.\nconsole.log("Rendered light and dark SVG cards.");
