(function () {
    var GITHUB_USER = "BenSabah";
    var PROFILE_URL = "https://github.com/" + GITHUB_USER;
    var CACHE_KEY = "github_repos_cache_" + GITHUB_USER;
    var CACHE_TTL_MS = 15 * 60 * 1000;
    var PORTFOLIO_REPO = (GITHUB_USER + ".github.io").toLowerCase();
    var HIDDEN_REPOS = {
        "bensabah.github.io": true,
        "sheqel-info": true
    };

    var FEATURED_PROJECTS = [
        {
            repoName: "DangerousDave2.0",
            title: "Dangerous Dave 2.0",
            tag: "JavaScript \u2022 GitHub Pages",
            tagSuffix: "GitHub Pages",
            description: "Playable HTML5 remake of the 1988 DOS classic Dangerous Dave, built with JavaScript, PixiJS, and Webpack. Includes all 10 levels, jetpack, gun, warp zones, F-key menus/cheats, retro cabinet UI, and mobile touch controls.",
            image: "Assets/projects/dangerous-dave-2.png",
            liveUrl: "https://bensabah.github.io/DangerousDave2.0/",
            repoUrl: PROFILE_URL + "/DangerousDave2.0",
            preferRepoDescription: false
        },
        {
            repoName: "SeamCarvingJS",
            title: "SeamCarvingJS",
            tag: "JavaScript \u2022 GitHub Pages",
            tagSuffix: "GitHub Pages",
            description: "Client-side content-aware image resizing (Seam Carving Studio) using the Forward Energy DP algorithm.",
            image: "Assets/projects/seamcarvingjs.png",
            liveUrl: "https://bensabah.github.io/SeamCarvingJS/",
            repoUrl: PROFILE_URL + "/SeamCarvingJS",
            preferRepoDescription: true
        },
        {
            repoName: "Hobbyt",
            title: "Hobbyt",
            tag: "Render \u2022 Live",
            tagSuffix: "Hosted on Render",
            description: "Web app written in JavaScript to coordinate group events, hosted on Render at hobbyt.bensabah.com.",
            image: "Assets/projects/hobbyt.png",
            liveUrl: "https://hobbyt.bensabah.com/",
            repoUrl: "",
            preferRepoDescription: true,
            noteSuffix: "Hosted on Render."
        },
        {
            repoName: "MosesSays",
            title: "Moses Says",
            tag: "JavaScript \u2022 GitHub Pages",
            tagSuffix: "GitHub Pages",
            description: "Musical memory sequence game built with HTML, CSS, JavaScript, and the Web Audio API, featuring three difficulty modes, 1\u00d7\u20133\u00d7 speed multipliers, sequence replay, and persistent high scores.",
            image: "Assets/projects/mosessays.png",
            liveUrl: "https://www.bensabah.com/MosesSays/",
            repoUrl: PROFILE_URL + "/MosesSays",
            preferRepoHomepage: false,
            preferRepoDescription: true
        },
        {
            repoName: "Base64-Image-Viewer",
            title: "Base64 Image Viewer",
            tag: "HTML \u2022 GitHub Pages",
            tagSuffix: "GitHub Pages",
            description: "Client-side Base64 image viewer, format counter, and batch ZIP downloader.",
            image: "Assets/projects/base64-image-viewer.png",
            liveUrl: "https://bensabah.github.io/Base64-Image-Viewer/",
            repoUrl: PROFILE_URL + "/Base64-Image-Viewer",
            preferRepoDescription: true
        },
        {
            repoName: "Sheqel-Info",
            title: "Sheqel Info",
            tag: "HTML \u2022 GitHub Pages",
            tagSuffix: "GitHub Pages",
            description: "Static backup mirror deployment of Sheqel Info.",
            image: "Assets/projects/sheqel-info.png",
            liveUrl: "https://www.bensabah.com/Sheqel-Info/",
            repoUrl: PROFILE_URL + "/Sheqel-Info",
            preferRepoHomepage: false,
            preferRepoDescription: false
        }
    ];

    var homeGrid = document.querySelector(".js-home-repos");
    var reposGrid = document.querySelector(".js-repos-grid");
    var runnableGrid = document.querySelector(".js-runnable-projects-grid");
    var cvProjectsGrid = document.querySelector(".js-cv-projects-grid");

    if (!homeGrid && !reposGrid && !runnableGrid && !cvProjectsGrid) {
        return;
    }

    var statsEl = document.querySelector(".js-github-stats");
    var filtersEl = document.querySelector(".js-language-filters");
    var searchInput = document.querySelector(".js-repo-search");
    var sortSelect = document.querySelector(".js-repo-sort");

    var state = {
        repos: [],
        language: "All",
        query: "",
        sort: "updated"
    };

    function readCache() {
        try {
            var raw = sessionStorage.getItem(CACHE_KEY);
            if (!raw) {
                return null;
            }
            var parsed = JSON.parse(raw);
            if (!parsed || Date.now() - parsed.timestamp > CACHE_TTL_MS) {
                return null;
            }
            return parsed.repos;
        } catch (err) {
            return null;
        }
    }

    function writeCache(repos) {
        try {
            sessionStorage.setItem(CACHE_KEY, JSON.stringify({
                timestamp: Date.now(),
                repos: repos
            }));
        } catch (err) {
            // Ignore storage quota or privacy mode errors.
        }
    }

    function isSafeHttpUrl(value) {
        return typeof value === "string" && /^https?:\/\//i.test(value.trim());
    }

    function resolveLiveUrl(repo) {
        if (isSafeHttpUrl(repo.homepage)) {
            return repo.homepage.trim();
        }
        if (repo.has_pages && repo.name && repo.name.toLowerCase() !== PORTFOLIO_REPO) {
            return "https://" + GITHUB_USER.toLowerCase() + ".github.io/" + encodeURIComponent(repo.name) + "/";
        }
        return "";
    }

    function normalizeUrl(url) {
        return typeof url === "string" ? url.trim().replace(/\/+$/, "").toLowerCase() : "";
    }

    function formatDate(isoDate) {
        var parsed = new Date(isoDate);
        if (isNaN(parsed.getTime())) {
            return "";
        }
        return parsed.toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric"
        });
    }

    function compareByUpdatedDesc(a, b) {
        return (Date.parse(b.updated_at) || 0) - (Date.parse(a.updated_at) || 0);
    }

    function createEl(tag, className, text) {
        var el = document.createElement(tag);
        if (className) {
            el.className = className;
        }
        if (typeof text === "string") {
            el.textContent = text;
        }
        return el;
    }

    function createExternalLink(className, text, href) {
        var link = createEl("a", className, text);
        link.href = href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        return link;
    }

    function buildRepoMeta(updatedAt) {
        if (!updatedAt) {
            return null;
        }
        var updatedText = formatDate(updatedAt);
        if (!updatedText) {
            return null;
        }
        var meta = createEl("div", "repo-meta");
        meta.appendChild(createEl("span", "", "Updated " + updatedText));
        return meta;
    }

    function replaceChildren(container, nodes) {
        var fragment = document.createDocumentFragment();
        nodes.forEach(function (node) {
            fragment.appendChild(node);
        });
        container.textContent = "";
        container.appendChild(fragment);
    }

    function buildRepoCard(repo) {
        var card = createEl("article", "card repo-card");
        var body = createEl("div");

        body.appendChild(createEl("span", "card-tag", repo.language || "Repository"));
        body.appendChild(createEl("h3", "card-heading", repo.name));
        body.appendChild(createEl(
            "p",
            "card-text",
            repo.description || "Open-source project on GitHub."
        ));
        var meta = buildRepoMeta(repo.updated_at);
        if (meta) {
            body.appendChild(meta);
        }
        card.appendChild(body);

        var actions = createEl("div", "repo-actions");
        actions.appendChild(createExternalLink(
            "repo-link",
            "View Code \u2192",
            isSafeHttpUrl(repo.html_url) ? repo.html_url : PROFILE_URL
        ));

        var liveUrl = resolveLiveUrl(repo);
        if (liveUrl) {
            actions.appendChild(createExternalLink("repo-link repo-link-demo", "Live App \u2192", liveUrl));
        }

        card.appendChild(actions);
        return card;
    }

    function buildRunnableCard(project) {
        var card = createEl("article", "card repo-card");
        var body = createEl("div");

        if (project.image) {
            var thumbLink = createExternalLink("project-thumb-link", "", project.liveUrl);
            thumbLink.setAttribute("aria-label", "Launch " + project.title);
            var thumbImg = createEl("img", "project-thumb");
            thumbImg.src = project.image;
            thumbImg.alt = "Screenshot of " + project.title;
            thumbImg.loading = "lazy";
            thumbLink.appendChild(thumbImg);
            body.appendChild(thumbLink);
        }

        body.appendChild(createEl("span", "card-tag", project.tag));
        body.appendChild(createEl("h3", "card-heading", project.title));
        body.appendChild(createEl("p", "card-text", project.description));

        var meta = buildRepoMeta(project.updatedAt);
        if (meta) {
            body.appendChild(meta);
        }

        card.appendChild(body);

        var actions = createEl("div", "repo-actions");
        actions.appendChild(createExternalLink("repo-link repo-link-demo", "Launch App \u2192", project.liveUrl));

        if (isSafeHttpUrl(project.repoUrl)) {
            actions.appendChild(createExternalLink("repo-link", "Source Code \u2192", project.repoUrl));
        }

        card.appendChild(actions);
        return card;
    }

    function renderMessage(container, text, includeGitHubLink) {
        var box = createEl("div", "status-message", text + " ");
        if (includeGitHubLink) {
            box.appendChild(createExternalLink("", "Browse on GitHub \u2192", PROFILE_URL + "?tab=repositories"));
        }
        replaceChildren(container, [box]);
    }

    function renderStats(repos) {
        if (!statsEl) {
            return;
        }

        var totalStars = 0;
        var langCounts = {};

        repos.forEach(function (repo) {
            totalStars += repo.stargazers_count || 0;
            if (repo.language) {
                langCounts[repo.language] = (langCounts[repo.language] || 0) + 1;
            }
        });

        var topLang = Object.keys(langCounts).sort(function (a, b) {
            return langCounts[b] - langCounts[a];
        })[0] || "Multi-stack";

        var items = [
            { label: "Original Repos", value: String(repos.length) },
            { label: "Top Language", value: topLang },
            { label: "GitHub Handle", value: "@" + GITHUB_USER }
        ];

        replaceChildren(statsEl, items.map(function (entry) {
            var item = createEl("div", "meta-item");
            item.appendChild(createEl("span", "meta-label", entry.label));
            item.appendChild(createEl("span", "meta-value", entry.value));
            return item;
        }));
    }

    function renderLanguageFilters(repos) {
        if (!filtersEl) {
            return;
        }

        var counts = {};
        repos.forEach(function (repo) {
            if (repo.language) {
                counts[repo.language] = (counts[repo.language] || 0) + 1;
            }
        });

        var languages = ["All"].concat(
            Object.keys(counts).sort(function (a, b) {
                return counts[b] - counts[a] || a.localeCompare(b);
            })
        );

        replaceChildren(filtersEl, languages.map(function (lang) {
            var btn = createEl(
                "button",
                "filter-pill" + (state.language === lang ? " is-active" : ""),
                lang
            );
            btn.type = "button";
            btn.addEventListener("click", function () {
                state.language = lang;
                filtersEl.querySelectorAll(".filter-pill").forEach(function (pill) {
                    pill.classList.toggle("is-active", pill.textContent === lang);
                });
                renderReposGrid();
            });
            return btn;
        }));
    }

    function getVisibleRepos(repos) {
        return repos.filter(function (repo) {
            var key = (repo && repo.name) ? repo.name.toLowerCase() : "";
            return key && !HIDDEN_REPOS[key];
        });
    }

    function getFilteredRepos() {
        var query = state.query.toLowerCase();

        var filtered = getVisibleRepos(state.repos).filter(function (repo) {
            if (state.language !== "All" && repo.language !== state.language) {
                return false;
            }
            if (!query) {
                return true;
            }
            var haystack = (repo.name + " " + (repo.description || "") + " " + (repo.language || "")).toLowerCase();
            return haystack.indexOf(query) !== -1;
        });

        filtered.sort(function (a, b) {
            if (state.sort === "stars") {
                return (b.stargazers_count - a.stargazers_count) || compareByUpdatedDesc(a, b);
            }
            if (state.sort === "name") {
                return a.name.localeCompare(b.name);
            }
            return compareByUpdatedDesc(a, b);
        });

        return filtered;
    }

    function renderReposGrid() {
        if (!reposGrid) {
            return;
        }

        var repos = getFilteredRepos();
        if (!repos.length) {
            renderMessage(reposGrid, "No repositories match your current filter.", false);
            return;
        }

        replaceChildren(reposGrid, repos.map(buildRepoCard));
    }

    function renderHomeRepos(repos) {
        if (!homeGrid) {
            return;
        }

        var recent = repos.slice().sort(compareByUpdatedDesc).slice(0, 3);
        if (!recent.length) {
            renderMessage(homeGrid, "No public repositories found yet.", true);
            return;
        }

        replaceChildren(homeGrid, recent.map(buildRepoCard));
    }

    function renderRunnableProjects(repos) {
        if (!runnableGrid) {
            return;
        }

        var byName = {};
        var byLiveUrl = {};
        repos.forEach(function (repo) {
            if (repo.name) {
                byName[repo.name.toLowerCase()] = repo;
            }
            var repoLiveUrl = normalizeUrl(resolveLiveUrl(repo));
            if (repoLiveUrl) {
                byLiveUrl[repoLiveUrl] = repo;
            }
        });

        var seenNames = {};
        var seenUrls = {};
        var cards = [];

        FEATURED_PROJECTS.forEach(function (entry) {
            var key = entry.repoName.toLowerCase();
            var match = byName[key] || byLiveUrl[normalizeUrl(entry.liveUrl)];
            var liveUrl = (entry.preferRepoHomepage !== false && match && isSafeHttpUrl(match.homepage))
                ? match.homepage.trim()
                : entry.liveUrl;
            var description = entry.description;

            if (entry.preferRepoDescription && match && match.description) {
                description = match.description;
                if (entry.noteSuffix && description.toLowerCase().indexOf("render") === -1) {
                    description += " (" + entry.noteSuffix + ")";
                }
            }

            seenNames[key] = true;
            if (match && match.name) {
                seenNames[match.name.toLowerCase()] = true;
            }
            seenUrls[normalizeUrl(liveUrl)] = true;

            cards.push({
                title: entry.title,
                tag: (match && match.language) ? match.language + " \u2022 " + entry.tagSuffix : entry.tag,
                description: description,
                image: entry.image,
                liveUrl: liveUrl,
                repoUrl: (match && isSafeHttpUrl(match.html_url)) ? match.html_url : entry.repoUrl,
                updatedAt: match ? match.updated_at : ""
            });
        });

        repos.forEach(function (repo) {
            var key = (repo.name || "").toLowerCase();
            if (!key || seenNames[key] || key === PORTFOLIO_REPO) {
                return;
            }

            var liveUrl = resolveLiveUrl(repo);
            var normalizedLiveUrl = normalizeUrl(liveUrl);
            if (!liveUrl || seenUrls[normalizedLiveUrl]) {
                return;
            }

            seenNames[key] = true;
            seenUrls[normalizedLiveUrl] = true;
            cards.push({
                title: repo.name,
                tag: repo.language ? repo.language + " \u2022 Live" : "Live Web App",
                description: repo.description || "Deployed web project.",
                liveUrl: liveUrl,
                repoUrl: repo.html_url,
                updatedAt: repo.updated_at
            });
        });

        replaceChildren(runnableGrid, cards.map(buildRunnableCard));
    }

    function enrichCvProjects(repos) {
        if (!cvProjectsGrid || !repos.length) {
            return;
        }

        var byName = {};
        repos.forEach(function (repo) {
            if (repo.name) {
                byName[repo.name.toLowerCase()] = repo;
            }
        });

        cvProjectsGrid.querySelectorAll("[data-repo]").forEach(function (card) {
            var candidates = (card.getAttribute("data-repo") || "").split(",");
            var match = null;
            for (var i = 0; i < candidates.length; i++) {
                var key = candidates[i].trim().toLowerCase();
                if (key && byName[key]) {
                    match = byName[key];
                    break;
                }
            }

            if (!match || !isSafeHttpUrl(match.html_url)) {
                return;
            }

            var existingActions = card.querySelector(".repo-actions");
            if (!existingActions) {
                var actions = createEl("div", "repo-actions");
                actions.appendChild(createExternalLink("repo-link", "Source Code \u2192", match.html_url));
                card.appendChild(actions);
            }
        });
    }

    function applyRepos(repos) {
        var visibleRepos = getVisibleRepos(repos);
        state.repos = repos;
        renderHomeRepos(visibleRepos);
        renderStats(visibleRepos);
        renderLanguageFilters(visibleRepos);
        renderReposGrid();
        renderRunnableProjects(repos);
        enrichCvProjects(repos);
    }

    if (searchInput) {
        searchInput.addEventListener("input", function () {
            state.query = searchInput.value.trim();
            renderReposGrid();
        });
    }

    if (sortSelect) {
        sortSelect.addEventListener("change", function () {
            state.sort = sortSelect.value;
            renderReposGrid();
        });
    }

    // Show curated live projects immediately before the GitHub API responds.
    renderRunnableProjects([]);

    var cached = readCache();
    if (cached) {
        applyRepos(cached);
        return;
    }

    fetch("https://api.github.com/users/" + GITHUB_USER + "/repos?sort=updated&per_page=100")
        .then(function (response) {
            if (!response.ok) {
                throw new Error("GitHub API error: " + response.status);
            }
            return response.json();
        })
        .then(function (data) {
            var originalRepos = Array.isArray(data)
                ? data.filter(function (repo) {
                    return !repo.fork && !repo.archived;
                })
                : [];
            writeCache(originalRepos);
            applyRepos(originalRepos);
        })
        .catch(function () {
            if (homeGrid) {
                renderMessage(homeGrid, "Unable to load live repositories right now.", true);
            }
            if (reposGrid) {
                renderMessage(reposGrid, "Unable to load live repositories right now.", true);
            }
        });
})();
