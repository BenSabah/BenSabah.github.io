(function () {
    var GITHUB_USER = "BenSabah";
    var PROFILE_URL = "https://github.com/" + GITHUB_USER;
    var CACHE_KEY = "github_repos_cache_" + GITHUB_USER;
    var CACHE_TTL_MS = 15 * 60 * 1000;

    var homeGrid = document.querySelector(".js-home-repos");
    var projectsGrid = document.querySelector(".js-projects-grid");

    if (!homeGrid && !projectsGrid) {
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

        if (isSafeHttpUrl(repo.homepage)) {
            var demoLink = createEl("a", "repo-link repo-link-demo", "Live Demo \u2192");
            demoLink.href = repo.homepage.trim();
            demoLink.target = "_blank";
            demoLink.rel = "noopener noreferrer";
            actions.appendChild(demoLink);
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
                renderProjectsGrid();
            });
            filtersEl.appendChild(btn);
        });
    }

    function getFilteredRepos() {
        var query = state.query.toLowerCase();

        var filtered = state.repos.filter(function (repo) {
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

    function renderProjectsGrid() {
        if (!projectsGrid) {
            return;
        }

        var repos = getFilteredRepos();
        projectsGrid.textContent = "";

        if (!repos.length) {
            renderMessage(projectsGrid, "No repositories match your current filter.", false);
            return;
        }

        repos.forEach(function (repo) {
            projectsGrid.appendChild(buildRepoCard(repo));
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

    function applyRepos(repos) {
        state.repos = repos;
        renderHomeRepos(repos);
        renderStats(repos);
        renderLanguageFilters(repos);
        renderProjectsGrid();
    }

    if (searchInput) {
        searchInput.addEventListener("input", function () {
            state.query = searchInput.value.trim();
            renderProjectsGrid();
        });
    }

    if (sortSelect) {
        sortSelect.addEventListener("change", function () {
            state.sort = sortSelect.value;
            renderProjectsGrid();
        });
    }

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
            if (projectsGrid) {
                renderMessage(projectsGrid, "Unable to load live repositories right now.", true);
            }
        });
})();
