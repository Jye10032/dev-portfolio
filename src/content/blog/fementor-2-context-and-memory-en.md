---
title: 'FEMentor (II): Context Compression and Long-Term Memory'
displayTitle: 'Context Compression and Long-Term Memory'
series:
    id: fementor
    order: 2
publishDate: '2026-03-17'
updatedDate: '2026-12-13'
type: article
draft: false
lang: en
publicSlug: 'fementor-2-context-and-memory'
translationKey: 'fementor-2-context-and-memory'
tags: ['FEMentor', 'Context Engineering', 'Long-Term Memory']
excerpt: "FEMentor keeps about 2,200 characters of recent answers and up to 900 characters of summary. An interrupted file upload shows which details need to survive."
readingTime: 7
---

As a mock interview continues, its history accumulates questions, answers, scores, and identified weaknesses. Including every original response in each LLM request steadily increases both cost and noise. Keeping only the latest few turns creates the opposite problem: the interviewer forgets information it had already established.

FEMentor addresses this by separating short-term context from long-term memory.

## Recent Turns and Earlier Summaries

`buildInterviewContextWindow` reads the current interview's answers in reverse chronological order. Within a character budget, recent turns retain the original question, answer, score, and weaknesses. Earlier turns that exceed the budget move into `overflowTurns` for summarization.

Consider a teaching example about a file upload that breaks halfway through. The candidate adds, “When I reconnect, I ask the server which chunks it received and send only the missing ones.” They haven’t explained how to check the assembled file. A summary could look like this.

```json
{
  "summary": "Resumes an upload by checking received chunks and sending only missing ones.",
  "open_points": ["How do you verify the integrity of the assembled file?"]
}
```

The current implementation allocates approximately 2,200 characters to recent original turns and caps the summary at roughly 900 characters. The final context combines the earlier summary with the recent verbatim history.

A summary that says only “discussed chunked uploads” could lead to another question about resuming the transfer. Keeping `open_points` lets the interviewer see exactly which part still needs an answer.

## Context Must Survive LLM Failures

Compression should not become a new single point of failure in the main interview flow. FEMentor therefore keeps rule-based fallbacks for both summaries and long-term memory. Even when a model call fails, the system can still produce a simpler result from the topics discussed and the strengths and weaknesses it has identified.

The fallback may not match the quality of a model-generated summary, but it ensures that one failed compression request does not interrupt the entire interview.

## Long-Term Memory Is Generated After the Session

Short-term context supports the interview in progress. Long-term memory is distilled during the retrospective stage. Instead of preserving every slip of the tongue, it records structures that remain useful across sessions:

- `stable_strengths`: strengths demonstrated consistently across multiple turns;
- `stable_weaknesses`: weaknesses that appear repeatedly;
- `project_signals`: evidence of project-related ability;
- `role_fit_signals`: signals relevant to the target role;
- `recommended_focus`: priorities for the next stage of practice.

The structured result drives retrospectives and future practice. A Markdown memory file serves only as a supplementary log, not as the sole source of truth.
