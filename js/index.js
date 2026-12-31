/* 首页：源信息、统计、精选、搜索、分类、排序、软件列表、页脚 */
(function () {
  var NB = window.NEBULA;
  var $ = function (id) { return document.getElementById(id); };
  var catalog = $("catalog");
  var state = { repo: null, query: "", section: "all", sort: "default", stats: null };
  var bound = false;
  var uptimeTimer = null;

  function visible(p) { return p.visible !== false; }

  function isArray(v) { return Object.prototype.toString.call(v) === "[object Array]"; }

  function sectionName(id) {
    var secs = state.repo.sections || [], i;
    for (i = 0; i < secs.length; i++) if (secs[i].id === id) return secs[i].name;
    return id;
  }

  function parseDate(value) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ""));
    if (!m) return 0;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime();
  }

  function pad2(n) { return n < 10 ? "0" + n : String(n); }

  function startUptime(since) {
    var start = parseDate(since);
    var el = $("footerUptime");
    if (!start || !el) { if (el) NB.toggle(el, false); return; }
    NB.toggle(el, true);
    function tick() {
      var diff = Math.max(0, new Date().getTime() - start);
      var days = Math.floor(diff / 86400000);
      var hours = Math.floor((diff % 86400000) / 3600000);
      var mins = Math.floor((diff % 3600000) / 60000);
      var secs = Math.floor((diff % 60000) / 1000);
      $("upDays").textContent = String(days);
      $("upHours").textContent = pad2(hours);
      $("upMinutes").textContent = pad2(mins);
      $("upSeconds").textContent = pad2(secs);
    }
    tick();
    if (uptimeTimer) clearInterval(uptimeTimer);
    uptimeTimer = setInterval(tick, 1000);
  }

  function renderFooter(meta) {
    var footer = meta.footer || {};
    /*
    var name = meta.name || "软件源";
    $("footerName").textContent = name;
    $("footerYear").textContent = String(new Date().getFullYear());
    var home = footer.homepage || meta.homepage || meta.url || "#";
    var homeLink = $("footerHome");
    homeLink.href = home;
    homeLink.textContent = name;
    */

    var github = footer.github || meta.homepage || "";
    var gh = $("footerGithub");
    if (github) {
      gh.href = github;
      NB.toggle(gh, true);
    } else {
      NB.toggle(gh, false);
    }

    var icp = footer.icp || "";
    var icpEl = $("footerIcp");
    if (icp) {
      var icpUrl = footer.icpUrl || ("https://icp.gov.moe/?keyword=" + encodeURIComponent(icp.replace(/[^0-9]/g, "")));
      icpEl.href = icpUrl;
      $("footerIcpText").textContent = icp;
      NB.toggle(icpEl, true);
    } else {
      NB.toggle(icpEl, false);
    }
    startUptime(footer.since || meta.since || "");
  }

  function renderHeader(repo) {
    var meta = repo.repo || {};
    var url = NB.effectiveUrl(meta);
    document.title = meta.name || "软件源";
    NB.applyMeta(meta);
    $("repoName").textContent = meta.name || "软件源";
    $("repoDesc").textContent = meta.description || "";
    if (meta.icon) {
      var icon = $("repoIcon");
      icon.onerror = function () { icon.onerror = null; icon.src = "./CydiaIcon.png"; };
      icon.src = NB.asset(meta.icon);
    }
    $("btnCydia").href = NB.cydiaLink(url);
    $("repoUrl").textContent = url;
    $("btnCopy").setAttribute("data-copy", url);
    $("statPkgs").textContent = NB.fmtNum(meta.packageCount);
    $("statDownloads").textContent = NB.fmtNum(meta.totalDownloads);
    $("statUpdated").textContent = meta.updated ? NB.fmtDate(meta.updated) : "-";
    renderFooter(meta);
  }

  function renderFeatured(repo) {
    var items = [], i, html = "";
    for (i = 0; i < repo.packages.length; i++) {
      if (repo.packages[i].featured && visible(repo.packages[i])) items.push(repo.packages[i]);
    }
    NB.toggle($("featuredSection"), items.length > 0);
    for (i = 0; i < items.length; i++) {
      var p = items[i];
      html += '<a class="apt-item apt-link" href="./detail.html?id=' + encodeURIComponent(p.id) + '">' +
        '<span class="apt-item-title">' + NB.esc(p.name) + " " + NB.esc(p.version) + "</span>" +
        '<span class="apt-item-desc">' + NB.esc(p.summary || "暂无简介") + "</span></a>";
    }
    $("featuredList").innerHTML = html;
  }

  function renderChips(repo) {
    var total = 0, i, html = "", secs = repo.sections || [];
    for (i = 0; i < repo.packages.length; i++) if (visible(repo.packages[i])) total++;
    var allOn = state.section === "all";
    html += '<button class="chip' + (allOn ? " active" : "") + '" type="button" role="tab" aria-selected="' +
      (allOn ? "true" : "false") + '" data-section="all">全部<span class="count">' + total + "</span></button>";
    for (i = 0; i < secs.length; i++) {
      var on = secs[i].id === state.section;
      html += '<button class="chip' + (on ? " active" : "") + '" type="button" role="tab" aria-selected="' +
        (on ? "true" : "false") + '" data-section="' + NB.esc(secs[i].id) + '">' +
        NB.esc(secs[i].name) + '<span class="count">' + secs[i].count + "</span></button>";
    }
    $("chips").innerHTML = html;
  }

  function cardHtml(p) {
    var meta = [p.sectionName || p.section, NB.fmtSize(p.size), NB.fmtNum(p.downloads) + " 次下载"];
    for (var i = 0; i < meta.length; i++) meta[i] = NB.esc(meta[i]);
    return '<a class="apt-item apt-link apt-pkg" href="./detail.html?id=' + encodeURIComponent(p.id) + '">' +
      '<span class="apt-pkg-head"><span class="apt-pkg-iconwrap">' + NB.iconHtml(p, "apt-pkg-icon") +
      '</span><span class="apt-pkg-main"><span class="apt-item-title">' + NB.esc(p.name) +
      '<span class="apt-pkg-ver">v' + NB.esc(p.version) + "</span></span>" +
      '<span class="apt-pkg-meta">' + meta.join(" · ") + "</span></span></span>" +
      '<span class="apt-item-desc">' + NB.esc(p.summary || "暂无简介") + "</span></a>";
  }

  function currentList() {
    var q = NB.trim(state.query).toLowerCase();
    var tokens = q ? q.split(/\s+/) : [];
    var list = [], i, j;
    var pkgs = state.repo.packages;
    for (i = 0; i < pkgs.length; i++) {
      var p = pkgs[i];
      if (!visible(p)) continue;
      if (state.section !== "all" && p.section !== state.section) continue;
      if (tokens.length) {
        var tags = isArray(p.tags) ? p.tags.join(" ") : "";
        var hay = [p.name, p.id, p.summary, p.description, p.author, tags].join(" ").toLowerCase();
        var ok = true;
        for (j = 0; j < tokens.length; j++) {
          if (hay.indexOf(tokens[j]) === -1) { ok = false; break; }
        }
        if (!ok) continue;
      }
      list.push(p);
    }
    var nameCmp = function (a, b) {
      return String(a.name || "").toLowerCase().localeCompare(String(b.name || "").toLowerCase());
    };
    if (state.sort === "downloads") {
      list.sort(function (a, b) { return (b.downloads || 0) - (a.downloads || 0); });
    } else if (state.sort === "updated") {
      list.sort(function (a, b) { return String(b.updated || "").localeCompare(String(a.updated || "")); });
    } else if (state.sort === "name") {
      list.sort(nameCmp);
    } else {
      list.sort(function (a, b) { return String(a.id).localeCompare(String(b.id)); });
    }
    return list;
  }

  function renderCatalog() {
    if (!state.repo) return;
    var all = 0, i;
    for (i = 0; i < state.repo.packages.length; i++) if (visible(state.repo.packages[i])) all++;
    var list = currentList();
    $("catalogTitle").textContent = state.section === "all" ? "全部软件" : sectionName(state.section);
    $("resultCount").textContent = (list.length === all ? "共 " : "找到 ") + list.length + " 个";
    if (!list.length) {
      var html = '<div class="apt-empty"><b>' + (all ? "没有找到匹配的软件" : "还没有发布软件") + "</b>" +
        (all ? "换个关键词或分类试试" : "上传 DEB 后即可在这里展示");
      if (all) html += '<div class="apt-empty-btn-wrap"><button class="apt-empty-btn" id="btnResetFilters" type="button">清除筛选</button></div>';
      catalog.innerHTML = html + "</div>";
      return;
    }
    var out = "";
    for (i = 0; i < list.length; i++) out += cardHtml(list[i]);
    catalog.innerHTML = out;
  }

  function setSection(id) {
    state.section = id;
    var chips = document.querySelectorAll(".chip"), i;
    for (i = 0; i < chips.length; i++) {
      var on = chips[i].getAttribute("data-section") === id;
      if (on) NB.addClass(chips[i], "active"); else NB.removeClass(chips[i], "active");
      chips[i].setAttribute("aria-selected", on ? "true" : "false");
    }
  }

  function bindToolbar() {
    var input = $("searchInput");
    var timer = null;
    function onInput() {
      NB.toggle($("clearSearch"), !!input.value);
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () {
        state.query = input.value;
        renderCatalog();
      }, 120);
    }
    input.addEventListener("input", onInput, false);
    input.addEventListener("keyup", onInput, false);
    $("clearSearch").addEventListener("click", function () {
      input.value = "";
      state.query = "";
      NB.toggle($("clearSearch"), false);
      input.focus();
      renderCatalog();
    }, false);
    $("sortSelect").addEventListener("change", function (e) {
      var el = e.target || e.srcElement;
      state.sort = el.value;
      renderCatalog();
    }, false);
    $("chips").addEventListener("click", function (e) {
      e = e || window.event;
      var chip = NB.findUpClass(e.target || e.srcElement, "chip");
      if (!chip) return;
      setSection(chip.getAttribute("data-section"));
      renderCatalog();
    }, false);
    catalog.addEventListener("click", function (e) {
      e = e || window.event;
      var target = e.target || e.srcElement;
      if (target && target.id === "btnResetFilters") {
        input.value = "";
        state.query = "";
        NB.toggle($("clearSearch"), false);
        setSection("all");
        renderCatalog();
      } else if (target && target.id === "btnReload") {
        location.reload();
      }
    }, false);
  }


  function toInt(value) {
    var n = parseInt(value, 10);
    return isNaN(n) ? 0 : n;
  }

  /* 把在线统计接口返回的计数合并进仓库数据 */
  function applyStats(repo, stats) {
    if (!repo || !stats || !stats.packages) return false;
    var changed = false, i, j, p, entry;
    for (i = 0; i < repo.packages.length; i++) {
      p = repo.packages[i];
      entry = stats.packages[p.id];
      if (!entry) continue;
      p.downloads = toInt(entry.total);
      if (isArray(p.versions) && entry.versions) {
        for (j = 0; j < p.versions.length; j++) {
          if (entry.versions[p.versions[j].version] != null) {
            p.versions[j].downloads = toInt(entry.versions[p.versions[j].version]);
          }
        }
      }
      changed = true;
    }
    if (!changed) return false;
    var total = 0;
    for (i = 0; i < repo.packages.length; i++) {
      if (visible(repo.packages[i])) total += toInt(repo.packages[i].downloads);
    }
    if (repo.repo) repo.repo.totalDownloads = total;
    return true;
  }

  function loadLiveStats() {
    if (!NB.statsEndpoint) return;
    NB.fetchStats(function (stats) {
      if (!stats) return;
      state.stats = stats;
      if (!state.repo) return;
      if (applyStats(state.repo, stats)) {
        $("statDownloads").textContent = NB.fmtNum(state.repo.repo.totalDownloads);
        renderCatalog();
      }
    });
  }

  function showError(message) {
    $("repoName").textContent = "加载失败";
    $("repoDesc").textContent = "无法读取仓库数据";
    $("btnCydia").style.display = "none";
    $("btnCopy").style.display = "none";
    $("statPkgs").textContent = "-";
    $("statDownloads").textContent = "-";
    $("statUpdated").textContent = "-";
    catalog.innerHTML = '<div class="apt-error"><b>无法读取仓库数据</b>' + NB.esc(message) +
      '<div class="apt-empty-btn-wrap"><button class="apt-empty-btn" id="btnReload" type="button">重新加载</button></div></div>';
  }

  function apply(repo) {
    if (!repo || !repo.repo || !isArray(repo.packages)) {
      showError("数据格式不正确，请重新执行构建。");
      return;
    }
    state.repo = repo;
    if (state.stats) applyStats(repo, state.stats);
    renderHeader(repo);
    renderFeatured(repo);
    renderChips(repo);
    if (!bound) { bindToolbar(); bound = true; }
    renderCatalog();
  }

  loadLiveStats();
  NB.loadRepo(function (repo, err) {
    if (err || !repo) {
      showError("请确认已执行构建并生成 cydia/repo.json，且通过 HTTP(S) 访问本页面。");
      return;
    }
    apply(repo);
  });
})();
