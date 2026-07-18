// JSearch (via RapidAPI) aggregates postings from LinkedIn, Indeed,
// Glassdoor, and others through licensed data partnerships -- this is how
// LinkedIn-originated postings show up in your alerts without your bot
// ever touching LinkedIn directly (which would violate their ToS).
//
// Free tier is roughly 200 requests/month. At one query per run, running
// every 2 hours on weekdays 8am-8pm (7 runs/day * 5 days = 35/week), that's
// ~140/month, leaving headroom. We rotate through the query list one at a
// time per run rather than firing them all every run.

const axios = require("axios");

const QUERIES = [
  "software engineer intern Canada",
  "data analyst co-op Canada",
  "UI UX designer intern Canada",
  "machine learning intern Canada",
  "bioinformatics co-op Canada",
];

function pickQueryForThisRun() {
  // Rotate deterministically based on the current hour so consecutive
  // runs cover different queries instead of hammering the same one.
  const hourIndex = Math.floor(Date.now() / (1000 * 60 * 60));
  return QUERIES[hourIndex % QUERIES.length];
}

function normalize(job) {
  const location = [job.job_city, job.job_state, job.job_country]
    .filter(Boolean)
    .join(", ");
  return {
    title: job.job_title || "",
    company: job.employer_name || "Unknown",
    location,
    remote: !!job.job_is_remote,
    url: job.job_apply_link || job.job_google_link,
    id: `jsearch-${job.job_id}`,
    source: "jsearch",
    description: job.job_description || "",
  };
}

async function fetchJSearch() {
  const apiKey = process.env.RAPIDAPI_KEY;
  if (!apiKey) {
    console.warn("[jsearch] RAPIDAPI_KEY not set, skipping this source.");
    return [];
  }

  const query = pickQueryForThisRun();

  try {
    const res = await axios.get("https://jsearch.p.rapidapi.com/search", {
      params: { query, num_pages: 1, country: "ca" },
      headers: {
        "X-RapidAPI-Key": apiKey,
        "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
      },
      timeout: 15000,
    });
    return (res.data.data || []).map(normalize);
  } catch (err) {
    console.error(`[jsearch] failed for query "${query}":`, err.message);
    return [];
  }
}

module.exports = { fetchJSearch };
