// Lever exposes a public, unauthenticated JSON endpoint per company:
//   https://api.lever.co/v0/postings/{company}?mode=json
// The company slug is what appears in their Lever job board URL
// (jobs.lever.co/<slug>).

const axios = require("axios");

// Add/remove companies here as you find more that use Lever instead of
// Greenhouse. Some overlap with the Greenhouse list is fine -- a 404 just
// means that company isn't on this ATS.
const COMPANIES = ["clio"];

async function fetchLeverForCompany(company) {
  const url = `https://api.lever.co/v0/postings/${company}?mode=json`;
  try {
    const res = await axios.get(url, { timeout: 10000 });
    return (res.data || []).map((job) => normalize(job, company));
  } catch (err) {
    console.error(`[lever] failed for "${company}":`, err.message);
    return [];
  }
}

function normalize(job, company) {
  const location = job.categories?.location || "";
  const remote = /remote/i.test(location) || /remote/i.test(job.text || "");
  return {
    title: job.text || "",
    company,
    location,
    remote,
    url: job.hostedUrl,
    id: `lever-${job.id}`,
    source: "lever",
    description: job.descriptionPlain || job.description || "",
  };
}

async function fetchLever() {
  const results = [];
  for (const company of COMPANIES) {
    const jobs = await fetchLeverForCompany(company);
    results.push(...jobs);
  }
  return results;
}

module.exports = { fetchLever, COMPANIES };
