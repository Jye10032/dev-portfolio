# 博客部署和验收

博客由 Cloudflare Worker `misaka-blog` 提供，生产域名为 `misaka.design`。根域名绑定和 HTTP 至 HTTPS 的跳转由 Cloudflare 控制台管理，避免覆盖其他子域名。以仓库的 `.node-version` 和 `package-lock.json` 为准。使用 UTC 构建，避免带时间的文章在其他时区改变发布日期。首次切换构建时区时请使用一次干净构建。

GitHub 的 `main` 为生产分支。每次推送都会触发 [GitHub Actions](../../.github/workflows/blog.yml)。工作流先执行 `npm ci` 和 `npm run check`。构建和测试通过后，由项目锁定的 Wrangler 版本发布博客。可在 Actions 中选中 main 手动运行。静态资源来自 `dist/`，请求匹配资源时直接返回文件。其余请求由 `worker/index.ts` 处理。没有匹配项时返回 404。发布完成后自动执行 `node ops/cloudflare/verify.mjs` 检查页面、资源、站点地图、规范网址、RSS、搜索和访客接口。验证脚本不会运行浏览器统计代码。发布后验收失败会标记本次工作流失败，需根据失败原因判断是否回退。

仓库变量 `CLOUDFLARE_ACCOUNT_ID` 指定账号，Actions Secret `MISAKA_BLOG_DEPLOY_TOKEN` 只在部署步骤提供。轮换时从 misaka-blog 的外部 CI/CD 设置创建限定到这个 Worker 的凭证，更新仓库中的同名 Secret 并验证发布。

访客计数由原有 Umami 网站提供。公开站点 ID 在 `src/data/umami-site.ts`，分享配置使用运行时机密 `UMAMI_SHARE_ID`，不要放入构建变量或公开资源。正式站用 Wrangler 的 Secret 管理。需要本机预览统计时，在已忽略的 `.dev.vars` 提供同名设置。开发服务器和 Workers 本地预览共用读取逻辑。统计只对正式域名上报。没有单独计数的圣诞树页面保留原行为。首页统计仍读取整个 Umami 项目，在多站共用期间包含工具站的活动。

Cloudflare 可以从部署记录回退到已验证版本。迁移前旧站使用的源代码为 `99a269f`，其静态站和服务端适配器应作为同一版本保留。旧的 HTML 缓存规则草稿属于原托管方式，无需为 Workers Static Assets 启用。
