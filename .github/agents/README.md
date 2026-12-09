# Review agents

Six reviewers, each with one job. They share the same rules (only the files you name, never commit, stay in their lane) and end with the same four-part report: Fixed, Not fixed, Out of scope, Check by hand.

| Agent | Checks | Changes how the page looks or works? |
|---|---|---|
| [ui-structure](ui-structure.agent.md) | Code organization: duplication, dead code, naming, the right element for the job | No |
| [ui-design-system](ui-design-system.agent.md) | Matches the shared tokens, components, icons and spacing; adds nothing new | Only to match the system |
| [ui-accessibility](ui-accessibility.agent.md) | WCAG 2.2 AA: labels, keyboard, focus, contrast, reflow; lists what needs a screen reader | Only to fix access |
| [ui-content](ui-content.agent.md) | The words: plain, clear, consistent, no em dashes | Text only |
| [ui-performance](ui-performance.agent.md) | Load speed and layout shift, measured before and after | No |
| [ui-qa](ui-qa.agent.md) | Links, forms, flows, saved state, screen widths, script errors | Fixes clear bugs only |

## When to run them

- **Automatic review switch** (`.github/copilot-instructions.md`): when it's ON, the first three run after every HTML, CSS or JS edit.
- **Run by hand** (say "run ui-content on about.html"):
  - **ui-content** after writing or changing copy.
  - **ui-performance** before a page goes live, or when a page feels slow.
  - **ui-qa** after building a flow or form, and before handoff.

## Order for a full review

1. ui-structure (clean code first, so later fixes land in the right place)
2. ui-design-system
3. ui-content
4. ui-accessibility (after copy is final, since labels and names come from it)
5. ui-performance
6. ui-qa (last, to test the page as it will ship)

## Adding an agent

Copy [_template.agent.md](_template.agent.md), name it `ui-<job>.agent.md`, fill in the description and Job, keep the Rules and Report as they are, change "all six agents" to the new count in every file, and add a row to the table above.
