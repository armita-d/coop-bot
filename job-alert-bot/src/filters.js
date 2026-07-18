// Matching logic shared by every source. Each source normalizes its raw
// results into { title, company, location, remote, url, id, source } before
// calling matchesCriteria().

const ROLE_KEYWORDS = [
  /software\s+engineer/i,
  /\bswe\b/i,
  /software\s+develop(er|ment)/i,
  /data\s+analy(st|tics)/i,
  /\bui\s+design/i,
  /\bux\s+design/i,
  /product\s+design/i,
  /\bai\s+engineer/i,
  /machine\s+learning/i,
  /applied\s+ai/i,
  /\bml\s+engineer/i,
  /bioinformatics/i,
  /computational\s+biology/i,
];

const COOP_KEYWORDS = [
  /co-?op/i,
  /intern(ship)?/i,
  /student/i, // Job Bank tags many co-ops as "student jobs"
];

// Titles that indicate this is NOT an entry-level co-op/intern posting,
// even if it happens to also match a role keyword above.
const EXCLUDE_KEYWORDS = [
  /senior/i,
  /\bsr\.?\b/i,
  /staff/i,
  /principal/i,
  /\blead\b/i,
  /director/i,
  /manager/i,
  /head\s+of/i,
  /\bvp\b/i,
];

const TARGET_CITIES = ["vancouver", "victoria", "toronto"];

function matchesRole(title, description = "") {
  const text = `${title} ${description}`;
  return ROLE_KEYWORDS.some((re) => re.test(text));
}

function isCoop(title, description = "") {
  const text = `${title} ${description}`;
  return COOP_KEYWORDS.some((re) => re.test(text));
}

function isExcluded(title) {
  return EXCLUDE_KEYWORDS.some((re) => re.test(title));
}

function isCanadaRemote(location = "", remote = false) {
  if (!remote) return false;
  const loc = location.toLowerCase();
  // Accept if it's explicitly Canada, or has no country qualifier at all
  // (many co-op boards just say "Remote" and are Canada-only by context).
  return loc.includes("canada") || loc.trim() === "" || loc === "remote";
}

function isTargetCity(location = "") {
  const loc = location.toLowerCase();
  return TARGET_CITIES.some((city) => loc.includes(city));
}

function matchesCriteria(job) {
  const { title, description = "", location = "", remote = false } = job;

  if (!matchesRole(title, description)) return false;
  if (isExcluded(title)) return false;
  if (!isCoop(title, description)) return false;

  if (isCanadaRemote(location, remote)) return true;
  if (isTargetCity(location)) return true;

  return false;
}

module.exports = { matchesCriteria };
