---
title: 'VideoGaga (III) · Why Fixing Hydration Left Some Text Unreadable'
displayTitle: 'Why Fixing Hydration Left Some Text Unreadable'
series:
    id: videogaga
    order: 3
excerpt: 'The server and browser finally agreed on the first frame. Switching themes still left some labels unreadable. Three commits trace the two bugs.'
publishDate: '2026-03-31'
type: article
lang: en
translationKey: videogaga-3-theme-hydration-consistency
publicSlug: videogaga-3-theme-hydration-consistency
tags: ['VideoGaga', 'Next.js', 'Theming']
draft: false
---

VideoGaga’s landing page stays dark. The project pages and the creation workflow support both light and dark themes. That distinction mattered twice while I was fixing the theme switcher.

First, the server and the browser disagreed about the initial theme. Then, once they agreed, some text on the project pages was still hard to read.

## What the server could know

The original initialization code read the saved theme from `localStorage` and checked the system preference. The browser could do both. The server could do neither. That meant the browser’s first render could differ from the HTML it was trying to hydrate.

In commit `886834b`, I split initialization into two steps.

1. Render the same dark default on the server and on the client’s first pass.
2. After the component mounts, read the browser preferences in an effect and apply the selected theme.

The cost is visible. Someone who prefers the light theme can see the dark default first. In exchange, both sides start with the same markup.

## Why the project pages still looked wrong

Once hydration was consistent, I could still find text that didn’t change correctly with the theme. Those components set their own colors through classes such as `text-slate-*` and `text-black`. Changing the theme provider had no effect on those choices.

Commit `ea0be24` addressed the hard-coded styles on the project page and in the first workflow step. In `2ac3f88`, I moved repeated combinations of Tailwind classes into global CSS.

The project and workflow pages now share surface variables and a small set of text styles for primary text, secondary text, help, low-emphasis metadata and input placeholders. The landing page keeps its fixed dark treatment.

## What I look for in a review

When a placeholder is hard to read, adding a `dark:` class to that input is tempting. The next input can end up with a slightly different pair of colors.

I’d check three places. The provider owns the initial render and the active theme. Global tokens assign colors to each text role. The component chooses the role.

A placeholder that stays too dark after a theme change gives me a specific place to start. I’d check which style the input picked before changing the provider again.
