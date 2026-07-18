// Job Bank Canada doesn't publish a documented public JSON API for
// third-party developers (their real-time XML feed program is a formal
// partnership agreement for job boards, not a self-serve API key).
//
// What IS public and requires no key: every saved search on jobbank.gc.ca
// has an "RSS Job Feed" link, e.g.
//   https://www.jobbank.gc.ca/jobsearch/feed/jobSearchRSSfeed?dkw=<keyword>&sort=D&rows=100
// This is confirmed working as of build time. It's an Atom feed, parsed
// generically below with rss-parser so small field-name differences don't
// break things. If Job Bank changes this endpoint, this is the file to fix.

const Parser = require("rss-parser");
const parser = new Parser();

const BASE_URL = "https://www.jobbank.gc.ca/jobsearch/feed/jobSearchRSSfeed";

// One query per broad term rather than one combined query -- Job Bank's
// keyword search doesn't reliably OR multiple phrases together.
const QUERIES = [
  "software engineer",
  "software developer",
  "data analyst",
  "UI designer",
  "UX designer",
  "machine learning",
  "bioinformatics",
];

async function fetchJobBankResults(keyword) {
  const url = `${BASE_URL}?dkw=${encodeURIComponent(keyword)}&sort=D&rows=50&fage=2`;
  try {
    const feed = await parser.parseURL(url);
    return feed.items || [];
  } catch (err) {
    console.error(`[jobbank] failed for query "${keyword}":`, err.message);
    return [];
  }
}

function normalize(item) {
  const title = item.title || "";
  // Job Bank titles often look like "job title - Location - Job Bank"
  // Location isn't cleanly separated in the feed, so we lean on the
  // description/summary text for location + remote signals instead.
  const description = item.summary || item.contentSnippet || item.content || "";
  const remote = /remote/i.test(`${title} ${description}`);

  return {
    title,
    company: "See posting (Job Bank)",
    location: description,
    remote,
    url: item.link,
    id: item.guid || item.link,
    source: "jobbank",
    description,
  };
}

async function fetchJobBank() {
  const results = [];
  for (const keyword of QUERIES) {
    const items = await fetchJobBankResults(keyword);
    results.push(...items.map(normalize));
  }
  return results;
}

module.exports = { fetchJobBank };
