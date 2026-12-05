# Review checklist

Questions to put to a diff before calling it done. Review in a fresh context, or hand the
diff to a second agent (the planner agent can do this), because the author reads what they
meant to write, not what is on the page.

## Code

- [ ] Does any error handler swallow the error, return an empty or `None`-like value, or
      catch more than it names?
- [ ] Does a missing required setting stop startup with a message that names it?
- [ ] Does user input reach SQL or a shell command without being parameterised?
- [ ] Is there mutable state shared across requests or instances?
- [ ] Did this change leave anything dead: an import, a helper, a flag, a file?
- [ ] Is there an abstraction with one caller, or an option nobody asked for?
- [ ] Did the stack, data model, public interface or folder layout change without
      agreement and a recorded decision?

## Setup and docs

- [ ] Was every command in the README or docs run as written?
- [ ] Is every new dependency and environment variable documented?
- [ ] Does `.gitignore` cover everything the run created?

## Done when

Every box is ticked or marked n/a. Anything that cannot be fixed now is written down, with
the reason, in the same turn.

## Growing the list

When a defect reaches a reader, add the question that would have caught it, under the
heading it belongs to. When a question has not caught anything in a long time and a
checker now covers it, delete it. A short list that gets read beats a long one that does
not.

## Where these rules come from

The rules are in the "How to build it" section of `.github/copilot-instructions.md`.
Several were worked out at IBM in the early 1970s for the same problem: one person's
design carried out by others who do not share their context.

| Rule | Source |
|---|---|
| Skeleton first | Top-down programming with stubs, H. D. Mills, "Top down programming in large systems", 1971. Brooks, "The Whole and the Parts" |
| Build what the task needs, the obvious way | YAGNI (Extreme Programming, late 1990s). Brooks, "The Second-System Effect", 1975 |
| Two copies are fine, extract on the third | The rule of three, Fowler, *Refactoring*, 1999, credited to Don Roberts |
| Fail loudly | Fail fast |
| Delete what your change made dead | "Delete aggressively" |
| Names say what they do | "Semantic naming" |
| The human owns the architecture | The chief programmer team, F. T. Baker, "Chief programmer team management of production programming", *IBM Systems Journal* 11(1), 1972. Brooks, "The Surgical Team" and conceptual integrity, *The Mythical Man-Month*, 1975 |
| Review against a checklist | Inspections, M. E. Fagan, "Design and code inspections to reduce errors in program development", *IBM Systems Journal* 15(3), 1976 |

Left out on purpose: HIPO diagrams and flowchart standards from the same period, and the
chief programmer team's backup programmer, because a fresh agent session fills that role
at no cost.

From Fagan's inspections the checklist, the fresh reader and the feedback of defects into
the list are kept. The meeting, the moderator role and the timed sessions were dropped.
