---
title: 'Five Frontend Interviews, Three Questions About localStorage'
excerpt: 'One interviewer asked how storage worked. Another asked me to compare two APIs. A third wanted to know why I had made that choice in my own project. A single flashcard would have lost the distinction.'
publishDate: '2026-12-13'
type: article
lang: en
translationKey: frontend-interview-follow-ups
publicSlug: frontend-interview-follow-ups
tags: ['Interviews', 'Frontend']
draft: false
---

On the morning of April 10, 2024, I wrote down a question from my Taotian interview. How does `localStorage` store data? That afternoon, the first technical question in my JD.com notes asked how it differed from cookies.

A week earlier, at Meituan, the question had been more personal. Why had I chosen `localStorage` over cookies in my project?

I could file all three under one heading. But try answering them with the same explanation. By the time I get to Meituan, I can have every difference between the APIs down cold and still have said nothing about the data my app actually saved.

## Three ways to prepare

| Interview | What the question asks for | How I’d practice today |
| --- | --- | --- |
| Taotian · April 10, morning | A mechanism | Write one record, read it back, then try reading an older format. |
| JD.com · April 10, afternoon | A comparison | Identify who reads the data and whether the server needs it on a request. Then compare the options. |
| Meituan · April 3 | A decision | Find the fields in the original code. What would break if they disappeared? What other options did I consider? |

The last column is a set of exercises I’d give myself now. My notes don’t say which fields I saved or how I answered at the time. I’d leave that part blank until I could check the implementation.

## How far can I get with “I built file uploads”?

The first few questions in my Tencent Docs notes read like a conversation. How did I upload images? How did I split up large files? What happened when someone pasted an image or a video?

File uploads came up at Bole Technology too, alongside Socket.IO reconnection, project highlights and HTTP caching. Both interviews would get the same “uploads” tag. Only the Tencent Docs notes preserve those three questions in a row.

I’d keep all three on one card. I’d draw two paths, one starting with a file picker and the other with a paste event. Where do the paths meet? Which step splits a large file into chunks? Wherever I need to look up the code, I’d put a question mark.

## The question I almost left out

At Meituan, the interviewer asked whether I looked things up online or reached for a book when I got stuck. I said I usually searched online. The next line in my notes translates roughly to this.

> What if what you find online is wrong?

What tag would I give that one? I’d put it on the back of the uploads card. Can I point to an actual request, a piece of code, or an example that could prove my answer wrong?

These questions come from five interviews I had in April 2024. The dates below are the publication dates of my original notes in Chinese. They preserve the order and the small details I wrote down at the time.

[Tencent Docs · April 2](/blog/tencent-docs-frontend-interview-notes/) · [Meituan · April 3](/blog/meituan-frontend-interview-notes/) · [Taotian · April 10, morning](/blog/taotian-frontend-interview-notes/) · [JD.com · April 10, afternoon](/blog/jd-frontend-interview-notes/) · [Bole Technology · April 11](/blog/bole-frontend-interview-notes/)
