/* 站点部署配置（可选） */
window.NEBULA = window.NEBULA || {};

/*
 * 下载统计接口地址。
 * 留空则只显示 build 时从 repo/stats.json 读到的历史计数，不在页面端上报。
 * 填写示例："https://stats.example.com" 或 "http://127.0.0.1:8787"
 * 部署方式见 DEPLOY.md 的「下载统计」章节（Termux 运行 scripts/stats_server.py + 内网穿透）。
 */
window.NEBULA.statsEndpoint = "";
