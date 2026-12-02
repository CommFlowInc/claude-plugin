# CommFlow for Claude

Use your [CommFlow](https://commflow.io) workspace from Claude. Ask what's waiting in your shared inbox, get a brief on a customer from LeadFlow, or plan your week from TaskFlow and the calendar. Claude reads through CommFlow's own connector and sees only what your CommFlow role can see, in the one workspace you choose when connecting.

The plugin bundles:

- **The CommFlow connector** at `https://api.commflow.io/mcp`.
  - It searches and reads inbox conversations, LeadFlow contacts, TaskFlow projects and tasks, and calendar events.
  - When you allow changes, it can also save reply drafts, add internal and contact notes, add contacts, and create and move tasks.
- **Four skills:**
  - `/commflow:inbox-triage` goes through unread, unassigned and assigned conversations and suggests a next step for each.
  - `/commflow:customer-brief` sums up a contact before a call or reply: stage, payments, recent conversations, open tasks.
  - `/commflow:my-week` puts overdue and upcoming tasks, calendar events and inbox conversations into one plan.
  - `/commflow:follow-ups` finds who's waiting on you and drafts the replies in CommFlow for you to review and send.

Claude can't send email from CommFlow, delete anything or export your data. Replies it writes are saved as drafts: you send them from the conversation in CommFlow, with **Edit and send**. Reading a conversation here doesn't mark it read.

## Install

In Claude Code:

```
claude plugin marketplace add CommFlowInc/claude-plugin
claude plugin install commflow@commflow
```

Then run `/mcp`, choose **commflow** and sign in. In Claude on the web or desktop, add the connector instead: Settings → Connectors → **Add custom connector**, with the URL `https://api.commflow.io/mcp`.

## Connecting

Connecting opens CommFlow in your browser:

1. Sign in, or create a workspace.
2. Pick the workspace Claude may use.
3. Choose whether Claude may make changes.
4. Choose **Allow**.

You can disconnect at any time in CommFlow, under Settings → Profile → Connected apps. Changing your CommFlow password disconnects every assistant. Workspace owners and admins see every connection, and what each assistant did, under Settings → Integrations → AI assistants, where they can also turn assistants off.

CommFlow works on every plan, including the 15-day trial. Claude reaches only the modules your plan and role include. The Inbox, for example, is part of the Professional and Business plans.

## Example prompts

- "What's waiting for me in the CommFlow inbox?"
- "Brief me on Acme before my 3pm call."
- "What's on my plate this week?"
- "Which LeadFlow customers haven't heard from us in a month?"
- "Show me the conversation with ann@example.org and what we promised her."
- "Draft replies to everyone who's been waiting more than a day."
- "Add a task in Launch to call Maria back on Friday."

## Privacy and support

The connector sends CommFlow data to Claude only when Claude calls a tool during your conversation. CommFlow logs which tool was used and when, never your messages or the content returned. See the [privacy policy](https://commflow.io/privacy) and [terms](https://commflow.io/terms).

For help, [contact us](https://commflow.io/contact).

## License

MIT. See [LICENSE](LICENSE).
