---
name: my-week
description: Plan the user's day or week from CommFlow. Combines overdue and upcoming TaskFlow tasks, calendar events and reminders, and inbox conversations waiting on them into one prioritised list. Use when the user asks what's on their plate, what's due, or to plan their day or week.
---

# My week

Gather what's on the user's plate in CommFlow and turn it into a plan.

## Steps

1. Work out the span. Use the period the user asked for. Otherwise use "today" for a day plan and the next 7 days for anything else.
2. Gather, using whichever of these tools are available:
   - `list_tasks` with `due: "overdue"`, then with `due: "next_7_days"` (or `"today"`). Both default to the user's own open tasks.
   - `list_events` with `from` and `to` set to the span, as ISO dates.
   - `search_conversations` with `assigned: "me"`, and again with `status: "unread"`, both `limit: 25`.
3. Read nothing in full unless the user asks. The list results are enough to plan.

## What to show

- **First:** overdue tasks and conversations that have waited longest, at most 5. Each gets one line with a link.
- **By day:** each day of the span with its events, reminders and the tasks due that day, in time order.
- **Inbox:** how many conversations are assigned to the user and how many are unread, and the 3 that most need a reply.
- **Suggested order:** a short sequence for the day, fitting tasks around the calendar.

Keep it to one screen. Use the dates and times the tools return. If a module isn't available to the user (no TaskFlow, no Inbox on their plan), leave that section out and say so in one line.

## Care

- Times from the calendar are as stored in CommFlow. Mention the time zone if it matters to the plan.
- Don't invent tasks or deadlines. Suggest new ones only as suggestions.
