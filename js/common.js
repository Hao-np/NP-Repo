/* 源站公共工具（ES5 / 兼容 iOS 4+ Safari，无 fetch / Promise / CSS 变量依赖） */
(function () {
  var NB = window.NEBULA = window.NEBULA || {};
  var ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

  NB.trim = function (value) {
    return String(value == null ? "" : value).replace(/^[\s\uFEFF\xA0]+|[\s\uFEFF\xA0]+$/g, "");
  };

  NB.esc = function (value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) { return ESC[c]; });
  };

  NB.fmtNum = function (num) {
    var n = Number(num || 0);
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
    if (n >= 1e4) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "k";
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  NB.fmtSize = function (bytes) {
    var n = Number(bytes || 0), units = ["B", "KB", "MB", "GB"], i = 0;
    while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
    return (i ? n.toFixed(i === 1 ? 1 : 2) : n) + " " + units[i];
  };

  NB.fmtDate = function (value) {
    return String(value || "").slice(0, 10) || "-";
  };

  NB.asset = function (path) {
    if (!path) return "";
    if (/^(https?:|data:)/i.test(path)) return path;
    return "./" + String(path).replace(/^\.?\//, "");
  };

  NB.toggle = function (el, visible) {
    if (!el) return;
    if (visible) el.removeAttribute("hidden");
    else el.setAttribute("hidden", "hidden");
  };

  NB.hasClass = function (el, name) {
    return (" " + (el.className || "") + " ").indexOf(" " + name + " ") !== -1;
  };
  NB.addClass = function (el, name) {
    if (!NB.hasClass(el, name)) el.className = NB.trim((el.className || "") + " " + name);
  };
  NB.removeClass = function (el, name) {
    var cls = " " + (el.className || "") + " ";
    el.className = NB.trim(cls.replace(new RegExp(" " + name + " ", "g"), " "));
  };

  /* 沿祖先链查找带某属性的元素（替代 Element.closest，兼容旧 Safari） */
  NB.findUp = function (node, attr) {
    while (node && node.nodeType !== 1) node = node.parentNode;
    while (node && node.nodeType === 1) {
      if (node.getAttribute && node.getAttribute(attr) != null) return node;
      node = node.parentNode;
    }
    return null;
  };

  /* 沿祖先链查找带某 class 的元素 */
  NB.findUpClass = function (node, name) {
    while (node && node.nodeType !== 1) node = node.parentNode;
    while (node && node.nodeType === 1) {
      if (NB.hasClass(node, name)) return node;
      node = node.parentNode;
    }
    return null;
  };

  /* 默认插件图标（未上传图标时使用） */
  NB.defaultIcon = "./static/img/unknown.png";

  /* 图标：未上传时显示默认图片 unknown.png，加载失败同样回退 */
  NB.iconHtml = function (pkg, cls) {
    var src = pkg && pkg.icon ? NB.asset(pkg.icon) : NB.defaultIcon;
    return '<span class="app-icon ' + (cls || "") + '">' +
      '<img src="' + NB.esc(src) + '" alt="" onerror="this.onerror=null;this.src=\'' + NB.defaultIcon + '\'">' +
      "</span>";
  };

  /* 仓库实际可访问地址：配置为占位符（或本地预览）时改用当前访问地址 */
  NB.effectiveUrl = function (meta) {
    var url = (meta && meta.url) || "";
    var placeholder = !url || /yourname\.github\.io|example\.github\.io|example\.com/i.test(url);
    if (placeholder && /^https?:$/i.test(location.protocol)) {
      var origin = location.protocol + "//" + location.host;
      var path = location.pathname.replace(/[^\/]*$/, "");
      url = origin + path;
    }
    if (url && url.charAt(url.length - 1) !== "/") url += "/";
    return url;
  };

  NB.cydiaLink = function (url) {
    return "cydia://url/https://cydia.saurik.com/api/share#?source=" + encodeURIComponent(url || "");
  };

  /* 简单 XHR 封装：done(err, text) */
  NB.xhr = function (method, url, body, headers, done) {
    var xhr;
    try { xhr = new XMLHttpRequest(); } catch (e) { done(e, ""); return; }
    try {
      xhr.open(method, url, true);
      if (headers) {
        for (var k in headers) {
          if (Object.prototype.hasOwnProperty.call(headers, k)) xhr.setRequestHeader(k, headers[k]);
        }
      }
      xhr.onreadystatechange = function () {
        if (xhr.readyState !== 4) return;
        if (xhr.status >= 200 && xhr.status < 300) done(null, xhr.responseText);
        else done(new Error("HTTP " + xhr.status), xhr.responseText || "");
      };
      xhr.send(body == null ? null : body);
    } catch (e) { done(e, ""); }
  };

  /* 读取在线统计汇总：GET {statsEndpoint}/stats/summary（失败时静默返回 null，页面继续用构建时的计数） */
  NB.fetchStats = function (callback) {
    var endpoint = String(NB.statsEndpoint || "").replace(/\/+$/, "");
    if (!endpoint) { if (callback) callback(null); return; }
    NB.xhr("GET", endpoint + "/stats/summary?t=" + new Date().getTime(), null, null, function (err, text) {
      var data = null;
      if (!err) {
        try { data = JSON.parse(text); } catch (e) { err = e; }
      }
      if (err || !data || !data.ok || !data.packages) { if (callback) callback(null); return; }
      if (callback) callback(data);
    });
  };

  /* 读取仓库数据：优先使用内嵌的 repo-data.js 立即渲染，再异步刷新 repo.json
     这样即使旧浏览器缺少 fetch/Promise 或网络较慢，页面也不会卡在“正在加载” */
  NB.loadRepo = function (callback) {
    var embedded = window.__REPO_DATA__ || null;
    var embeddedAt = embedded && embedded.generatedAt ? embedded.generatedAt : "";
    var finished = false;

    function deliver(data, err) {
      if (!finished) { finished = true; callback(data, err || null); return; }
      if (data) callback(data, null);
    }

    if (embedded && embedded.repo && embedded.packages) {
      callback(embedded, null);
      finished = true;
    }
    if (/^file:$/i.test(location.protocol)) {
      if (!embedded) deliver(null, new Error("无法读取本地数据文件"));
      return;
    }
    NB.xhr("GET", "./repo.json?t=" + new Date().getTime(), null, null, function (err, text) {
      var data = null;
      if (!err) {
        try { data = JSON.parse(text); } catch (e) { err = e; }
      }
    if (err || !data || !data.repo) {
      if (!embedded) deliver(null, err || new Error("数据格式不正确"));
      return;
    }
      if (data.generatedAt && data.generatedAt === embeddedAt && embedded) return;
      deliver(data, null);
    });
  };

  /* 应用主题色与基础 meta（css 主色由构建脚本写入） */
  NB.applyMeta = function (meta) {
    meta = meta || {};
    var tint = meta.tint || "#3498DB";
    var nodes = document.getElementsByTagName("meta"), i;
    for (i = 0; i < nodes.length; i++) {
      var name = nodes[i].getAttribute("name");
      if (name === "theme-color") nodes[i].setAttribute("content", tint);
      if (name === "description" && meta.description) nodes[i].setAttribute("content", meta.description);
    }
  };

  /* 复制文本：现代浏览器用 Clipboard API，旧 Safari 用 textarea + execCommand，最后退回 prompt */
  function legacyCopy(text) {
    var ok = false, ta;
    try {
      ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;width:2px;height:2px;padding:0;border:0;opacity:0;";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try { ta.setSelectionRange(0, text.length); } catch (e) { /* 忽略 */ }
      ok = document.execCommand("copy");
      document.body.removeChild(ta);
    } catch (e2) { ok = false; }
    if (!ok) {
      window.prompt("请长按复制源地址", text);
      return "prompt";
    }
    return true;
  }

  NB.copy = function (text, done) {
    done = done || function () {};
    if (navigator.clipboard && window.isSecureContext) {
      try {
        var p = navigator.clipboard.writeText(text);
        if (p && p.then) {
          p.then(function () { done(true); }, function () { done(legacyCopy(text)); });
          return;
        }
      } catch (e) { /* 走旧方案 */ }
    }
    done(legacyCopy(text));
  };

  /* 下载统计上报：sendBeacon 可用则用，否则 XHR POST；失败不影响下载 */
  NB.reportDownload = function (pkgId, version, done) {
    var endpoint = String(NB.statsEndpoint || "").replace(/\/+$/, "");
    if (!endpoint || !pkgId) { if (done) done(new Error("未配置统计接口")); return; }
    var body = JSON.stringify({ id: pkgId, version: version || "" });
    try {
      if (navigator.sendBeacon && typeof Blob !== "undefined") {
        var blob = new Blob([body], { type: "application/json" });
        if (navigator.sendBeacon(endpoint + "/stats/hit", blob)) {
          if (done) done(null, null);
          return;
        }
      }
    } catch (e) { /* 继续用 XHR */ }
    NB.xhr("POST", endpoint + "/stats/hit", body, { "Content-Type": "application/json" }, function (err, text) {
      var data = null;
      if (!err) {
        try { data = JSON.parse(text); } catch (e2) { /* 忽略解析失败 */ }
      }
      if (done) done(err, data);
    });
  };

  function flash(el, text) {
    if (!el.getAttribute("data-label")) el.setAttribute("data-label", el.textContent || el.innerText || "");
    el.textContent = text;
    el.setAttribute("data-state", "done");
    clearTimeout(el._nbTimer);
    el._nbTimer = setTimeout(function () {
      el.textContent = el.getAttribute("data-label");
      el.removeAttribute("data-state");
    }, 1600);
  }

  /* 全局委托：下载上报、复制（不依赖 closest / addEventListener 的细节差异） */
  if (document.addEventListener) {
    document.addEventListener("click", function (event) {
      event = event || window.event;
      var target = event.target || event.srcElement;
      var dl = NB.findUp(target, "data-download");
      if (dl) NB.reportDownload(dl.getAttribute("data-download"), dl.getAttribute("data-version"));

      var cp = NB.findUp(target, "data-copy");
      if (!cp) return;
      if (event.preventDefault) event.preventDefault(); else event.returnValue = false;
      NB.copy(cp.getAttribute("data-copy"), function (ok) { flash(cp, ok === "prompt" ? "请手动复制" : (ok ? "已复制" : "复制失败")); });
    }, false);
  }
})();
