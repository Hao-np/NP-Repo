/* 发布页（depiction）：Cydia pinstripe 风格，ES5 兼容 iOS 4+ */
(function () {
  var NB = window.NEBULA;
  var panel = document.getElementById("panel");
  var lightbox = document.getElementById("lightbox");
  var lightboxImg = document.getElementById("lightboxImg");
  var CYDIA_ICON = "./CydiaIcon.png";
  var MENES_ICON = "./static/vendor/menes/icon/";
  var currentPkg = null;

  function getQueryId() {
    var m = /[?&]id=([^&]*)/.exec(location.search || "");
    if (!m) return "";
    try { return decodeURIComponent(m[1].replace(/\+/g, " ")); } catch (e) { return m[1]; }
  }

  function paragraphs(text) {
    var blocks = String(text || "").replace(/^\s+|\s+$/g, "").split(/\n{2,}/), out = "", i;
    for (i = 0; i < blocks.length; i++) {
      out += "<p>" + NB.esc(blocks[i]).replace(/\n/g, "<br>") + "</p>";
    }
    return out;
  }

  function sectionTitle(title) {
    return '<label class="source"><p>' + title + "</p></label>";
  }

  function emptyPanel(title, text) {
    panel.innerHTML =
      "<block><p><strong>" + NB.esc(title) + "</strong></p><p>" + NB.esc(text) + "</p></block>" +
      '<fieldset><a href="./"><div><div><label><p>返回软件列表</p></label></div></div></a></fieldset>';
  }

  function render(pkg, repo) {
    var meta = repo.repo || {};
    var versions = [];
    var i;
    var rawVersions = pkg.versions || [];
    for (i = rawVersions.length - 1; i >= 0; i--) versions.push(rawVersions[i]);
    var latest = versions[0] || { version: pkg.version, size: pkg.size, filename: "", date: pkg.updated };
    var shots = pkg.screenshots || [];
    var icon = NB.asset(pkg.icon) || NB.defaultIcon;
    var sheetIcon = NB.asset(meta.icon) || CYDIA_ICON;
    var sourceUrl = NB.effectiveUrl(meta);
    var shareLink = NB.cydiaLink(sourceUrl);
    var html = "";

    /* 1) 在 Cydia 中查看 */
    html += '<fieldset id="cydialink"><a href="' + NB.esc(shareLink + "&package=" + encodeURIComponent(pkg.id)) + '" target="_blank">' +
      '<img class="icon" src="' + MENES_ICON + 'cydia.png" alt="">' +
      "<div><div><label><p>在 Cydia 中查看</p></label></div></div></a></fieldset>";

    /* 2) 头部：图标、名称、版本 */
    html += '<div id="header">' +
      '<img class="icon" src="' + NB.esc(icon) + '" alt="" style="width: 64px; height: 64px; vertical-align: top;" ' +
      'onerror="this.onerror=null;this.src=\'' + NB.defaultIcon + '\'">' +
      '<div id="content"><p id="name">' + NB.esc(pkg.name) + "</p>" +
      '<p id="latest">' + NB.esc(latest.version) + "</p>" +
      '<div id="extra"><p></p></div></div></div>';

    /* 3) 下载最新版 */
    if (latest.filename) {
      html += '<fieldset><a href="./' + NB.esc(latest.filename) + '" id="downloadlink" target="_blank" ' +
        'data-download="' + NB.esc(pkg.id) + '" data-version="' + NB.esc(latest.version) + '">' +
        '<img class="icon" src="' + MENES_ICON + 'packages.png" alt="">' +
        '<div><div><label><p>下载</p></label>' +
        '<label class="detail"><p>' + NB.esc(NB.fmtSize(latest.size)) + "</p></label></div></div></a></fieldset>";
    }

    /* 4) 基本信息 */
    html += "<block>" +
      "<p>版本 <strong>" + NB.esc(latest.version) + '</strong> · 下载量 <strong id="pkgDownloads">' + NB.esc(NB.fmtNum(pkg.downloads)) + "</strong></p>" +
      "<p>最近更新 <strong>" + NB.esc(NB.fmtDate(pkg.updated)) + "</strong></p>" +
      "<hr /><p>" + NB.esc(pkg.summary || "暂无简介") + "</p></block>";

    /* 5) 截图 */
    if (shots.length) {
      html += sectionTitle("截图") + '<div class="shots-field"><div class="pkg-shots">';
      for (i = 0; i < shots.length; i++) {
        var full = NB.asset(shots[i]);
        html += '<button class="pkg-shot" type="button" data-full="' + NB.esc(full) + '" aria-label="查看截图">' +
          '<img src="' + NB.esc(full) + '" alt="' + NB.esc(pkg.name) + ' 截图"></button>';
      }
      html += "</div></div>";
    }

    /* 6) 软件介绍 */
    if (pkg.description && pkg.description !== pkg.summary) {
      html += sectionTitle("软件介绍") + '<fieldset><div class="pkg-intro">' + paragraphs(pkg.description) + "</div></fieldset>";
    }

    /* 7) 更新日志 */
    if (pkg.changelog) {
      html += sectionTitle("更新日志") + '<fieldset><div class="pkg-intro">' + paragraphs(pkg.changelog) + "</div></fieldset>";
    }

    /* 8) 依赖 */
    var rawDeps = String(pkg.depends || "").split(",");
    var deps = [];
    for (i = 0; i < rawDeps.length; i++) {
      var d = rawDeps[i].replace(/^\s+|\s+$/g, "");
      if (d) deps.push(d);
    }
    if (deps.length) {
      html += sectionTitle("依赖项") + '<fieldset><div class="pkg-deps">';
      for (i = 0; i < deps.length; i++) html += '<span class="dep-tag">' + NB.esc(deps[i]) + "</span>";
      html += "</div></fieldset>";
    }

    /* 9) 版本历史 */
    if (versions.length > 1) {
      html += sectionTitle("版本历史") + '<fieldset class="versions">';
      for (i = 0; i < versions.length; i++) {
        var v = versions[i];
        html += '<a href="./' + NB.esc(v.filename) + '" target="_blank" data-download="' + NB.esc(pkg.id) +
          '" data-version="' + NB.esc(v.version) + '">' +
          "<div><div><label><p>v" + NB.esc(v.version) +
          (i === 0 ? '<span class="ver-tag">最新</span>' : "") + "</p></label>" +
          '<label class="detail"><p>' + NB.esc(NB.fmtSize(v.size)) + " · " + NB.esc(NB.fmtDate(v.date)) + "</p></label>" +
          "</div></div></a>";
      }
      html += "</fieldset>";
    }

    /* 10) 源信息 */
    html += sectionTitle("源信息") +
      '<fieldset class="source"><a href="./">' +
      '<img class="icon" src="' + NB.esc(sheetIcon) + '" alt="" onerror="this.onerror=null;this.src=\'' + CYDIA_ICON + '\'">' +
      "<div><div><label><p>" + NB.esc(meta.name || "软件源") + "</p></label></div></div></a>" +
      '<div class="source-description"><p>' + NB.esc(meta.description || "") + "</p></div></fieldset>";

    /* 11) 页脚 */
    html += '<div id="footer"><p>' + NB.esc(pkg.id) + "</p><p>" +
      NB.esc(meta.name || "软件源") + " | " + NB.esc(pkg.sectionName || pkg.section || "插件") + "</p></div>";

    panel.innerHTML = html;
    bindShots();
  }


  function refreshDownloads() {
    if (!currentPkg || !NB.statsEndpoint) return;
    NB.fetchStats(function (stats) {
      if (!stats || !stats.packages) return;
      var entry = stats.packages[currentPkg.id];
      if (!entry) return;
      var el = document.getElementById("pkgDownloads");
      if (el) el.textContent = NB.fmtNum(entry.total);
    });
  }

  function bindShots() {
    var buttons = panel.getElementsByTagName("button"), i;
    for (i = 0; i < buttons.length; i++) {
      if (!NB.hasClass(buttons[i], "pkg-shot")) continue;
      buttons[i].onclick = function () {
        lightboxImg.src = this.getAttribute("data-full");
        NB.toggle(lightbox, true);
      };
    }
  }

  function closeLightbox() {
    NB.toggle(lightbox, false);
    lightboxImg.removeAttribute("src");
  }

  panel.addEventListener("click", function (e) {
    e = e || window.event;
    var target = e.target || e.srcElement;
    if (!currentPkg || !NB.findUp(target, "data-download")) return;
    setTimeout(refreshDownloads, 1200);
  }, false);

  lightbox.onclick = closeLightbox;
  document.addEventListener("keydown", function (e) {
    e = e || window.event;
    if ((e.keyCode || e.which) === 27 && lightbox.getAttribute("hidden") == null) closeLightbox();
  }, false);

  var id = getQueryId();
  if (!id) {
    emptyPanel("未找到软件", "链接缺少软件包名（id 参数）。");
    return;
  }

  NB.loadRepo(function (repo, err) {
    if (err || !repo) {
      emptyPanel("无法读取仓库数据", "请确认 cydia/repo.json 已生成，并通过 HTTP(S) 访问。");
      return;
    }
    var meta = repo.repo || {};
    NB.applyMeta(meta);
    var pkg = null, i;
    for (i = 0; i < repo.packages.length; i++) {
      if (repo.packages[i].id === id) { pkg = repo.packages[i]; break; }
    }
    if (!pkg || pkg.visible === false) {
      document.title = "未找到软件 · " + (meta.name || "软件源");
      emptyPanel("未找到软件", "它可能已经下架，或者链接有误。");
      return;
    }
    document.title = pkg.name + " · " + (meta.name || "软件源");
    currentPkg = pkg;
    render(pkg, repo);
    refreshDownloads();
  });
})();
