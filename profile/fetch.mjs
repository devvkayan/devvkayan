import fs from "node:fs/promises";
import path from "node:path";

const configPath = path.resolve("profile/config.json");
const outPath = path.resolve("profile/data/github.json");

const config = JSON.parse(await fs.readFile(configPath, "utf8"));
const username = config.username;
const token = process.env.GITHUB_TOKEN;

if (!token) {
  console.log("GITHUB_TOKEN não definido — usando dados de exemplo ao renderizar.");
  process.exit(0);
}

const query = `
query($login: String!) {
  user(login: $login) {
    followers { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, orderBy: {field: UPDATED_AT, direction: DESC}) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
          edges {
            size
            node { name }
          }
        }
      }
    }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
`;

const res = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "User-Agent": "devvkayan-profile-cards",
  },
  body: JSON.stringify({ query, variables: { login: username } }),
});

if (!res.ok) {
  console.error(`GitHub GraphQL erro HTTP ${res.status}: ${await res.text()}`);
  process.exit(1);
}

const json = await res.json();
if (json.errors) {
  console.error("GitHub GraphQL errors:", JSON.stringify(json.errors, null, 2));
  process.exit(1);
}

const user = json.data.user;
const cc = user.contributionsCollection;
const repos = user.repositories.nodes;

const stars = repos.reduce((acc, r) => acc + (r.stargazerCount || 0), 0);

const langMap = new Map();
for (const r of repos) {
  for (const edge of r.languages?.edges || []) {
    const name = edge.node.name;
    langMap.set(name, (langMap.get(name) || 0) + edge.size);
  }
}

const languages = [...langMap.entries()]
  .sort((a, b) => b[1] - a[1])
  .map(([name, size]) => ({ name, size }));

const data = {
  fetchedAt: new Date().toISOString(),
  sample: false,
  stats: {
    commits: (cc.totalCommitContributions || 0) + (cc.restrictedContributionsCount || 0),
    prs: cc.totalPullRequestContributions || 0,
    issues: cc.totalIssueContributions || 0,
    stars,
    repos: user.repositories.totalCount || 0,
    followers: user.followers.totalCount || 0,
  },
  languages,
  calendar: cc.contributionCalendar,
};

await fs.mkdir(path.dirname(outPath), { recursive: true });
await fs.writeFile(outPath, JSON.stringify(data, null, 2), "utf8");
console.log(`Dados reais salvos em ${outPath}`);
