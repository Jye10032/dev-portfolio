---
title: "VideoGaga（二）：跨页面状态与缓存"
displayTitle: '跨页面状态与缓存'
series:
    id: videogaga
    order: 2
publishDate: "2026-03-22"
updatedDate: '2026-12-13'
type: article
draft: false
tags: ["VideoGaga", "缓存", "Service Worker"]
excerpt: "切回项目 A，在分镜页刷新，再关掉浏览器存储试一次。哪些字段应该恢复，哪些操作在存储失败时仍要能用？"
readingTime: 6
---

接着[上一篇的双项目例子](/blog/videogaga-1-unified-workflow-state/)，从 B 切回 A，在分镜页刷新。假如故事「雨夜的车站」还在，角色和分镜却空了，用户能接着上一步继续做吗？

## 从表单状态扩展到完整项目状态

原来的 store 已经有故事、参数和步骤进度。提交 `51858b8` 在这份状态上多记了三项。下面只列新增字段。

```ts
type AddedProjectFields = {
  projectId?: string;
  assets: WorkflowAssetsState;
  storyboards: WorkflowStoryboardsState;
};
```

资产列表、生成结果、上传状态和分镜跟项目一起保存。鼠标悬停在哪张卡片上这样的临时状态，留给组件就好。

## 再关掉浏览器存储试一次

1. 允许存储时，在 A 的分镜页刷新，检查故事、角色、分镜和进度能否一起回来。打开 B 再确认两份数据没有混在一起。
2. 禁用站点存储后重新打开页面，在当前会话里编辑故事、切换步骤，检查读写失败会不会打断操作。
3. 再刷新一次。此时不能指望从本地恢复刚才的输入。

持久化层也增加了安全包装。直接访问 `localStorage` 在服务端渲染、隐私模式或存储被禁用时可能抛错，因此 `safeLocalStorage` 对读取、写入和删除分别做了环境判断与异常兜底。缓存不可用时，页面仍能以无持久化模式运行。

## 数据缓存与媒体缓存不是同一件事

首页背景视频是另一类问题。它不属于项目状态，文件较大，重复下载会直接影响再次访问的体验。

提交 `bf574b4` 为首页视频增加 Service Worker：

1. 安装阶段尝试预热固定视频资源；
2. 请求阶段优先读取 Cache Storage；
3. 未命中时请求网络并写入缓存；
4. 激活新版本时清理旧版本缓存。

回到最开始的分镜页。背景视频能秒开，至多说明那份媒体资源可能还在。要排查为什么分镜丢了，得去看 Zustand persist 写下了哪些字段、读写是否成功，以及恢复时用的是哪个项目的键。
