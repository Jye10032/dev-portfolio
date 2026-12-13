---
title: '给 map 的回调传一个 this，它会执行几次？'
excerpt: '用同一个乘法函数试了两版 map。第一轮往数组里多塞一个数，旧题解就比原生方法多算了一次。'
publishDate: '2026-12-13'
type: article
lang: zh-CN
tags: ['题解', 'JavaScript', '数组']
draft: false
---

翻到以前的 [数组方法题解](/blog/problem-solving-2-array-methods/)，我想给那段 `myMap` 出一道小题。把数组里的每个数字翻倍，算第一个数的时候，顺手在末尾加一个 3。结果里会有 6 吗？

```js
function multiply(value, index, input) {
  if (index === 0) input.push(3)
  return value * this.factor
}

const double = { factor: 2 }
const input = [1, 2]
console.log(input.map(multiply, double)) // [2, 4]
console.log(input)                      // [1, 2, 3]
```

换回旧题解里的 `[1, 2].myMap(multiply, double)`，结果变成了 `[2, 4, 6]`。两次都要用新数组，否则第二次一开始就有三个元素。

## 多出来的第三次调用

旧代码一开始就用 `new Array(this.length)` 分配了两个位置。但循环条件也是 `index < this.length`。第一次回调把长度改成 3，下一轮读到的就是 3，结果数组也跟着扩容了。

把长度记下来，再把旧方法改写成一个只接收普通数组和函数的小实验，方便单独跑。

```js
function mapValues(input, callback, thisArg) {
  const length = input.length
  const result = new Array(length)
  for (let index = 0; index < length; index++) {
    if (index in input) {
      result[index] = callback.call(thisArg, input[index], index, input)
    }
  }
  return result
}

console.log(mapValues([1, 2], multiply, double)) // [2, 4]
const sparse = mapValues([1, , 2], multiply, double)
console.log(sparse.length, 1 in sparse, sparse[2]) // 3 false 4
```

这里只记住了长度。轮到哪个位置，才去看那个位置还在不在、值是多少。把 `input.push(3)` 改成 `input[1] = 3`，第二次就能读到新值，结果是 `[2, 6]`。换成 `delete input[1]`，第二次回调就跳过了，结果数组仍然长 2。

## 回调里的 this 从哪里来

再看这行 `callback.call(thisArg, ...)`。把循环拿掉，单独算下标为 1 的那个数，下面三种写法都得到 4。

```js
const values = [1, 2]
console.log(multiply.call(double, 2, 1, values))
console.log(multiply.apply(double, [2, 1, values]))
const twice = multiply.bind(double)
console.log(twice(2, 1, values))
```

`call` 和 `apply` 当场调用，区别在于后三个参数是分开传，还是装进数组。用 `bind` 可以把函数留到下一次遍历。试一下 `[1, 2].map(twice, { factor: 10 })`，结果仍然是 `[2, 4]`。普通调用时，`twice` 已经绑定了 `double`。如果把最初的 `multiply` 写成箭头函数，它会从定义处取 `this`，同样不会使用 `map` 传进来的对象。

## 还可以怎么测

同一组输入也可以交给 `forEach`，用一个计数器记录回调次数。稀疏数组里的空位也会跳过，只是不会拿回一个结果数组。

[手写 call、apply、bind 的旧笔记](/blog/problem-solving-1-call-apply-bind/)里用了临时属性。给它一个会抛错的回调，看看异常之后对象上是否还留着属性，就能检验 `finally` 有没有做清理。至于 `new` 一个绑定过的构造函数，得另测新实例和原型链，靠这几次乘法看不出来。
