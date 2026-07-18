const fs = require("fs");
const path = require("path");

const { fetchJobBank } = require("./sources/jobbank");
const { fetchGreenhouse } = require("./sources/greenhouse");
const { fetchLever } = require("./sources/lever");
const { fetchJSearch } = require("./sources/jsearch");
const { matchesCriteria } = require("./filters");
const { notifyNewJobs } = require("./notify");

const SEEN_JOBS_PATH = path.join(__dirname, "..", "seen-jobs.json");

function loadSeenJobs() {
  try {
    const raw = fs.readFileSync(SEEN_JOBS_PATH, "utf-8");
    return new Set(JSON.parse(raw));
  } catch (err) {
    // File missing or invalid -- start fresh rather than crashing.
    return new Set();
  }
}

function saveSeenJobs(seenSet) {
  const asArray = Array.from(seenSet);
  fs.writeFileSync(SEEN_JOBS_PATH, JSON.stringify(asArray, null, 2));
}

async function fetchAllSources() {
  // Each source is fetched independently and failures are caught inside
  // each source module already, but we double-wrap here so one source
  // throwing unexpectedly (e.g. a network-level error) can't take down
  // the whole run.
  const sourceFetchers = [
    { name: "jobbank", fn: fetchJobBank },
    { name: "greenhouse", fn: fetchGreenhouse },
    { name: "lever", fn: fetchLever },
    { name: "jsearch", fn: fetchJSearch },
  ];

  const results = [];
  for (const { name, fn } of sourceFetchers) {
    try {
      const jobs = await fn();
      console.log(`[${name}] fetched ${jobs.length} postings`);
      results.push(...jobs);
    } catch (err) {
      console.error(`[${name}] source crashed, skipping:`, err.message);
    }
  }
  return results;
}

async function main() {
  const seenJobs = loadSeenJobs();

  const allJobs = await fetchAllSources();
  const matching = allJobs.filter(matchesCriteria);
  const newJobs = matching.filter((job) => job.id && !seenJobs.has(job.id));

  console.log(
    `Fetched ${allJobs.length} total, ${matching.length} matched criteria, ${newJobs.length} are new.`
  );

  if (newJobs.length > 0) {
    await notifyNewJobs(newJobs);
    newJobs.forEach((job) => seenJobs.add(job.id));
    saveSeenJobs(seenJobs);
  }
}

main().catch((err) => {
  console.error("Fatal error in job alert bot:", err);
  process.exit(1);
});
