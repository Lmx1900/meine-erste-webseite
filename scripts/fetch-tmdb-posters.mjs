import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = path.join(root, "script.js");
const envPath = path.join(root, ".env.local");
const outputDirectory = path.join(root, "assets", "posters");
const imageBase = "https://image.tmdb.org/t/p/w500";

function parseApiKey(contents) {
    const line = contents.split(/\r?\n/).find((entry) => /^\s*TMDB_API_KEY\s*=/.test(entry));
    if (!line) return "";
    return line.slice(line.indexOf("=") + 1).trim().replace(/^['"]|['"]$/g, "");
}

function readFilmSection(source, declaration, endDeclaration) {
    const start = source.indexOf(declaration);
    const end = source.indexOf(endDeclaration, start);
    if (start < 0 || end < 0) throw new Error(`Filmdatenbereich ${declaration} in script.js nicht gefunden.`);
    return source.slice(start, end);
}

function extractFilms(source) {
    const sections = [
        readFilmSection(source, "const films = [", "const posterIllustrations"),
        readFilmSection(source, "const watchlist = [", "const requiredElements")
    ];
    const byId = new Map();
    for (const section of sections) {
        for (const match of section.matchAll(/\{\s*id:\s*"([^"]+)"\s*,\s*title:\s*"((?:[^"\\]|\\.)*)"\s*,\s*year:\s*(\d{4})/g)) {
            if (!byId.has(match[1])) byId.set(match[1], { id: match[1], title: match[2], year: Number(match[3]) });
        }
    }
    return [...byId.values()];
}

function normalizeTitle(value) {
    return value.toLocaleLowerCase("de-DE").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function filmScore(film, item) {
    const wanted = normalizeTitle(film.title);
    const title = normalizeTitle(item.title || "");
    const original = normalizeTitle(item.original_title || "");
    const year = Number(item.release_date?.slice(0, 4));
    const titleScore = title === wanted ? 100 : original === wanted ? 94 : title.includes(wanted) || wanted.includes(title) ? 70 : 0;
    const yearScore = year === film.year ? 100 : Math.abs(year - film.year) === 1 ? 35 : 0;
    return titleScore + yearScore + Math.min(Number(item.popularity) || 0, 100) * 0.02 + Math.log1p(Number(item.vote_count) || 0) * 0.1;
}

function posterScore(poster) {
    const ratio = poster.aspect_ratio || (poster.width && poster.height ? poster.width / poster.height : 0);
    const ratioScore = ratio ? Math.max(0, 40 - Math.abs(ratio - 2 / 3) * 100) : 0;
    return Number(poster.vote_average || 0) * 4 + Math.log1p(Number(poster.vote_count) || 0) * 2 + ratioScore + Math.min(Number(poster.width) || 0, 1000) / 100;
}

function languageRank(language) {
    return language === "en" ? 0 : language === null ? 1 : 2;
}

async function tmdbJson(url, apiKey) {
    url.searchParams.set("api_key", apiKey);
    const response = await fetch(url, { headers: { accept: "application/json" } });
    if (!response.ok) throw new Error(`TMDB antwortet mit HTTP ${response.status}.`);
    return response.json();
}

async function main() {
    let apiKey = process.env.TMDB_API_KEY || "";
    if (!apiKey) {
        try {
            apiKey = parseApiKey(await fs.readFile(envPath, "utf8"));
        } catch {
            throw new Error("TMDB_API_KEY fehlt. Lege .env.local mit TMDB_API_KEY=… an.");
        }
    }
    if (!apiKey) throw new Error("TMDB_API_KEY fehlt in .env.local.");

    const source = await fs.readFile(sourcePath, "utf8");
    const films = extractFilms(source);
    const results = [];
    for (const film of films) {
        try {
            const searchUrl = new URL("https://api.themoviedb.org/3/search/movie");
            searchUrl.searchParams.set("query", film.title);
            searchUrl.searchParams.set("year", String(film.year));
            searchUrl.searchParams.set("language", "de-DE");
            const search = await tmdbJson(searchUrl, apiKey);
            const candidates = (search.results || []).map((item) => ({ item, score: filmScore(film, item) })).sort((a, b) => b.score - a.score);
            const chosen = candidates[0];
            if (!chosen || chosen.score < 80) {
                results.push({ ...film, tmdb_id: null, poster_path: null, language: null, image_url: null, status: "fallback: no confident movie match", reason: chosen ? `Best candidate score ${chosen.score.toFixed(1)} below threshold.` : "No search results." });
                continue;
            }
            const imagesUrl = new URL(`https://api.themoviedb.org/3/movie/${chosen.item.id}/images`);
            const imageData = await tmdbJson(imagesUrl, apiKey);
            const posters = (imageData.posters || []).sort((a, b) => languageRank(a.iso_639_1 ?? null) - languageRank(b.iso_639_1 ?? null) || posterScore(b) - posterScore(a));
            const poster = posters[0];
            const second = candidates[1];
            const titleExact = normalizeTitle(chosen.item.title || "") === normalizeTitle(film.title)
                || normalizeTitle(chosen.item.original_title || "") === normalizeTitle(film.title);
            const yearExact = chosen.item.release_date?.slice(0, 4) === String(film.year);
            const confidence = titleExact && yearExact && (!second || chosen.score - second.score >= 20) ? "high" : "review-recommended";
            results.push({
                id: film.id, tmdb_id: chosen.item.id, title: film.title, year: film.year,
                poster_path: poster?.file_path || null, language: poster?.iso_639_1 ?? null,
                image_url: poster ? `${imageBase}${poster.file_path}` : null,
                status: poster ? "selected" : "fallback: no poster",
                confidence,
                candidate_count: candidates.length,
                reason: poster ? `Matched title/year (score ${chosen.score.toFixed(1)}); language priority, then quality score ${posterScore(poster).toFixed(1)}.` : "Matched movie, but no poster was available."
            });
        } catch (error) {
            results.push({ id: film.id, tmdb_id: null, title: film.title, year: film.year, poster_path: null, language: null, image_url: null, status: "fallback: API error", reason: `TMDB request failed (${error.message.replace(/api_key=[^&\s]+/gi, "api_key=[redacted]")}).` });
        }
    }

    await fs.mkdir(outputDirectory, { recursive: true });
    await fs.writeFile(path.join(outputDirectory, "tmdb-posters.json"), `${JSON.stringify(results, null, 2)}\n`, "utf8");
    const counts = { selected: 0, en: 0, neutral: 0, other: 0, fallback: 0, autoResolved: 0, reviewRecommended: 0 };
    results.forEach((entry) => {
        if (entry.status === "selected") {
            counts.selected++;
            if (entry.language === "en") counts.en++;
            else if (entry.language === null) counts.neutral++;
            else counts.other++;
            if (entry.confidence === "review-recommended") counts.reviewRecommended++;
        }
        else counts.fallback++;
        if (entry.candidate_count > 1) counts.autoResolved++;
    });
    console.log(`Summary: ${counts.selected} selected; en ${counts.en}, neutral ${counts.neutral}, other ${counts.other}, fallback ${counts.fallback}; multiple-result searches automatically resolved: ${counts.autoResolved}; lower-confidence selections: ${counts.reviewRecommended}.`);
    const fallbacks = results.filter((item) => item.status !== "selected");
    const lowerConfidence = results.filter((item) => item.confidence === "review-recommended");
    if (fallbacks.length) console.log(`Fallbacks: ${fallbacks.map((entry) => `${entry.title} (${entry.year})`).join(", ")}`);
    if (lowerConfidence.length) console.log(`Lower confidence (automatically selected): ${lowerConfidence.map((entry) => entry.title).join(", ")}`);
    else console.log("Lower confidence: none.");
    if (!fallbacks.length) {
        console.log("Fallbacks: none.");
    }
}

main().catch((error) => {
    console.error(`[TMDB-Posterimport] ${error.message}`);
    process.exitCode = 1;
});
