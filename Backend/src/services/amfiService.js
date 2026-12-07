const AMFI_NAV_URL = "https://www.amfiindia.com/spages/NAVAll.txt";

let cachedAmfiData = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

async function getAmfiData() {
  const now = Date.now();
  if (cachedAmfiData && now - cacheTimestamp < CACHE_TTL_MS) {
    return cachedAmfiData;
  }

  const res = await fetch(AMFI_NAV_URL);
  const text = await res.text();
  const lines = text.split("\n");

  const parsed = [];
  for (const line of lines) {
    if (!line.includes(";")) continue;
    const parts = line.split(";");
    if (parts.length < 5) continue;

    parsed.push({
      schemeCode: parts[0].trim(),
      isinGrowth: (parts[1] || "").trim().replace(/-/g, ""),
      isinReinvestment: (parts[2] || "").trim().replace(/-/g, ""),
      schemeName: parts[3].trim(),
      nav: parseFloat(parts[4].trim()),
      date: (parts[5] || "").trim(),
    });
  }

  cachedAmfiData = parsed;
  cacheTimestamp = now;
  return parsed;
}

async function lookupFundByName(fundName) {
  try {
    const searchName =
      typeof fundName === "string" ? fundName.toLowerCase().trim() : "";
    if (!searchName) return null;

    const data = await getAmfiData();
    const searchWords = searchName.split(/\s+/).filter(Boolean);
    if (searchWords.length === 0) return null;

    let bestMatch = null;
    let bestScore = 0;

    for (const entry of data) {
      const name = entry.schemeName.toLowerCase();
      if (!name.includes("growth")) continue;

      const matchCount = searchWords.filter((w) => name.includes(w)).length;
      const score = matchCount / searchWords.length;

      if (score > bestScore) {
        bestScore = score;
        bestMatch = entry;
      }
    }

    if (bestMatch && bestScore >= 0.5) {
      const isin = bestMatch.isinGrowth || bestMatch.isinReinvestment;
      if (isin && /^[A-Z0-9]{12}$/.test(isin)) {
        return {
          schemeCode: bestMatch.schemeCode,
          isin,
          schemeName: bestMatch.schemeName,
          nav: bestMatch.nav,
          date: bestMatch.date,
        };
      }
    }

    return null;
  } catch (error) {
    console.error("AMFI lookup failed:", error);
    return null;
  }
}

async function fetchKuveraFundDetails(fundName) {
  const mfMatch = await lookupFundByName(fundName);
  if (!mfMatch?.isin) return null;

  try {
    const response = await fetch(
      `https://mf.captnemo.in/kuvera/${mfMatch.isin}`,
    );
    if (!response.ok) return null;
    const mfdata = await response.json();
    return Array.isArray(mfdata) && mfdata[0] ? mfdata[0] : null;
  } catch (error) {
    console.error("Failed to fetch mutual fund data:", error);
    return null;
  }
}

async function getNavBySchemeCode(schemeCode) {
  try {
    const data = await getAmfiData();
    const entry = data.find((d) => d.schemeCode === schemeCode);
    return entry ? entry.nav : null;
  } catch (error) {
    console.error("NAV lookup by scheme code failed:", error);
    return null;
  }
}

async function getNavBatch(schemeCodes) {
  try {
    const data = await getAmfiData();
    const navMap = new Map();

    for (const entry of data) {
      if (schemeCodes.includes(entry.schemeCode)) {
        navMap.set(entry.schemeCode, entry.nav);
      }
    }

    return navMap;
  } catch (error) {
    console.error("Batch NAV lookup failed:", error);
    return new Map();
  }
}

module.exports = {
  lookupFundByName,
  fetchKuveraFundDetails,
  getNavBySchemeCode,
  getNavBatch,
};
