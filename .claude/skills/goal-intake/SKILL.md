---
name: goal-intake
description: Turn something the operator wants to achieve into a running plan. Interview them (~20 questions, fewer if memory already answers some), write GOAL.md and plan.md, choose or find skills, and create the scheduled tasks that pursue it. Use whenever the operator states a goal, an outcome, "I want…", "make X happen", "grow…", "every day do…", or runs `sc goal`.
origin: made
---

# Goal intake → plan → running tasks

The operator gives an outcome. You decide how to get it. The interview exists so that you never guess at what
the operator expects. It is not there to hand the planning back to them.

## 0. Read first
- `goals/<slug>/GOAL.md`: the operator's words.
- `memory/operator.md`: standing preferences. Do not ask what it already answers.
- `memory/MEMORY.md`: what is already known (channels, accounts, past results).
- If a similar goal exists in `goals/`, read its plan and progress. You may be extending it, not starting over.

## 1. Interview (aim for 20; drop the ones already answered)
Ask **in rounds of 4** and adapt each round to the previous answers. Every question offers concrete options,
with a recommended one first. Cover:
1. **Outcome:** what "done" looks like, and the one number that proves it (subs, views, revenue, posts, a shipped thing).
2. **Deadline** and checkpoints.
3. **Scale and frequency:** how many, how often, how long each.
4. **Style and quality bar:** examples they like or dislike, and the tone.
5. **Accounts and channels:** existing or new, and which gateway profile.
6. **Autonomy:** whether to publish/spend without asking or to approve first (default: approve first until 5 good results).
7. **Budget and limits:** paid tools, render hours a night, quota.
8. **Forbidden:** topics, styles, platforms, things never to do.
9. **Reporting:** how and when they want to hear about progress.
10. **Unknowns** you found while planning: ask about these last.

Write each answer into `goals/<slug>/interview.md` as soon as you get it (Q, A, date).

**Interactive session** (a person is in the terminal): use AskUserQuestion, 4 questions per call.

**Unattended run** (`sc goal --ui`, the UI, or `SC_RUN_ID` set): write ONE form to `inbox/<slug>-intake.md`, then stop:
```yaml
---
title: "Goal intake: <goal>"
kind: interview
from: goal-intake
goal: <slug>
status: open
on_answer: "Continue the goal-intake skill for goals/<slug>/ from step 2: the interview is answered in inbox/<slug>-intake.md."
questions:
  - q: "What single number says this goal is achieved?"
    why: "I will check it weekly and steer by it."
    options: ["10k subscribers", "1M views/month", "$500/month AdSense"]
  # … up to 20
---
Short context: what you already know, and what you will do once answered.
```

## 2. Plan (`goals/<slug>/plan.md`)
- **Strategy:** 3–6 lines on how the goal will be reached and why that should work.
- **Capabilities:** for each step, the skill to use. Look in the store first, then online (`find-skills`).
  Make a new skill (`skill-new`) only when neither has it. List the gaps you will close.
- **Tasks:** each recurring or one-off unit of work, its schedule, and its lane (render = heavy CPU).
- **Measures:** what is read, when, and from where (e.g. `sc gw GET /youtube/v1/channels/<id>/analytics`).
- **Milestones**, with dates.
- **Risks**, and what you do if each happens.

## 3. Set it running
- Create the folders the plan needs (e.g. `channels/<slug>/` via the `channel-ops` skill).
- Write the task files (`scheduler` skill), each with `goal: <slug>`.
- Always add `tasks/<slug>/review.md`: weekly, light lane. It reads the measures, compares them with the milestones,
  rewrites plan.md where reality disagrees, and reports to the operator through the inbox (kind: report).
- Update GOAL.md frontmatter: `status: active`, `metric:`, `deadline:`. Write GOAL.md's body as a clean statement.
- Append the first line to progress.md: `- YYYY-MM-DD planned: <one line>`.
- Commit.
- In an interactive session, finish by showing the operator: the plan in 5 lines, the tasks with their next fire
  times (`sc tasks`), and what you need from them (sign-ins etc).
