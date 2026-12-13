---
title: "VideoGaga（一）：从七步流程到统一状态模型"
displayTitle: '从七步流程到统一状态模型'
series:
    id: videogaga
    order: 1
publishDate: "2026-02-11"
updatedDate: '2026-12-13'
type: article
draft: false
tags: ["VideoGaga", "React", "状态管理"]
excerpt: "在 A 里写「雨夜的车站」，去 B 写「晴天的码头」，再切回 A。除了一行故事文本，进度条也得跟着项目走。"
readingTime: 6
---

VideoGaga 的专业创作模式被拆成七个步骤：故事设定、参数配置、场景角色道具、分镜、视频与配音等。页面拆开以后，每一步的界面更容易理解，但状态也随之散落到组件内部。

可以拿两个空项目做个小实验。在 A 里写下故事「雨夜的车站」，配好参数，跳到分镜页。再打开 B，写下「晴天的码头」。这时候回到 A，应该看见哪个故事，进度条应该停在哪一步？

如果故事只放在页面组件里，离开那一页就可能丢。如果把它提到所有页面共享的一个字段里，B 又会把 A 覆盖掉。进度条也一样。

## 把状态从页面里拿出来

在提交 `6968961` 中，我把工作流状态集中到了 Zustand store，并以 `projectKey` 作为隔离单位。每个项目拥有一份独立状态：

```ts
type ProjectState = {
  storySetting: StorySettingState;
  params: WorkflowParamsState;
  progress: Record<number, "done" | "skipped">;
};
```

页面不再直接拼装整份项目数据，而是通过 `setStorySetting`、`setWorkflowParams`、`setStepStatus` 等动作更新自己负责的部分。这样既避免了不同项目互相覆盖，也让每个步骤只关心自己的输入和输出。

以故事页为例，`useStorySetting` 管理页面操作，请求交给 service。页面要写回故事时，先确定当前的 `projectKey`，再更新对应项目的 `storySetting`。分镜页也按同一个键读。

## 七步流程没有消失

现在可以分两步检查。打开 B 时，A 已有的故事和完成标记都不该出现。切回 A 时，故事仍是「雨夜的车站」，刚才配好的参数也应该还在。只检查故事文本会漏掉一种错，进度条可能仍然串到了另一个项目。

这条路径还可以再加一步。在 A 的分镜页按下刷新，内存里的 store 也跟着重建。[下一篇](/blog/videogaga-2-cross-page-state-and-cache/)接着看怎么恢复。
