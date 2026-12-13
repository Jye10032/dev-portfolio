---
title: 'VideoGaga · AI 漫剧创作'
description: '把故事拆成角色、场景和分镜，再配音、导出成片。用示例项目就能试一遍。'
en:
    title: 'VideoGaga · AI Motion Comics'
    description: 'Turn a script into a motion comic. Try the storyboard and voiceover tools with a sample project.'
cover: '../../assets/images/projects/videogaga.svg'
publishDate: '2026-10-10'
isFeatured: true
order: 3
demo: 'https://frontend-production-7ab5.up.railway.app/'
embed: true
responsiveDemo: true
demoHeight: 760
seo:
    title: 'VideoGaga：从故事到成片的 AI 漫剧创作工作台'
    description: 'VideoGaga 将剧本、角色与场景资产、分镜、视频、配音和成片导出串联起来，提供无需 API Key 的本地演示，也支持连接模型服务开展创作。'
---

## 项目概览

VideoGaga 是我开发的 AI 漫剧创作平台。它把从故事到成片的过程组织成一个工作台，让剧本、参考资产和镜头之间保持关联，方便逐步修改与制作。

创作从故事和剧本开始，再整理角色、场景与道具，拆解分镜，接入模型服务生成画面、视频和配音，最后组合成可播放的作品。

## 创作流程

- **故事与剧本**：整理创作想法、场景和对白，形成后续镜头制作的依据。
- **角色与场景资产**：管理角色、场景、道具和参考图，让分镜可以引用已有素材。
- **分镜制作**：把剧本拆成镜头，逐个调整画面描述与引用资产。
- **视频与配音**：按用途连接模型服务，生成镜头视频和语音，再预览与导出成片。

## 在线体验

上方窗口可以直接浏览和操作，也可以[在新窗口打开 VideoGaga](https://frontend-production-7ab5.up.railway.app/)。

首次体验可以进入「我的项目」，选择「载入验收示例」或「开始本地演示」。本地演示无需 API Key，项目保存在当前浏览器中，适合先熟悉剧本、资产、分镜和导出的完整流程；示例中的演示片段不代表真实 AI 视频生成效果。

需要真实模型生成时，在「API 设置」中配置对应服务地址、API Key 与模型名称。账号项目通过登录保存到云端；登录、下载或需要更大操作空间时，建议使用新窗口。

## 技术实现

前端使用 Next.js、React 和 TypeScript，结合 Zustand 管理工作台状态；后端使用 FastAPI 与 PostgreSQL，承接账号、项目数据和模型调用。前后端部署在 Railway，模型服务按创作用途独立配置。
