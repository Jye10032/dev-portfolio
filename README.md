# dev-portfolio

[misaka.design](https://misaka.design) 的源码。Astro 5 + Tailwind 4，部署在 Netlify。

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

导航栏的放大镜或 `⌘ K` / `Ctrl K` 可以打开站内搜索。构建时，`src/pages/search.json.ts` 将已发布的文章、项目、专辑和独立页整理到 `/search.json`。首次打开搜索时才下载索引，关键词匹配在浏览器内完成。用空格组合多个关键词可以缩小结果范围。

`AGENTS.md` 是模块索引，各模块的写作规范在对应 skill 里。

### 写作精选和英文版

中文「写作」先到 `/blog/selected/`，分组与阅读顺序由 `src/data/blog-selection.ts` 中的公开 slug 决定。`/blog/`、主题页和 RSS 继续收录所有已发布的中文文章。合并旧笔记时，新专题与原文互相链接，保留原文地址和发布时间。

英文目录 `/en/blog/` 只列完整英文稿。两种语言各用一个文件，共用 `translationKey`。英文稿设 `lang: en` 和 `publicSlug: <中文公开 slug>`，生成 `/en/blog/<slug>/`。系列文章两版保持相同的 `series.id` 和 `series.order`。配对后首页、精选和正文会自动链接译文，可以删掉 `src/data/home-story.ts` 中对应的英文预览。

### 项目在线演示

在 `src/content/projects/` 新增 Markdown 文件，通过 frontmatter 配置已部署的项目：

```yaml
title: '我的项目'
description: '项目简介'
publishDate: '2026-10-02'
order: 1
demo: 'https://example.com/'
embed: true
responsiveDemo: true
demoHeight: 760
```

`demo` 需要使用 HTTPS；`embed: true` 会在项目列表和详情页显示可操作的演示窗口。省略 `embed` 时只提供网站链接。
`demoHeight` 是内嵌页面的桌面视口高度，默认 640，取值范围为 320–1200 像素。桌面视口宽度固定为 1440 像素，画面按展示框宽度等比缩放。项目有适合手机的布局时，添加 `responsiveDemo: true`，窄屏会按演示框的实际宽度排版。省略此项时沿用桌面缩放。
`order` 是可选的正整数，数字越小越靠前；未设置的项目排在后面，并按发布日期倒序排列。

`/projects/` 按项目逐行展示，桌面端左侧为简介和详情入口，右侧为在线演示，手机端改为上下排列。顶部目录跟随滚动高亮当前项目。可选字段 `shortTitle` 指定目录中的简称，默认取标题中「 · 」前面的部分。

项目列表在演示区域至少四分之一进入视口时加载对应站点。滚出视口或切换展开状态时保留已有窗口与操作状态。项目详情页进入时直接载入演示。

FEMentor 详情页位于 `/projects/fementor/`。详情页的「展开体验」会加宽演示区域并保留窗口内的操作状态。
演示组件支持站内路由切换，边框、按钮和说明文字跟随博客亮暗主题；演示网站使用自己的主题。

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
