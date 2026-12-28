(function () {
    var GITHUB_USER = "BenSabah";
    var PROFILE_URL = "https://github.com/" + GITHUB_USER;
    var PORTFOLIO_REPO = (GITHUB_USER + ".github.io").toLowerCase();
    var HIDDEN_REPOS = {
        "bensabah.github.io": true,
        "sheqel-info": true
    };

    var WEB_PROJECTS = [
        "DangerousDave2.0",
        "Hobbyt",
        "SeamCarvingJS",
        "MosesSays",
        "Sudoku",
        "Base64-Image-Viewer",
        "Sheqel-Info"
    ];

    var DESKTOP_PROJECTS = [
        "BlueNamer",
        "KeyCast",
        "SubMe",
        "CSV2VCF",
        "Blinkshot",
        "PranKey",
        "CryptoChat",
        "SeamCarving",
        "Damka",
        "TTTGame2",
        "FeistelTwistBox"
    ];

    var homeGrid = document.querySelector(".js-home-repos");
    var reposGrid = document.querySelector(".js-repos-grid");
    var runnableGrid = document.querySelector(".js-runnable-projects-grid");
    var desktopGrid = document.querySelector(".js-desktop-projects-grid");
    var cvProjectsGrid = document.querySelector(".js-cv-projects-grid");

    if (!homeGrid && !reposGrid && !runnableGrid && !desktopGrid && !cvProjectsGrid) {
        return;
    }

    var filtersEl = document.querySelector(".js-language-filters");
    var searchInput = document.querySelector(".js-repo-search");
    var sortSelect = document.querySelector(".js-repo-sort");

    var state = {
        repos: [],
        language: "All",
        query: "",
        sort: "updated"
    };

    function projectImagePath(repoName) {
        return "Assets/projects/" + repoName + ".png";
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

    function compareByPushedDesc(a, b) {
        return (Date.parse(b.pushed_at || b.updated_at) || 0) - (Date.parse(a.pushed_at || a.updated_at) || 0);
    }

    function hasTopic(repo, topic) {
        return !!(repo && Array.isArray(repo.topics) && repo.topics.indexOf(topic) !== -1);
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
        var meta = buildRepoMeta(repo.pushed_at || repo.updated_at);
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
        var primaryUrl = project.primaryUrl || project.liveUrl || project.repoUrl || PROFILE_URL;
        var primaryLabel = project.primaryLabel || "Launch App \u2192";

        if (project.image) {
            var thumbLink = createExternalLink("project-thumb-link", "", primaryUrl);
            thumbLink.setAttribute("aria-label", "Open " + project.title);
            var thumbClass = project.containImage ? "project-thumb project-thumb-contain" : "project-thumb";
            var thumbImg = createEl("img", thumbClass);
            thumbImg.src = project.image;
            thumbImg.alt = project.title + " preview";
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
        if (isSafeHttpUrl(project.liveUrl)) {
            actions.appendChild(createExternalLink("repo-link repo-link-demo", primaryLabel, project.liveUrl));
        }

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
            if (state.sort === "name") {
                return a.name.localeCompare(b.name);
            }
            return compareByPushedDesc(a, b);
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

        var recent = repos.slice().sort(compareByPushedDesc).slice(0, 3);
        if (!recent.length) {
            renderMessage(homeGrid, "No public repositories found yet.", true);
            return;
        }

        replaceChildren(homeGrid, recent.map(buildRepoCard));
    }

    function buildRepoLookup(repos) {
        var byName = {};
        repos.forEach(function (repo) {
            if (repo && repo.name) {
                byName[repo.name.toLowerCase()] = repo;
            }
        });
        return byName;
    }

    function renderRunnableProjects(repos, byName) {
        if (!runnableGrid) {
            return;
        }

        var lookup = byName || buildRepoLookup(repos);
        var loaded = repos.length > 0;
        var seenNames = {};
        var seenUrls = {};
        var cards = [];

        WEB_PROJECTS.forEach(function (repoName) {
            var key = repoName.toLowerCase();
            var match = lookup[key];
            if (loaded && !match) {
                return;
            }
            var liveUrl = match ? resolveLiveUrl(match) : "";
            var repoUrl = (match && isSafeHttpUrl(match.html_url))
                ? match.html_url
                : PROFILE_URL + "/" + encodeURIComponent(repoName);
            var tag = match
                ? ((match.language || "Web") + (match.has_pages ? " \u2022 GitHub Pages" : " \u2022 Live"))
                : "Web App";
            var description = match
                ? (match.description || "Open-source project on GitHub.")
                : "Loading description from GitHub\u2026";

            seenNames[key] = true;
            if (liveUrl) {
                seenUrls[normalizeUrl(liveUrl)] = true;
            }

            cards.push({
                title: match ? match.name : repoName,
                tag: tag,
                description: description,
                image: projectImagePath(match ? match.name : repoName),
                liveUrl: liveUrl,
                primaryUrl: liveUrl || repoUrl,
                primaryLabel: "Launch App \u2192",
                repoUrl: repoUrl,
                updatedAt: match ? (match.pushed_at || match.updated_at) : ""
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
                primaryUrl: liveUrl,
                primaryLabel: "Launch App \u2192",
                repoUrl: isSafeHttpUrl(repo.html_url) ? repo.html_url : PROFILE_URL,
                updatedAt: repo.pushed_at || repo.updated_at
            });
        });

        replaceChildren(runnableGrid, cards.map(buildRunnableCard));
    }

    function renderDesktopProjects(repos, byName) {
        if (!desktopGrid) {
            return;
        }

        var lookup = byName || buildRepoLookup(repos);
        var loaded = repos.length > 0;
        var cards = [];
        DESKTOP_PROJECTS.forEach(function (repoName) {
            var key = repoName.toLowerCase();
            var match = lookup[key];
            if (loaded && !match) {
                return;
            }
            var name = match ? match.name : repoName;
            var repoUrl = (match && isSafeHttpUrl(match.html_url))
                ? match.html_url
                : PROFILE_URL + "/" + encodeURIComponent(repoName);
            var hasRelease = hasTopic(match, "has-release");
            var releaseUrl = hasRelease ? repoUrl + "/releases/latest" : "";
            var description = match
                ? (match.description || "Open-source project on GitHub.")
                : "Loading description from GitHub\u2026";

            cards.push({
                title: name,
                tag: (match && match.language ? match.language : "Desktop") + (hasRelease ? " \u2022 Release" : " \u2022 Desktop"),
                description: description,
                image: projectImagePath(name),
                containImage: true,
                liveUrl: releaseUrl,
                primaryUrl: repoUrl,
                primaryLabel: "Download Release \u2192",
                repoUrl: repoUrl,
                updatedAt: match ? (match.pushed_at || match.updated_at) : ""
            });
        });

        replaceChildren(desktopGrid, cards.map(buildRunnableCard));
    }

    function enrichCvProjects(repos, byName) {
        if (!cvProjectsGrid || !repos.length) {
            return;
        }

        var lookup = byName || buildRepoLookup(repos);

        cvProjectsGrid.querySelectorAll("[data-repo]").forEach(function (card) {
            var candidates = (card.getAttribute("data-repo") || "").split(",");
            var match = null;
            for (var i = 0; i < candidates.length; i++) {
                var key = candidates[i].trim().toLowerCase();
                if (key && lookup[key]) {
                    match = lookup[key];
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
        var byName = buildRepoLookup(repos);
        state.repos = repos;
        renderHomeRepos(visibleRepos);
        renderLanguageFilters(visibleRepos);
        renderReposGrid();
        renderRunnableProjects(repos, byName);
        renderDesktopProjects(repos, byName);
        enrichCvProjects(repos, byName);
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

    // Show project cards immediately with matching repo names/thumbnails while GitHub API loads.
    renderRunnableProjects([]);
    renderDesktopProjects([]);

    fetch("https://api.github.com/users/" + GITHUB_USER + "/repos?sort=pushed&per_page=100")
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
            applyRepos(originalRepos);
        })
        .catch(function () {
            [homeGrid, reposGrid, runnableGrid, desktopGrid].forEach(function (grid) {
                if (grid) {
                    renderMessage(grid, "Unable to load live repositories right now.", true);
                }
            });
        });
})();
