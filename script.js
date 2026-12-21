(() => {
    const dialog = document.querySelector(".film-dialog");
    const closeButton = dialog.querySelector(".dialog-close");
    const title = dialog.querySelector("#film-dialog-title");
    const year = dialog.querySelector(".dialog-year");
    const genre = dialog.querySelector(".dialog-genre");
    const stars = dialog.querySelector(".dialog-stars");
    const rating = dialog.querySelector(".dialog-rating-value");
    const impression = dialog.querySelector(".dialog-impression");
    const reviewWrap = dialog.querySelector(".dialog-review-wrap");
    const reviewText = dialog.querySelector(".dialog-review");
    const years = {
        "Arrival": "2016",
        "Blade Runner 2049": "2017",
        "Parasite": "2019",
        "The Grand Budapest Hotel": "2014",
        "Whiplash": "2014",
        "Joker": "2019",
        "Tenet": "2020",
        "Avatar: The Way of Water": "2022"
    };
    let savedScrollY = 0;
    let returnFocus = null;

    function openDetails(card) {
        const filmTitle = card.querySelector("h3").textContent.trim();
        const meta = card.querySelector(".film-meta");
        const scoreText = card.querySelector(".score strong").textContent.trim();
        const score = Number(scoreText.replace(",", "."));
        const reviewLink = [...document.querySelectorAll(".review-card a")].find((link) => link.textContent.trim().startsWith(filmTitle));
        const review = reviewLink?.closest(".review-card");
        title.textContent = filmTitle;
        year.textContent = years[filmTitle] || "";
        genre.textContent = meta.firstChild.textContent.trim();
        stars.textContent = "★".repeat(Math.floor(score)) + (score % 1 ? "½" : "") + "☆".repeat(5 - Math.ceil(score));
        rating.textContent = `${scoreText} von 5`;
        impression.textContent = card.querySelector(".film-copy > p:last-child")?.textContent.trim() || "";
        reviewWrap.hidden = !review;
        reviewText.textContent = review?.querySelector("p:not(.review-label)")?.textContent.trim() || "";
        dialog.querySelector(".dialog-poster").setAttribute("aria-label", `Leerer Posterplatzhalter für ${filmTitle}`);
        returnFocus = card;
        savedScrollY = window.scrollY;
        document.body.classList.add("dialog-open");
        document.body.style.position = "fixed";
        document.body.style.top = `-${savedScrollY}px`;
        document.body.style.width = "100%";
        dialog.showModal();
        closeButton.focus();
    }

    document.querySelectorAll(".featured-card, .film-card").forEach((card) => {
        card.addEventListener("click", () => openDetails(card));
        card.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openDetails(card);
            }
        });
    });
    closeButton.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener("close", () => {
        document.body.classList.remove("dialog-open");
        document.body.style.position = "";
        document.body.style.top = "";
        document.body.style.width = "";
        window.scrollTo(0, savedScrollY);
        returnFocus?.focus();
    });
    const sections = document.querySelectorAll("main section[id]");
    const navLinks = document.querySelectorAll(".nav-links a");
    if ("IntersectionObserver" in window) {
        const sectionObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                navLinks.forEach((link) => {
                    if (link.hash === `#${entry.target.id}`) link.setAttribute("aria-current", "location");
                    else link.removeAttribute("aria-current");
                });
            });
        }, { rootMargin: "-25% 0px -60% 0px" });
        sections.forEach((section) => sectionObserver.observe(section));
    }
})();
