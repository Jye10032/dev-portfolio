---
title: "Promise.all、并行执行与并发限制"
publishDate: "2026-01-21"
updatedDate: '2026-12-13'
type: note
draft: false
tags: ["题解", "JavaScript", "Promise", "并发控制"]
excerpt: "并发上限设成 1，第一项同步抛错，第二项还会启动吗？把两个任务放进一个能直接运行的队列。"
readingTime: 5
---

`Promise.all` 解决三个问题：保留输入顺序、等待全部成功，以及在任一任务失败时拒绝。它不会限制并发量，因为传入数组时 Promise 往往已经开始执行。

手写版本最容易漏掉空数组：没有任何回调会增加计数器，所以必须提前 `resolve([])`。判断条件应该是 `items.length === 0`，而不是把数字与 `[]` 比较。

## 为什么限流器接收函数

只给队列一个执行名额。排在最前面的任务连 Promise 都没来得及返回就抛错了。第二个任务还有机会启动吗？

下面这段代码可以直接运行。队列里放的都是还没调用的函数，`limit` 限制同时运行的任务数。

```js
function createQueue(limit) {
  if (!Number.isInteger(limit) || limit < 1) throw new RangeError("limit")
  let running = 0
  const waiting = []

  function launch() {
    while (running < limit && waiting.length) {
      const job = waiting.shift()
      running++
      Promise.resolve()
        .then(job.task)
        .then(job.resolve, job.reject)
        .finally(() => {
          running--
          launch()
        })
    }
  }

  return task => new Promise((resolve, reject) => {
    waiting.push({ task, resolve, reject })
    launch()
  })
}

const enqueue = createQueue(1)
const started = []
const first = enqueue(() => {
  started.push("A")
  throw new Error("A failed")
})
const second = enqueue(async () => {
  started.push("B")
  return 42
})

Promise.allSettled([first, second]).then(results => {
  console.log(started)                       // ["A", "B"]
  console.log(results.map(r => r.status))    // ["rejected", "fulfilled"]
  console.log(results[1].value)              // 42
})
```

如果直接写 `job.task().then(...)`，A 会在调用 `then` 之前抛错，后面的 `finally` 根本挂不上去。唯一的名额一直被占着，B 就留在等待队列里了。

写成 `Promise.resolve().then(job.task)`，同步异常会变成拒绝。A 的调用者收到失败，`finally` 归还名额，再启动 B。这里用 `allSettled` 是为了同时看到两项的结局。换成 `Promise.all`，汇总结果会在 A 失败时拒绝，队列仍然会启动 B。
