---
title: '同一棵树，菜单先显示谁，第 3 小又是谁？'
excerpt: '把五行数据先拼成树，再按两种顺序读它。菜单的第三行是 1，按键值排在第三位的却是 3。'
publishDate: '2026-12-13'
type: article
lang: zh-CN
tags: ['题解', '算法', '数据结构', 'JavaScript']
draft: false
---

以前我把[数组转树](/blog/problem-solving-7-array-tree-conversion/)和[查找二叉搜索树第 k 小的元素](/blog/problem-solving-5-bst-kth-smallest/)写成了两道题。这次试着只画一棵树。

```text
        4
       / \
      2   6
     / \
    1   3

菜单从上往下读    4  2  1  3  6
从小到大读        1  2  3  4  6
```

要是 4 代表一个目录，第一行当然得先让人看见目录名。要是问比 4 小的键有几个，就得先去看它左边那一整棵子树。

## 父节点比子节点晚到

把图拆成五行，故意让 1 排在 2 前面。这里假定输入是一棵合法的树，键不重复。额外写下 `side`，这样即便一个节点只有右孩子，也能确定它在图里的位置。

```js
const rows = [
  { id: 1, parent: 2, side: 'left' },
  { id: 6, parent: 4, side: 'right' },
  { id: 4, parent: null },
  { id: 3, parent: 2, side: 'right' },
  { id: 2, parent: 4, side: 'left' }
]

const nodes = new Map(rows.map(({ id }) => [id, { id }]))
let root
for (const { id, parent, side } of rows) {
  if (parent === null) root = nodes.get(id)
  else nodes.get(parent)[side] = nodes.get(id)
}
```

第一遍只建节点，第二遍才接边。所以连 1 的时候，2 已经存在了。把输入倒过来也能画出同一棵树。如果换成普通菜单数据，只有 `parent` 和 `children`，按遇到的顺序追加孩子，6 反而会排在 2 前面。那时需要先约定同级菜单怎么排序。

## 把输出往下挪一行

```js
function* menu(node) {
  if (!node) return
  yield node.id
  yield* menu(node.left)
  yield* menu(node.right)
}

function* inorder(node) {
  if (!node) return
  yield* inorder(node.left)
  yield node.id
  yield* inorder(node.right)
}

console.log([...menu(root)])    // [4, 2, 1, 3, 6]
console.log([...inorder(root)]) // [1, 2, 3, 4, 6]
```

前序先输出当前节点。中序先把左边读完，才轮到当前节点。两段代码都没有比较过两个数的大小。

## 为什么第三次就能停

这里每个节点左子树里的所有键都比它小，右子树里的都比它大。这个条件在每一层都成立，中序遍历才会给出升序结果。

```js
function kthSmallest(root, k) {
  if (!Number.isInteger(k) || k < 1) return undefined
  for (const id of inorder(root)) {
    if (--k === 0) return id
  }
}

console.log(kthSmallest(root, 3)) // 3
console.log(kthSmallest(root, 6)) // undefined
```

打印完整顺序时用了展开运算符。只查第 3 小就直接消费生成器，拿到 3 时连根节点 4 都还没输出。

最后试着把图里的 3 改成 5。它比父节点 2 大，放在 2 的右边看起来很合理。但它又落在 4 的左子树里。中序读出来是 `1, 2, 5, 4, 6`。菜单仍然可以照常展开，查第 3 小却会拿到 5，正确答案是 4。
