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
            repoName: "Sheqel-Info",
            title: "Sheqel Info",
            tag: "Static \u2022 Backup Mirror",
            tagSuffix: "Static Backup Mirror",
            description: "Static backup mirror deployment of Sheqel Info, hosted at sheqel-info.bensabah.com.",
            liveUrl: "https://sheqel-info.bensabah.com/",
            repoUrl: PROFILE_URL + "/Sheqel-Info",
            preferRepoDescription: false
        },
        {
            repoName: "Hobbyt",
            title: "Hobbyt",
            tag: "Render \u2022 Live",
            tagSuffix: "Hosted on Render",
            description: "Web application hosted on Render at hobbyt.bensabah.com.",
            liveUrl: "https://hobbyt.bensabah.com/",
            repoUrl: "",
            preferRepoDescription: true,
            noteSuffix: "Hosted on Render."
        }
    ];

    var homeGrid = document.querySelector(".js-home-repos");
    var reposGrid = document.querySelector(".js-repos-grid");
    var runnableGrid = document.querySelector(".js-runnable-projects-grid");

    if (!homeGrid && !reposGrid && !runnableGrid) {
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

    function formatHostname(url) {
        try {
            return new URL(url).host;
        } catch (err) {
            return url;
        }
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

        var meta = createEl("div", "repo-meta");
        meta.appendChild(createEl("span", "", "Stars: " + repo.stargazers_count));
        meta.appendChild(createEl("span", "", "Forks: " + repo.forks_count));

        var updatedText = formatDate(repo.updated_at);
        if (updatedText) {
            meta.appendChild(createEl("span", "", "Updated " + updatedText));
        }
        body.appendChild(meta);
        card.appendChild(body);

        var actions = createEl("div", "repo-actions");
        var repoLink = createEl("a", "repo-link", "View Code \u2192");
        repoLink.href = isSafeHttpUrl(repo.html_url) ? repo.html_url : PROFILE_URL;
        repoLink.target = "_blank";
        repoLink.rel = "noopener noreferrer";
        actions.appendChild(repoLink);

        var liveUrl = resolveLiveUrl(repo);
        if (liveUrl) {
            var demoLink = createEl("a", "repo-link repo-link-demo", "Live App \u2192");
            demoLink.href = liveUrl;
            demoLink.target = "_blank";
            demoLink.rel = "noopener noreferrer";
            actions.appendChild(demoLink);
        }

        card.appendChild(actions);
        return card;
    }

    function buildRunnableCard(project) {
        var card = createEl("article", "card repo-card");
        var body = createEl("div");

        body.appendChild(createEl("span", "card-tag", project.tag));
        body.appendChild(createEl("h3", "card-heading", project.title));
        body.appendChild(createEl("p", "card-text", project.description));
        body.appendChild(createEl("div", "project-host", formatHostname(project.liveUrl)));

        if (typeof project.stars === "number") {
            var meta = createEl("div", "repo-meta");
            meta.appendChild(createEl("span", "", "Stars: " + project.stars));
            if (project.updatedAt) {
                var updatedText = formatDate(project.updatedAt);
                if (updatedText) {
                    meta.appendChild(createEl("span", "", "Updated " + updatedText));
                }
            }
            body.appendChild(meta);
        }

        card.appendChild(body);

        var actions = createEl("div", "repo-actions");
        var launchLink = createEl("a", "repo-link repo-link-demo", "Launch App \u2192");
        launchLink.href = project.liveUrl;
        launchLink.target = "_blank";
        launchLink.rel = "noopener noreferrer";
        actions.appendChild(launchLink);

        if (isSafeHttpUrl(project.repoUrl)) {
            var codeLink = createEl("a", "repo-link", "Source Code \u2192");
            codeLink.href = project.repoUrl;
            codeLink.target = "_blank";
            codeLink.rel = "noopener noreferrer";
            actions.appendChild(codeLink);
        }

        card.appendChild(actions);
        return card;
    }

    function renderMessage(container, text, includeGitHubLink) {
        container.textContent = "";
        var box = createEl("div", "status-message", text + " ");

        if (includeGitHubLink) {
            var link = createEl("a", "", "Browse on GitHub \u2192");
            link.href = PROFILE_URL + "?tab=repositories";
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            box.appendChild(link);
        }

        container.appendChild(box);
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
            { label: "Total Stars", value: String(totalStars) },
            { label: "Top Language", value: topLang },
            { label: "GitHub Handle", value: "@" + GITHUB_USER }
        ];

        statsEl.textContent = "";
        items.forEach(function (entry) {
            var item = createEl("div", "meta-item");
            item.appendChild(createEl("span", "meta-label", entry.label));
            item.appendChild(createEl("span", "meta-value", entry.value));
            statsEl.appendChild(item);
        });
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

        filtersEl.textContent = "";
        languages.forEach(function (lang) {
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
            filtersEl.appendChild(btn);
        });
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
            var matchesLanguage = state.language === "All" || repo.language === state.language;
            if (!matchesLanguage) {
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
                return (b.stargazers_count - a.stargazers_count) ||
                    (new Date(b.updated_at) - new Date(a.updated_at));
            }
            if (state.sort === "name") {
                return a.name.localeCompare(b.name);
            }
            return new Date(b.updated_at) - new Date(a.updated_at);
        });

        return filtered;
    }

    function renderReposGrid() {
        if (!reposGrid) {
            return;
        }

        var repos = getFilteredRepos();
        reposGrid.textContent = "";

        if (!repos.length) {
            renderMessage(reposGrid, "No repositories match your current filter.", false);
            return;
        }

        repos.forEach(function (repo) {
            reposGrid.appendChild(buildRepoCard(repo));
        });
    }

    function renderHomeRepos(repos) {
        if (!homeGrid) {
            return;
        }

        var recent = repos.slice().sort(function (a, b) {
            return new Date(b.updated_at) - new Date(a.updated_at);
        }).slice(0, 3);

        homeGrid.textContent = "";
        if (!recent.length) {
            renderMessage(homeGrid, "No public repositories found yet.", true);
            return;
        }

        recent.forEach(function (repo) {
            homeGrid.appendChild(buildRepoCard(repo));
        });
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
            var liveUrl = (match && isSafeHttpUrl(match.homepage)) ? match.homepage.trim() : entry.liveUrl;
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
                liveUrl: liveUrl,
                repoUrl: (match && isSafeHttpUrl(match.html_url)) ? match.html_url : entry.repoUrl,
                stars: match ? match.stargazers_count : undefined,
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
                stars: repo.stargazers_count,
                updatedAt: repo.updated_at
            });
        });

        runnableGrid.textContent = "";
        cards.forEach(function (project) {
            runnableGrid.appendChild(buildRunnableCard(project));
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
