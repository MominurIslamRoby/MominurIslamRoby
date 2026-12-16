import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { Buffer } from "node:buffer";
import config from "./config.json" with { type: "json" };

const data = JSON.parse(await readFile("profile/data/github.json", "utf8"));
const out = "profile/cards";
await mkdir(out, { recursive: true });
const themes = {
  dark: { bg:"#10131B", panel:"#171C27", border:"#293244", text:"#F4F6FB", muted:"#A7B1C2", accent:"#FF4658", soft:"#321D29", grid:"#252C39" },
  light:{ bg:"#F5F7FB", panel:"#FFFFFF", border:"#DFE5EF", text:"#182033", muted:"#657187", accent:"#D91F3D", soft:"#FCE8EC", grid:"#E9EDF4" }
};
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const text = (x,y,value,size=18,color="text",weight=400,extra="") =>
  `<text x="${x}" y="${y}" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="${size}" font-weight="${weight}" fill="{${color}}" ${extra}>${esc(value)}</text>`;
const rect = (x,y,w,h,fill="panel",stroke="border",r=16) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="{${fill}}" stroke="{${stroke}}"/>`;
function start(w,h,t){
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
 <defs><linearGradient id="glow" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${t.accent}" stop-opacity=".25"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></linearGradient></defs>
 <rect width="100%" height="100%" rx="24" fill="${t.bg}"/><rect x="1" y="1" width="${w-2}" height="${h-2}" rx="23" fill="none" stroke="${t.border}"/>
 <style>text{letter-spacing:.1px}</style>`.replaceAll("{text}",t.text).replaceAll("{muted}",t.muted).replaceAll("{accent}",t.accent).replaceAll("{panel}",t.panel).replaceAll("{border}",t.border).replaceAll("{soft}",t.soft).replaceAll("{grid}",t.grid);
}
async function save(name,draw){
 for(const [mode,t] of Object.entries(themes)){
  const {w,h,body}=draw(t);
  const svg=(start(w,h,t)+body+"</svg>").replaceAll("{text}",t.text).replaceAll("{muted}",t.muted).replaceAll("{accent}",t.accent).replaceAll("{panel}",t.panel).replaceAll("{border}",t.border).replaceAll("{soft}",t.soft).replaceAll("{grid}",t.grid);
  await writeFile(`${out}/${name}.${mode}.svg`,svg);
 }
}
const avatarPath="profile/data/avatar.png";
let avatar="";
if(existsSync(avatarPath)){
 const b=await readFile(avatarPath);
 avatar=`<image href="data:image/png;base64,${b.toString("base64")}" x="62" y="55" width="260" height="260" preserveAspectRatio="xMidYMid slice" clip-path="url(#portrait)"/>`;
}
await save("header",t=>({w:1280,h:390,body:`
 <defs><clipPath id="portrait"><circle cx="192" cy="185" r="130"/></clipPath></defs>
 <circle cx="192" cy="185" r="143" fill="url(#glow)"/><circle cx="192" cy="185" r="134" fill="${t.soft}" stroke="${t.accent}" stroke-width="3"/>
 ${avatar || `<text x="192" y="205" text-anchor="middle" font-size="76" font-weight="800" fill="${t.accent}">MR</text>`}
 <text x="390" y="140" font-size="47" font-weight="800" fill="${t.text}">${esc(config.fullName)}</text>
 <rect x="392" y="164" width="82" height="5" rx="2" fill="${t.accent}"/>
 <text x="390" y="215" font-size="23" font-weight="600" fill="${t.accent}">${esc(config.role)}</text>
 <text x="390" y="255" font-size="18" fill="${t.muted}">${esc(config.location)}  •  Building useful digital experiences</text>
 <text x="390" y="310" font-size="13" font-weight="700" letter-spacing="2" fill="${t.muted}">DEVELOPMENT  /  ARTIFICIAL INTELLIGENCE  /  PROBLEM SOLVING</text>
 <g opacity=".75">${Array.from({length:7},(_,r)=>Array.from({length:18},(_,c)=>`<rect x="${900+c*18}" y="${65+r*18}" width="11" height="11" rx="3" fill="${(r+c)%4===0?t.accent:t.grid}" opacity="${.35+((r*3+c)%5)*.12}"/>`).join("")).join("")}</g>
 `}));
await save("about",t=>({w:1280,h:270,body:`
 ${text(38,48,"01  /  ABOUT ME",19,"accent",800)}
 ${text(38,95,"I turn ideas into practical, reliable software.",29,"text",750)}
 ${text(38,139,"Full-stack development, desktop applications and AI-powered solutions.",18,"muted")}
 ${text(38,181,"I enjoy learning new technologies, solving real-world problems and building",17,"muted")}
 ${text(38,210,"products with thoughtful user experiences.",17,"muted")}
 ${rect(910,75,320,145,"soft","border",16)}
 ${text(940,116,"CURRENT FOCUS",13,"accent",800)}
 ${text(940,151,"Full-stack + AI",24,"text",700)}
 ${text(940,184,"Learn  •  Build  •  Improve",14,"muted")}
 `}));
await save("stats",t=>{
 const s=[["PUBLIC REPOSITORIES",data.stats.repositories],["TOTAL STARS",data.stats.stars],["FOLLOWERS",data.user.followers],["PUBLIC GISTS",data.user.publicGists]];
 return {w:1280,h:230,body:`
 ${text(38,48,"02  /  GITHUB AT A GLANCE",19,"accent",800)}
 ${s.map(([label,value],i)=>{const x=38+i*310;return `${rect(x,75,286,112,"panel","border",15)}${text(x+20,112,label,12,"muted",700)}${text(x+20,158,value,34,"text",800)}`;}).join("")}
 ${text(40,215,"Live public profile data • refreshed automatically",12,"muted")}
 `};
});
await save("projects",t=>({w:1280,h:490,body:`
 ${text(38,48,"03  /  SELECTED PROJECTS",19,"accent",800)}
 ${config.projects.map((p,i)=>{const x=38+(i%2)*610,y=72+Math.floor(i/2)*128;return `
 ${rect(x,y,582,108,"panel","border",15)}
 <circle cx="${x+30}" cy="${y+31}" r="13" fill="${t.soft}" stroke="${t.accent}"/>
 <text x="${x+30}" y="${y+36}" text-anchor="middle" font-size="13" font-weight="800" fill="${t.accent}">${i+1}</text>
 <text x="${x+56}" y="${y+36}" font-size="19" font-weight="750" fill="${t.text}">${esc(p.name)}</text>
 <text x="${x+22}" y="${y+67}" font-size="13" fill="${t.muted}">${esc(p.description.slice(0,75))}</text>
 <text x="${x+22}" y="${y+91}" font-size="11" font-weight="700" fill="${t.accent}">${esc(p.language)}  •  ${esc(p.tags.join("  /  "))}</text>`;}).join("")}
 `}));
await save("activity",t=>{
 const days=data.contributionCalendar?.weeks?.flatMap(w=>w.contributionDays)||[];
 const cells=days.slice(-364);
 const grid=cells.length?cells.map((d,i)=>{const x=40+(i%52)*23,y=78+Math.floor(i/52)*22;const level=d.contributionCount===0?0:d.contributionCount<3?1:d.contributionCount<6?2:d.contributionCount<10?3:4;const fills=[t.grid,"#6F2738","#B72B45",t.accent,"#FF8A98"];return `<rect x="${x}" y="${y}" width="16" height="15" rx="3" fill="${fills[level]}"><title>${esc(d.date)}: ${d.contributionCount} contributions</title></rect>`;}).join(""):"";
 return {w:1280,h:250,body:`
 ${text(38,48,"04  /  CONTRIBUTION ACTIVITY",19,"accent",800)}
 ${cells.length?grid:`<text x="40" y="115" font-size="17" fill="${t.muted}">Contribution calendar is not available yet. Check GitHub activity directly.</text>`}
 ${text(40,228,data.contributionCalendar?`${data.contributionCalendar.totalContributions} contributions in 2026`:"Contribution data unavailable",13,"muted")}
 `};
});
await save("footer",t=>({w:1280,h:105,body:`
 <text x="40" y="44" font-size="16" font-weight="700" fill="${t.accent}">Thanks for visiting my GitHub profile.</text>
 <text x="40" y="73" font-size="13" fill="${t.muted}">Open to learning, collaboration and building meaningful products.</text>
 <text x="1235" y="62" text-anchor="end" font-size="12" fill="${t.muted}">@${esc(config.username)}</text>
 `}));
console.log("Rendered six polished profile cards in dark and light themes.");
