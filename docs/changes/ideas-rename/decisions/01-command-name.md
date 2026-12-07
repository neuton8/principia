# 01: Which name replaces /ideas?

Status: decided: A (2026-12-07)
The user likes /propositions.
Blocks: the folder question (rename `skills/ideas/` or not), the wiki anchor, the test assertions, the manifest and README text

## Context

The change is purely aesthetic: it gives the plugin a Newton identity and changes no behaviour (I-10). The name must recall Newton or the Principia **and** still read in plain English as ideas or proposals, so that someone scanning the `/` menu or the README guesses what it does (decided in the interview). The command name is the `name:` field of the skill's frontmatter (`skills/ideas/SKILL.md:2`; https://code.claude.com/docs/en/skills.md, "How a skill gets its command name"). It is typed as `/principia:<name>` or bare `/<name>`, followed by a subcommand (`board`, `graph`, `move`, `drop`, `link`, `unlink`, `release`). Cut before this file because they fail the plain-English test: `/scholium` (Principia's commentary notes), `/quaestiones` (Newton's student notebook), `/lemmas` (auxiliary results), `/apple` (folk anecdote, and a trademark). None of the options below clashes with a built-in Claude Code command.

## Options

### A: /propositions

The Principia is a numbered sequence of Propositions (theorems and problems) across its three books (https://en.wikipedia.org/wiki/Philosophi%C3%A6_Naturalis_Principia_Mathematica). In plain English a proposition is also "something proposed", which is what a card is. The skill already "proposes" up to 5 ideas of its own.

```text
/propositions                        # asks for your ideas first
/propositions board
/propositions link I-11 needs I-10 the ship model
```

- **Pros**: native to the Principia itself; numbered units, like the I-NN cards; the plain meaning (a proposal) is exactly what the command holds.
- **Cons**: 12 letters, the longest command in the plugin (autocomplete after `/prop` covers it); a mathematician may read "proposition" as a proved statement rather than a proposal.
- **Cost**: S. A text rename; the same work for every option.
- **Risk**: low. The worst case is the "proved statement" reading, which the one-line description corrects.

### B: /queries

Newton ended the *Opticks* with the Queries, 31 by the last edition: open questions he could not settle, "proposing only some Queries, in order to a farther search to be made by others" (Opticks, Book III; https://en.wikipedia.org/wiki/Opticks). They are the closest thing Newton wrote to a backlog of future work.

```text
/queries                             # asks for your ideas first
/queries board
/queries link I-11 needs I-10 the ship model
```

- **Pros**: short (7 letters); Newton's own list of open work, left for others to take up; reads as "open questions".
- **Cons**: from the *Opticks*, not the Principia; in software "query" first reads as a database query or a question to be answered now, not an idea to plan later.
- **Cost**: S.
- **Risk**: med. A reader may expect `/queries` to answer questions about the project.

### C: /hypotheses

In the General Scholium (Principia, 2nd edition, 1713) Newton wrote "hypotheses non fingo", "I frame no hypotheses" (https://en.wikipedia.org/wiki/Hypotheses_non_fingo). A card is a hypothesis about what would help, until `/grill` turns it into a plan with tests.

```text
/hypotheses                          # asks for your ideas first
/hypotheses board
/hypotheses link I-11 needs I-10 the ship model
```

- **Pros**: Principia-native through its most quoted line; fits a research-software plugin: an idea stays a hypothesis until a plan tests it.
- **Cons**: ironic: Newton refused hypotheses, so the name reads as a joke against him; in statistics and signal processing "hypotheses" means H0/H1 of a test, which a radar or statistics user may expect the command to handle.
- **Cost**: S.
- **Risk**: med. The H0/H1 reading collides with the plugin's research audience.

### D: /wastebook

Newton's Waste Book (Cambridge University Library, MS Add. 4004) is the large notebook in which he jotted his mathematical and mechanical ideas from 1664, the drafts that led to the calculus and the early dynamics behind the Principia (https://cudl.lib.cam.ac.uk/view/MS-ADD-04004). A "waste book" was the ordinary English name for a rough daybook where entries were first written down before being copied out fair.

```text
/wastebook                           # asks for your ideas first
/wastebook board
/wastebook link I-11 needs I-10 the ship model
```

- **Pros**: historically the truest match: Newton's own idea notebook, the seed of the Principia; 9 letters.
- **Cons**: "waste" reads as rubbish to anyone who does not know the bookkeeping term; only a reader who knows Newton's manuscripts hears the reference.
- **Cost**: S.
- **Risk**: med. It fails the plain-English test for most readers, which the interview made a requirement.

## Comparison

| | A /propositions | B /queries | C /hypotheses | D /wastebook |
| --- | --- | --- | --- | --- |
| Recalls the Principia (not only Newton) | yes, its unit | no, the Opticks | yes, the General Scholium | indirectly, its drafts |
| Reads in plain English as ideas or proposals | yes | partly (open questions) | partly (H0/H1 reading) | weakly ("waste") |
| Letters to type | 12 | 7 | 10 | 9 |
| Cost | S | S | S | S |
| Risk | low | med | med | med |

## Recommendation

**A (/propositions)**, because it is the only option that passes both requirements in full: it is the Principia's own unit, and the plain word means "a proposal", which is what a card is. The length is the price, and autocomplete pays most of it. If a short name matters more than the Principia link, B is the next best.

## How to answer

Reply in chat with a letter (`B`), a combination (`A+C`), or a tweak (`B, but ...`).
