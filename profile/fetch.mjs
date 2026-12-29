import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import config from './config.json' with { type: 'json' }

const token = process.env.GITHUB_TOKEN
if (!token) {
  console.log('No GITHUB_TOKEN. Keeping cached data or using the labelled sample.')
  process.exit(0)
}
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const query = `query($login:String!, $cursor:String) {
  user(login:$login) {
    followers { totalCount }
    contributionsCollection {
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
    repositories(first:50, after:$cursor, privacy:PUBLIC, ownerAffiliations:[OWNER]) {
      totalCount pageInfo { hasNextPage endCursor }
      nodes { stargazerCount isFork languages(first:100, orderBy:{field:SIZE,direction:DESC}) {
        totalSize edges { size node { name } }
      } }
    }
  }
}`
let cursor, data
const languages = new Map()
do {
  const response = await fetch('https://api.github.com/graphql', {
    method:'POST', headers:{ Authorization:'Bearer '+token, 'Content-Type':'application/json' },
    body:JSON.stringify({query, variables:{login:config.username,cursor}})
  })
  if (!response.ok) throw Error('GitHub HTTP '+response.status)
  const {errors, data:result} = await response.json()
  if (errors) throw Error(errors.map(e=>e.message).join(', '))
  const {followers, contributionsCollection:c, repositories:r} = result.user
  data ??= {
    username:config.username, followers:followers.totalCount,
    commits:c.totalCommitContributions, prs:c.totalPullRequestContributions,
    issues:c.totalIssueContributions, repos:r.totalCount, stars:0,
    total:c.contributionCalendar.totalContributions,
    days:c.contributionCalendar.weeks.flatMap(w=>w.contributionDays)
  }
  for (const repo of r.nodes) {
    data.stars += repo.stargazerCount
    if (repo.isFork) continue
    let remaining = repo.languages.totalSize
    for (const {size,node} of repo.languages.edges) {
      languages.set(node.name,(languages.get(node.name)||0)+size)
      remaining -= size
    }
    if (remaining) languages.set('Other',(languages.get('Other')||0)+remaining)
  }
  cursor = r.pageInfo.hasNextPage && r.pageInfo.endCursor
} while (cursor)
mkdirSync('data',{recursive:true})
writeFileSync('data/github.json',JSON.stringify({...data,languages:Object.fromEntries(languages)},null,2))

