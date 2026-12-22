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
        readFilmSection(source, "const films = [", "const watchlist = ["),
        readFilmSection(source, "const watchlist = [", "const requiredElements")
    ];
    const byId = new Map();
    for (const section of sections) {
        for (const line of section.split(/\r?\n/)) {
            const match = line.match(/\{\s*id:\s*"([^"]+)"\s*,\s*title:\s*"((?:[^"\\]|\\.)*)"\s*,\s*year:\s*(\d{4})/);
            if (!match || byId.has(match[1])) continue;
            const genresMatch = line.match(/genres:\s*\[([^\]]*)\]/);
            const genres = genresMatch ? [...genresMatch[1].matchAll(/"([^"]+)"/g)].map((genre) => genre[1]) : [];
            byId.set(match[1], { id: match[1], title: match[2], year: Number(match[3]), genres });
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

function exactTitleMatch(film, item, alternatives = []) {
    const wanted = normalizeTitle(film.title);
    const direct = [item.title, item.original_title].filter(Boolean).some((title) => normalizeTitle(title) === wanted);
    const alternative = alternatives.some((title) => normalizeTitle(title) === wanted);
    const distanceOne = (left, right) => {
        if (Math.abs(left.length - right.length) > 1) return false;
        let edits = 0;
        let a = 0;
        let b = 0;
        while (a < left.length && b < right.length) {
            if (left[a] === right[b]) { a++; b++; continue; }
            if (++edits > 1) return false;
            if (left.length > right.length) a++;
            else if (right.length > left.length) b++;
            else { a++; b++; }
        }
        return edits + (a < left.length || b < right.length ? 1 : 0) <= 1;
    };
    const wantedTokens = wanted.split(" ").filter((token) => token.length >= 4);
    const candidates = [item.title, item.original_title, ...alternatives].filter(Boolean).map(normalizeTitle);
    const near = !direct && !alternative && wantedTokens.length > 0 && candidates.some((candidate) => {
        const tokens = candidate.split(" ").filter((token) => !["the", "a", "an", "of", "on"].includes(token));
        return tokens[0] !== wantedTokens[0] && distanceOne(wantedTokens[0], tokens[0] || "")
            && wantedTokens.every((wantedToken) => tokens.some((token) => distanceOne(wantedToken, token)));
    });
    return { direct, alternative, near, exact: direct || alternative };
}

function detailedFilmScore(film, item, alternatives = []) {
    const titles = exactTitleMatch(film, item, alternatives);
    const year = Number(item.release_date?.slice(0, 4));
    const yearScore = year === film.year ? 140 : Math.abs(year - film.year) === 1 ? 95 : -120;
    const titleScore = titles.direct ? 145 : titles.alternative ? 135 : titles.near ? 125 : filmScore(film, item) < 70 ? 0 : 55;
    const localGenres = new Set((film.genres || []).map(normalizeTitle));
    const tmdbGenres = (item.genres || []).map((genre) => normalizeTitle(genre.name));
    const genreOverlap = tmdbGenres.some((genre) => [...localGenres].some((local) => local.includes(genre) || genre.includes(local))) ? 35 : localGenres.size ? -60 : 0;
    return { score: titleScore + yearScore + genreOverlap + Math.min(Number(item.popularity) || 0, 100) * 0.01 + Math.log1p(Number(item.vote_count) || 0) * 0.05, titles, year, genreOverlap };
}

async function getDetailsAndAlternatives(tmdbId, apiKey) {
    const detailsUrl = new URL(`https://api.themoviedb.org/3/movie/${tmdbId}`);
    detailsUrl.searchParams.set("language", "en-US");
    const alternativesUrl = new URL(`https://api.themoviedb.org/3/movie/${tmdbId}/alternative_titles`);
    const [details, alternatives] = await Promise.all([tmdbJson(detailsUrl, apiKey), tmdbJson(alternativesUrl, apiKey)]);
    const titles = (alternatives.titles || []).map((entry) => entry.title).filter(Boolean);
    return { details, alternatives: titles };
}

async function getBestPoster(tmdbId, apiKey) {
    const imagesUrl = new URL(`https://api.themoviedb.org/3/movie/${tmdbId}/images`);
    const imageData = await tmdbJson(imagesUrl, apiKey);
    const posters = (imageData.posters || []).sort((a, b) => languageRank(a.iso_639_1 ?? null) - languageRank(b.iso_639_1 ?? null) || posterScore(b) - posterScore(a));
    return posters[0] || null;
}

async function reviewLowConfidence(apiKey) {
    const dataPath = path.join(outputDirectory, "tmdb-posters.json");
    const current = JSON.parse(await fs.readFile(dataPath, "utf8"));
    const source = await fs.readFile(sourcePath, "utf8");
    const filmsById = new Map(extractFilms(source).map((film) => [film.id, film]));
    const auditIds = new Set([
        "arrival", "ex-machina", "a-separation", "the-handmaiden", "decision-to-leave", "the-witch",
        "spirited-away", "portrait-of-a-lady-on-fire", "yi-yi", "aftersun", "anatomy-of-a-fall",
        "the-battle-of-algiers", "the-wailing", "wings-of-desire", "the-lives-of-others", "the-worst-person-in-the-world"
    ]);
    const targets = current.filter((entry) => auditIds.has(entry.id));
    const outcomes = [];

    for (const entry of targets) {
        const film = filmsById.get(entry.id);
        if (!film) continue;
        const querySet = new Set([film.title, film.title.replace(/^(?:the|a|an)\s+/i, "")]);
        if (film.id === "the-witch") querySet.add("The VVitch");
        const pool = new Map();
        for (const query of querySet) {
            for (const includeYear of [true, false]) {
                const searchUrl = new URL("https://api.themoviedb.org/3/search/movie");
                searchUrl.searchParams.set("query", query);
                if (includeYear) searchUrl.searchParams.set("year", String(film.year));
                searchUrl.searchParams.set("language", "en-US");
                const search = await tmdbJson(searchUrl, apiKey);
                for (const item of search.results || []) pool.set(item.id, item);
            }
        }
        if (entry.tmdb_id) pool.set(entry.tmdb_id, pool.get(entry.tmdb_id) || { id: entry.tmdb_id });
        // TMDB indexes Robert Eggers's film under “The VVitch”, so include its canonical record
        // when auditing the shorter project title “The Witch”. The detail/year/genre checks decide it.
        if (film.id === "the-witch") pool.set(310131, pool.get(310131) || { id: 310131 });
        const preliminary = [...pool.values()].map((item) => ({ item, score: filmScore(film, item) }))
            .sort((a, b) => b.score - a.score);
        const selectedIds = new Set(preliminary.map(({ item }) => item.id));
        if (entry.tmdb_id) selectedIds.add(entry.tmdb_id);
        const candidates = [];
        for (const tmdbId of selectedIds) {
            try {
                const { details, alternatives } = await getDetailsAndAlternatives(tmdbId, apiKey);
                const scored = detailedFilmScore(film, details, alternatives);
                candidates.push({ details, alternatives, ...scored });
            } catch (error) {
                if (tmdbId === entry.tmdb_id) throw error;
            }
        }
        candidates.sort((a, b) => b.score - a.score);
        const best = candidates[0];
        if (!best) throw new Error(`Für ${film.title} wurde kein prüfbarer TMDB-Treffer gefunden.`);
        const exactYearRivals = candidates.filter((candidate) => candidate !== best && candidate.titles.exact && candidate.year === film.year && candidate.genreOverlap === best.genreOverlap);
        const closeRival = exactYearRivals.some((candidate) => best.score - candidate.score < 20);
        const confidence = (best.titles.exact || best.titles.near) && best.year === film.year && !closeRival ? "high" : "review-recommended";
        const poster = await getBestPoster(best.details.id, apiKey);
        const yearNote = best.year && best.year !== film.year ? `; TMDB release year differs from project year ${film.year}` : "";
        const updated = {
            ...entry,
            tmdb_id: best.details.id,
            poster_path: poster?.file_path || null,
            language: poster?.iso_639_1 ?? null,
            image_url: poster ? `${imageBase}${poster.file_path}` : null,
            status: poster ? "selected" : "fallback: no poster",
            confidence,
            candidate_count: candidates.length,
            reason: `Detailed check: ${best.details.title} (${best.details.release_date || "year unknown"}), original title “${best.details.original_title}”${best.titles.alternative && !best.titles.direct ? "; project title matched an alternative title" : best.titles.near ? "; title matched a one-character spelling variant" : ""}${yearNote}; original language ${best.details.original_language || "unknown"}; ${best.genreOverlap ? "genre overlap" : "genre not decisive"}; ${closeRival ? "close same-title/year competitor remains" : "no close same-title/year competitor"}.`,
            match_details: {
                english_title: best.details.title,
                original_title: best.details.original_title,
                release_date: best.details.release_date,
                original_language: best.details.original_language,
                genres: (best.details.genres || []).map((genre) => genre.name),
                overview_excerpt: String(best.details.overview || "").slice(0, 240),
                popularity: best.details.popularity,
                vote_count: best.details.vote_count,
                project_title_matches_alternative: best.titles.alternative && !best.titles.direct
            }
        };
        const position = current.findIndex((item) => item.id === entry.id);
        current[position] = updated;
        outcomes.push({ title: entry.title, oldId: entry.tmdb_id, newId: updated.tmdb_id, confidence, changed: entry.tmdb_id !== updated.tmdb_id });
    }

    await fs.writeFile(dataPath, `${JSON.stringify(current, null, 2)}\n`, "utf8");
    const corrected = outcomes.filter((entry) => entry.changed);
    const confirmed = outcomes.filter((entry) => !entry.changed);
    const stillLow = current.filter((entry) => entry.confidence === "review-recommended");
    const languageCounts = { en: 0, neutral: 0, other: 0 };
    for (const entry of current.filter((item) => item.status === "selected")) {
        if (entry.language === "en") languageCounts.en++;
        else if (entry.language === null) languageCounts.neutral++;
        else languageCounts.other++;
    }
    console.log(`Deep check complete: ${outcomes.length} reviewed; ${confirmed.length} confirmed, ${corrected.length} corrected; still lower confidence ${stillLow.length}.`);
    console.log(`English posters ${languageCounts.en}; neutral ${languageCounts.neutral}; other languages ${languageCounts.other}; total film records ${current.length}.`);
    console.log(`Confirmed: ${confirmed.map((entry) => entry.title).join(", ") || "none"}`);
    console.log(`Corrected: ${corrected.map((entry) => `${entry.title} (${entry.oldId} → ${entry.newId})`).join(", ") || "none"}`);
    console.log(`Still lower confidence: ${stillLow.map((entry) => entry.title).join(", ") || "none"}`);
}

async function tmdbJson(url, apiKey) {
    url.searchParams.set("api_key", apiKey);
    const response = await fetch(url, { headers: { accept: "application/json" } });
    if (!response.ok) throw new Error(`TMDB antwortet mit HTTP ${response.status}.`);
    return response.json();
}

async function loadApiKey() {
    let apiKey = process.env.TMDB_API_KEY || "";
    if (!apiKey) {
        try {
            apiKey = parseApiKey(await fs.readFile(envPath, "utf8"));
        } catch {
            throw new Error("TMDB_API_KEY fehlt. Lege .env.local mit TMDB_API_KEY=… an.");
        }
    }
    if (!apiKey) throw new Error("TMDB_API_KEY fehlt in .env.local.");
    return apiKey;
}

async function main() {
    const apiKey = await loadApiKey();
    const source = await fs.readFile(sourcePath, "utf8");
    const allFilms = extractFilms(source);
    const appendMissing = process.argv.includes("--append-missing");
    let existing = [];
    if (appendMissing) {
        try {
            existing = JSON.parse(await fs.readFile(path.join(outputDirectory, "tmdb-posters.json"), "utf8"));
        } catch (error) {
            if (error.code !== "ENOENT") throw new Error("Die bestehende Posterzuordnung konnte nicht gelesen werden.");
        }
        if (!Array.isArray(existing)) throw new Error("Die bestehende Posterzuordnung hat ein ungültiges Format.");
    }
    const existingById = new Map(existing.filter((entry) => entry?.id).map((entry) => [entry.id, entry]));
    const films = appendMissing
        ? allFilms.filter((film) => !existingById.has(film.id) || existingById.get(film.id).status === "fallback: API error")
        : allFilms;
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

    const resultsById = new Map(results.map((entry) => [entry.id, entry]));
    const output = appendMissing
        ? [...existing.map((entry) => resultsById.get(entry.id) || entry), ...results.filter((entry) => !existingById.has(entry.id))]
        : results;
    await fs.mkdir(outputDirectory, { recursive: true });
    await fs.writeFile(path.join(outputDirectory, "tmdb-posters.json"), `${JSON.stringify(output, null, 2)}\n`, "utf8");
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

const task = process.argv.includes("--audit-low-confidence")
    ? loadApiKey().then(reviewLowConfidence)
    : main();

task.catch((error) => {
    console.error(`[TMDB-Posterimport] ${error.message}`);
    process.exitCode = 1;
});
