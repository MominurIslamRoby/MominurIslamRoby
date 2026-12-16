import { mkdir, writeFile } from "node:fs/promises";
import { Buffer } from "node:buffer";
import config from "./config.json" with { type: "json" };

const out = "profile/data";
await mkdir(out, { recursive: true });
const headers = {
  "User-Agent": "MominurIslamRoby-profile",
  "Accept": "application/vnd.github+json",
  ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {})
};
async function api(url) {
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`GitHub API ${response.status}: ${url}`);
  return response.json();
}
const [user, repos] = await Promise.all([
  api(`https://api.github.com/users/${config.username}`),
  api(`https://api.github.com/users/${config.username}/repos?per_page=100&type=owner&sort=updated`)
]);
const visibleRepos = repos.filter(repo => !repo.fork);
const languageTotals = {};
await Promise.all(visibleRepos.map(async repo => {
  try {
    const languages = await api(repo.languages_url);
    for (const [name, bytes] of Object.entries(languages)) languageTotals[name] = (languageTotals[name] || 0) + bytes;
  } catch {}
}));
const totalBytes = Object.values(languageTotals).reduce((a,b)=>a+b,0) || 1;
const languageShares = Object.entries(languageTotals)
  .map(([name,bytes])=>({name,bytes,percent:Math.round(bytes/totalBytes*100)}))
  .sort((a,b)=>b.bytes-a.bytes).slice(0,8);

let calendar = null;
if (process.env.GITHUB_TOKEN) {
  try {
    const year = new Date().getUTCFullYear();
    const query = `query($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){contributionsCollection(from:$from,to:$to){contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`;
    const from = `${year}-01-01T00:00:00Z`;
    const to = `${year}-12-31T23:59:59Z`;
    const response = await fetch("https://api.github.com/graphql", {
      method:"POST",
      headers:{...headers,"Content-Type":"application/json"},
      body:JSON.stringify({query,variables:{login:config.username,from,to}})
    });
    const body = await response.json();
    calendar = body.data?.user?.contributionsCollection?.contributionCalendar || null;
  } catch {}
}
const stats = {
  repositories: visibleRepos.length,
  stars: visibleRepos.reduce((sum,repo)=>sum+(repo.stargazers_count||0),0),
  followers: user.followers,
  publicGists: user.public_gists
};
const data = {
  fetchedAt:new Date().toISOString(),
  user:{name:config.fullName,login:user.login,avatarUrl:user.avatar_url,followers:user.followers,publicRepos:user.public_repos,publicGists:user.public_gists},
  stats,
  languages:languageShares,
  contributionCalendar:calendar,
  projects:config.projects
};
await writeFile(`${out}/github.json`,JSON.stringify(data,null,2)+"\n");
if(user.avatar_url){
  try{
    const imageResponse=await fetch(user.avatar_url,{headers:{"User-Agent":"MominurIslamRoby-profile"}});
    if(imageResponse.ok) await writeFile(`${out}/avatar.png`,Buffer.from(await imageResponse.arrayBuffer()));
  }catch{}
}
console.log(`Fetched GitHub data for @${config.username}: ${visibleRepos.length} public non-fork repositories.`);
