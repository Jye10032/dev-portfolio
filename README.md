# dev-portfolio

[misaka.design](https://misaka.design) 的源码。Astro 5 + Tailwind 4，部署在 Cloudflare Workers。

一个按 skill 组织内容模块的博客：每个模块自带内容目录、schema、路由和一份告诉 AI agent
「怎么往里写内容」的规范。

## 本地命令

```sh
npm install
npm run dev      # http://127.0.0.1:4321/
npm run build
npm run preview
npm test
```

## 内容模块

| 模块   | 内容目录                | 路由               | Skill                            |
| ------ | ----------------------- | ------------------ | -------------------------------- |
| 写作   | `src/content/blog/`     | `/blog/<slug>`     | `.claude/skills/blog-post/`       |
| 专辑   | `src/content/albums/`   | `/albums/<slug>`   | `.claude/skills/album-curation/` |
| 项目   | `src/content/projects/` | `/projects/<slug>` | —                                |
| 独立页 | `src/content/pages/`    | `/<slug>`          | —                                |

首页展示四季背景与工程手记，六幕终端导览保留在 `/story/`。便利贴墙和时间线分别位于 `/wall/` 与 `/timeline/`。

导航栏的放大镜或 `⌘ K` / `Ctrl K` 可以打开站内搜索。构建时，`src/pages/search.json.ts` 将已发布的文章、Lab 项目、Sparks 小实验、专辑和独立页整理到 `/search.json`。首次打开搜索时才下载索引，关键词匹配在浏览器内完成。用空格组合多个关键词可以缩小结果范围。

`AGENTS.md` 是模块索引，各模块的写作规范在对应 skill 里。

### 写作精选和英文版

中文「写作」先到 `/blog/selected/`，分组与阅读顺序由 `src/data/blog-selection.ts` 中的公开 slug 决定。`/blog/`、主题页和 RSS 继续收录所有已发布的中文文章。合并旧笔记时，新专题与原文互相链接，保留原文地址和发布时间。

英文目录 `/en/blog/` 只列完整英文稿。两种语言各用一个文件，共用 `translationKey`。英文稿设 `lang: en` 和 `publicSlug: <中文公开 slug>`，生成 `/en/blog/<slug>/`。系列文章两版保持相同的 `series.id` 和 `series.order`。配对后首页、精选和正文会自动链接译文，可以删掉 `src/data/home-story.ts` 中对应的英文预览。

### 读者批注

文章和札记的右侧可以直接留言，也可以选中正文后点「写批注」。手机上点「批注」打开面板。读者无需登录，昵称选填，提交后立即公开。点击批注里的引文可回到原文。中文和英文按各自的公开 URL 分开保存。

线上由 `/api/annotations/` 读写 SQLite 类型的 Durable Object。`wrangler.jsonc` 已声明绑定和迁移，随 Worker 部署。留言最多 500 字符，选文取前 240 字符，Worker 对同一 IP 的提交限制为每分钟 5 次。昵称未经身份验证。

首次上线时，用 `npx wrangler secret put ANNOTATION_ADMIN_TOKEN` 为 Worker 设置独立的随机密钥（例如用 `openssl rand -hex 32` 生成并保存在密码管理器中），再按[发布流程](ops/cloudflare/README.md)推送到 `main`。要删除留言，在文章的「管理」中输入密钥，点击对应批注下的「删除」并确认。未设置密钥时，删除接口保持关闭。请勿把密钥提交到仓库。

本地使用 `.node-version` 指定的 Node.js，在已忽略的 `.dev.vars` 中可单独设置 `ANNOTATION_ADMIN_TOKEN`。开发服务器将批注保存在 `.wrangler/astro-annotations.sqlite`，`npm run preview` 使用 Wrangler 本地存储并可测试限流。两者与线上数据相互独立。

### 作品集 · Lab 与 Sparks

中文总览在 `/projects/`，英文总览在 `/en/projects/`。首页和总览共用 3 个代表项目。优先从 `isFeatured: true` 的项目中选取，不足时按目录顺序补齐。目录按 `order` 从小到大排列，未指定顺序的项目排在后面，同一顺序下新发布的项目优先。

- **Lab** 收录完整项目，放在 `src/content/projects/`。每篇 Markdown 对应一个 `/projects/<slug>/` 详情页。`all` 和 `demos` 是分类页的保留路径。可选的 `shortTitle` 用在总览，默认取标题中「 · 」前面的部分。英文目录使用 `en` 里的标题和简介，详情链接仍指向中文原文。可选的 `cover` 放在 `src/assets/images/projects/`，宽高比建议为 2:1，手机端居中裁成方图。省略封面会显示像素文件夹。
- **Sparks** 收录小 Demo，直接加入 [src/data/portfolio.ts](src/data/portfolio.ts) 的 `miniDemos`，填写中英文标题、简介、站内路径或 HTTPS 链接，可选像素图标。按数组顺序展示，前 3 个出现在总览，点击直达体验页。
- Lab 在 `/projects/all/`，Sparks 在 `/projects/demos/`。两份列表独立分页，每页条数由 `projectsPerPage` 控制。对应英文路径在前面加 `/en`。站内搜索支持中英文标题、分类名以及「项目」「Demo」等关键词。

下面是一份项目 frontmatter 示例。

```yaml
title: '我的项目'
description: '项目简介'
en:
    title: 'My project'
    description: 'A short description.'
publishDate: '2026-10-02'
order: 1
isFeatured: true
demo: 'https://example.com/'
embed: true
responsiveDemo: true
demoHeight: 760
```

`demo` 需要使用 HTTPS。开启 `embed` 后，在总览或全部项目里点击「在线体验」才会加载该项目。同一页内只展开一个窗口，切换或收起会保留已加载的窗口。项目详情页直接载入演示，桌面端可展开。省略 `embed` 时只提供网站链接。

`demoHeight` 是内嵌页面的桌面视口高度，默认 640，取值范围为 320–1200 像素。桌面视口宽度固定为 1440 像素，画面按展示框宽度等比缩放。项目有适合手机的布局时，添加 `responsiveDemo: true`，窄屏会按演示框的实际宽度排版。省略此项时沿用桌面缩放。

只嵌入可信项目。目标网站需要允许博客来源通过 iframe 加载；如果设置了 `Content-Security-Policy: frame-ancestors`
或 `X-Frame-Options`，需要在目标网站的部署配置中调整。跨站登录可能受到浏览器 Cookie 策略限制，页面始终保留
「新窗口打开」入口。iframe 的 `load` 事件无法可靠判断跨站内容是否加载成功，因此不把它作为成功提示。

## 主题定制

整套观感收敛成 `src/styles/global.css` 里的 CSS 自定义属性（`--text-main`、`--bg-main`、
`--border-main`、`--accent`、`--note-*`、字体栈），亮暗各一套。改主题只需重写
`:root` 和 `html.dark` 两个块，组件不应出现字面色值。

其他配置：

- 站点信息与导航：`src/data/site-config.ts`
- 内容 schema：`src/content.config.ts`
- 静态文件：`public/`

## License

MIT，见 `LICENSE`。
