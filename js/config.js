/* 站点部署配置（可选） */
window.NEBULA = window.NEBULA || {};

/*
 * 独立统计接口地址（只填协议 + 域名，不要带结尾斜杠）。
 * 前端会自动：
 *   上报：POST {statsEndpoint}/stats/hit   {"id":"包名","version":"版本"}
 *   读取：GET  {statsEndpoint}/stats/summary
 * 留空则只显示 build 时从 repo/stats.json 读到的静态计数，不上报也不读取实时计数。
 * 填写示例："https://stats.haonp.top" 或本地测试 "http://127.0.0.1:8787"
 * 接口部署方式见 DEPLOY.md 的「下载统计」章节（单文件 scripts/stats_server.py，可直接放服务器运行）。
 */
window.NEBULA.statsEndpoint = "https://api.repo.haonp.top";
