// Greenhouse exposes a public, unauthenticated JSON endpoint per company:
//   https://boards-api.greenhouse.io/v1/boards/{board_token}/jobs?content=true
// The board_token is usually the company's name as it appears in their
// Greenhouse job board URL (check boards.greenhouse.io/<token>).

const axios = require("axios");

// Add/remove companies here as you find more you're interested in.
const COMPANIES = ["clio", "shopify", "autodesk", "hootsuite"];

async function fetchGreenhouseForCompany(company) {
  const url = `https://boards-api.greenhouse.io/v1/boards/${company}/jobs?content=true`;
  try {
    const res = await axios.get(url, { timeout: 10000 });
    return (res.data.jobs || []).map((job) => normalize(job, company));
  } catch (err) {
    // 404 just means that company isn't on Greenhouse (or wrong token) --
    // not worth crashing the run over.
    console.error(`[greenhouse] failed for "${company}":`, err.message);
    return [];
  }
}

function normalize(job, company) {
  const location = job.location?.name || "";
  const remote = /remote/i.test(location) || /remote/i.test(job.title);
  return {
    title: job.title || "",
    company,
    location,
    remote,
    url: job.absolute_url,
    id: `greenhouse-${job.id}`,
    source: "greenhouse",
    description: job.content || "",
  };
}

async function fetchGreenhouse() {
  const results = [];
  for (const company of COMPANIES) {
    const jobs = await fetchGreenhouseForCompany(company);
    results.push(...jobs);
  }
  return results;
}

module.exports = { fetchGreenhouse, COMPANIES };
