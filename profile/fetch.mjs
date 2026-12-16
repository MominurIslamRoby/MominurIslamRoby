import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import config from "./config.json" with { type: "json" };

const out = "profile/data";
await mkdir(out, { recursive: true });
const headers = { "User-Agent": "MominurIslamRoby-profile-cards", "Accept": "application/vnd.github+json" };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function api(url) {
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`GitHub API ${response.status}: ${url}`);
  return response.json();
}
const username = config.username;
const [user, repos, events] = await Promise.all([
  api(`https://api.github.com/users/${username}`),
  api(`https://api.github.com/users/${username}/repos?per_page=100&type=owner&sort=updated`),
  api(`https://api.github.com/users/${username}/events/public?per_page=100`).catch(() => [])
]);

const visibleRepos = repos.filter(r => !r.fork);
const stars = visibleRepos.reduce((n, r) => n + (r.stargazers_count || 0), 0);
const languages = {};
for (const repo of visibleRepos) {
  if (!repo.fork && repo.language) languages[repo.language] = (languages[repo.language] || 0) + Math.max(1, repo.size || 1);
}
const totalLanguageBytes = Object.values(languages).reduce((a,b)=>a+b,0) || 1;
const languageShares = Object.entries(languages)
  .map(([name,bytes])=>({name,bytes,percent:Math.round(bytes/totalLanguageBytes*100)}))
  .sort((a,b)=>b.bytes-a.bytes).slice(0,8);

const pushes = events.filter(e => e.type === "PushEvent").length;
const createdPrs = events.filter(e => e.type === "PullRequestEvent" && e.payload?.action === "opened").length;
const contributions = {};
for (const event of events) {
  const day = event.created_at?.slice(0,10);
  if (day) contributions[day] = (contributions[day] || 0) + 1;
}

let pullRequests = null;
try {
  const q = encodeURIComponent(`author:${username} type:pr`);
  const result = await api(`https://api.github.com/search/issues?q=${q}&per_page=1`);
  pullRequests = result.total_count;
} catch {}
let issues = null;
try {
  const q = encodeURIComponent(`author:${username} type:issue`);
  const result = await api(`https://api.github.com/search/issues?q=${q}&per_page=1`);
  issues = result.total_count;
} catch {}

let calendar = null;
if (process.env.GITHUB_TOKEN) {
  try {
    const query = `query($login:String!){user(login:$login){contributionsCollection(from:"2026-01-01T00:00:00Z",to:"2026-12-31T23:59:59Z"){contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`;
    const response = await fetch("https://api.github.com/graphql", {
      method:"POST", headers:{...headers,"Content-Type":"application/json"},
      body:JSON.stringify({query,variables:{login:username}})
    });
    const body = await response.json();
    calendar = body.data?.user?.contributionsCollection?.contributionCalendar || null;
  } catch {}
}

const data = {
  fetchedAt:new Date().toISOString(),
  user:{name:user.name || config.fullName,login:user.login,avatarUrl:user.avatar_url,followers:user.followers,publicRepos:user.public_repos,publicGists:user.public_gists},
  stats:{repositories:visibleRepos.length,stars,pushesLast90Days:pushes,prs:pullRequests,issues,openedPrEvents:createdPrs},
  languages:languageShares,
  publicActivityByDay:contributions,
  contributionCalendar:calendar,
  projects:config.projects.filter(p=>!p.private).map(p=>p)
};
await writeFile(`${out}/github.json`, JSON.stringify(data,null,2)+"\n");
if (user.avatar_url) {
  try {
    const imageResponse = await fetch(user.avatar_url, {headers:{"User-Agent":"MominurIslamRoby-profile-cards"}});
    if (imageResponse.ok) await writeFile(`${out}/avatar.png`, Buffer.from(await imageResponse.arrayBuffer()));
  } catch {}
}
console.log(`Fetched public GitHub data for @${username}; ${visibleRepos.length} public non-fork repositories.`);
