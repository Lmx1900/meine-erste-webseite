import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = path.join(root, "script.js");
const envPath = path.join(root, ".env.local");
const outputDirectory = path.join(root, ".tmdb-poster-preview");
const imageBase = "https://image.tmdb.org/t/p/w342";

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

function languageRank(language) {
    if (language === "de") return 0;
    if (language === "en") return 1;
    if (language === null) return 2;
    return 3;
}

async function tmdbJson(url, apiKey) {
    url.searchParams.set("api_key", apiKey);
    const response = await fetch(url, { headers: { accept: "application/json" } });
    if (!response.ok) throw new Error(`TMDB antwortet mit HTTP ${response.status}.`);
    return response.json();
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[character]);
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
            const exact = (search.results || []).filter((item) => normalizeTitle(item.title || "") === normalizeTitle(film.title) && item.release_date?.slice(0, 4) === String(film.year));
            const candidates = exact.length ? exact : (search.results || []).slice(0, 5);
            const candidateData = [];
            for (const item of candidates) {
                try {
                    const imagesUrl = new URL(`https://api.themoviedb.org/3/movie/${item.id}/images`);
                    imagesUrl.searchParams.set("include_image_language", "de,en,null");
                    const imageData = await tmdbJson(imagesUrl, apiKey);
                    const posters = (imageData.posters || []).map((poster) => ({
                        file_path: poster.file_path,
                        language: poster.iso_639_1 ?? null,
                        preview_url: `${imageBase}${poster.file_path}`,
                        vote_average: poster.vote_average
                    })).sort((a, b) => languageRank(a.language) - languageRank(b.language));
                    candidateData.push({ tmdb_id: item.id, title: item.title, release_date: item.release_date, posters });
                } catch (error) {
                    candidateData.push({ tmdb_id: item.id, title: item.title, release_date: item.release_date, posters: [], error: error.message });
                }
            }
            results.push({ ...film, status: exact.length === 1 ? "exact match" : exact.length > 1 ? "ambiguous exact matches" : candidates.length ? "manual review required" : "no search results", candidates: candidateData });
        } catch (error) {
            results.push({ ...film, status: "API error", error: error.message, candidates: [] });
        }
        console.log(`${film.title} (${film.year}): ${results.at(-1).status}`);
    }

    await fs.mkdir(outputDirectory, { recursive: true });
    await fs.writeFile(path.join(outputDirectory, "results.json"), `${JSON.stringify(results, null, 2)}\n`, "utf8");
    const cards = results.map((film) => `<article><h2>${escapeHtml(film.title)} <small>(${film.year})</small></h2><p>Status: ${escapeHtml(film.status)}</p>${(film.candidates || []).map((candidate) => `<section><h3>${escapeHtml(candidate.title)} (${candidate.release_date || "Jahr unbekannt"}) · TMDB ${candidate.tmdb_id}</h3>${candidate.posters.length ? candidate.posters.map((poster) => `<figure><img loading="lazy" src="${poster.preview_url}" alt="TMDB Poster (${poster.language || "sprachneutral"})"><figcaption>${poster.language || "sprachneutral"} · ${escapeHtml(poster.file_path)}</figcaption></figure>`).join("") : "<p>Keine Poster gefunden.</p>"}</section>`).join("")}</article>`).join("\n");
    const preview = `<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Lokale TMDB-Postervorschau</title><style>body{margin:2rem auto;max-width:1100px;padding:0 1rem;font:16px/1.5 system-ui;color:#17231F;background:#F5F5EF}article{padding:1rem 0;border-bottom:1px solid #b7c2bb}section{display:inline-block;vertical-align:top;margin:.5rem}figure{display:inline-block;width:150px;vertical-align:top;margin:.5rem}img{width:150px;aspect-ratio:2/3;object-fit:cover;background:#DCE7E0}figcaption{overflow-wrap:anywhere;font-size:.75rem}</style><h1>Lokale TMDB-Postervorschau</h1><p>Nur manuelle Sichtung; es wurde keine endgültige Auswahl getroffen.</p>${cards}</html>`;
    await fs.writeFile(path.join(outputDirectory, "index.html"), preview, "utf8");
    console.log(`Vorschau bereit: ${path.relative(root, outputDirectory)}`);
}

main().catch((error) => {
    console.error(`[TMDB-Posterimport] ${error.message}`);
    process.exitCode = 1;
});
