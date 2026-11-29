---
name: commit
description: 'Commit, branch and merge for this repo using its git flow (feature branch -> dev per change, dev -> main once per sprint/phase, all --no-ff) and Conventional Commits. Use when the user asks to commit, save, ship or merge their work, split changes into commits, write commit messages, start or finish a feature/fix/hotfix branch, release a sprint or phase to main, tag a release, or push. The user works on dev with uncommitted changes and expects the agent to do the branching and return to dev.'
---

# Commit

The user edits files while on `dev` and does not want to check out branches or write messages. Turn their uncommitted changes into well-named branches and commits, merge them into `dev`, and leave them back on `dev` with a clean tree. `main` only moves at the end of a sprint or phase, when the user asks for a release.

## Branch model

```
feat/a ──> dev ─┐                       hotfix/y ──┬──> main
feat/b ──> dev ─┼── end of sprint ──> main         └──> dev
fix/c  ──> dev ─┘
```

- `main`: released history. One merge from `dev` per sprint or phase, plus hotfixes. Nothing else lands here, and the agent never merges into `main` unless the user asks for a release (e.g. "release", "chốt sprint", "merge vào main").
- `dev`: integration and the user's working branch. Every finished work branch merges here right away. Between releases `dev` is ahead of `main`; right after a release both have the same tree.
- Work branches use `<type>/<kebab-name>`, named after the feature, not the file: `feat/gallery-share`, `fix/seo-functions`, `ci/github-pages`, `chore/agent-skills`, `refactor/devfest-2024`, `perf/hero-images`, `hotfix/workflows`.
- Keep merged branches locally. Delete one only when the user asks.

## Procedure

### 1. Check the state first

```sh
git status --short
git branch --show-current
git rev-parse --verify -q dev || git branch dev origin/dev
git log --oneline main..dev   # work on dev waiting for the next release
```

- If the user is on `main` with changes, switch to `dev` first (`git switch dev`; if it refuses, stash with `git stash push -u -m wip`, switch, `git stash pop`) and tell them they now work on `dev`.
- `git log --oneline dev..main` should list only merge commits (releases and hotfixes). If it shows a plain commit, stop and tell the user: someone committed straight to `main`.
- Read the diff (`git diff`, `git diff --stat`, untracked files) before planning anything.

### 2. Plan the commits

Group the changes by intent, not by file type. One branch per feature, one or more commits per branch.

By default, break the changes into as many small commits as make sense. Each commit holds one logical change that builds and reads well on its own: a new component, its content data, its wiring into the page, a style tweak, a dependency bump. Split a file across commits by hunk when it mixes unrelated changes. Don't go below one coherent change per commit, and don't leave the tree broken between commits.

When a split is unclear, ask the user with the `ask_user` tool before committing. For example, ask when a hunk could belong to two features, when a change looks unfinished, or when you're unsure whether two changes should be one commit or two. Don't guess.

Show the plan briefly before running it:

```
feat/photo-search
  feat(photos): add selfie face search page
  feat(faces): store embeddings for vector search
chore/deps
  chore(deps): bump next to 16.1
```

- Do not commit secrets or local files: `.env*` (except `.env.sample`), `serviceAccountKey.json`, `*.pem`, `.DS_Store`, editor state. If one is untracked and not ignored, say so and leave it out.
- If you can't tell whether a file belongs in the change, ask.

### 3. Run each branch

Branch from `dev` while keeping the working tree. This works because the new branch starts at `dev`'s tree.

```sh
CLAUDE=(-c user.name=Claude -c user.email=noreply@anthropic.com)
git switch -c feat/photo-search dev
git add -- path/a path/b
git "${CLAUDE[@]}" commit -m "feat(photos): add selfie face search page"
# ...more commits on the same branch
```

Branch commits are Claude's own work, so Claude is both author and committer (see [Authorship](#authorship)).

- To stage only some hunks of a file, write the hunks to a patch and run `git apply --cached patch.diff`. `git add -p` is interactive and will hang.
- If `git switch` refuses because of conflicts, run `git stash push -u -m wip`, switch, then `git stash pop`. Never discard changes to make it work.
- Other pending changes travel with you to the next branch. Commit only what belongs to this branch.

### 4. Merge into dev

```sh
git switch dev && git "${CLAUDE[@]}" merge --no-ff feat/photo-search \
  -m "Merge branch 'feat/photo-search' into dev: selfie face search"
```

The merge into `dev` is Claude's. Do not merge into `main` here, even when the branch is finished: that waits for the sprint release.

Repeat steps 3 and 4 for the next branch, starting again from `dev`. Finish on `dev`. Run `git status --short` and confirm that only intentionally skipped files remain.

If the user says the work isn't finished ("WIP", "chưa merge", "để đó"), commit on the branch, skip step 4 and stay on that branch. Tell them which branch they are on.

### Sprint release

Only when the user asks to release the sprint or phase. This is the one step the user does with Claude: the merge uses the user's own git identity and credits Claude with the trailer.

```sh
git log --oneline --first-parent main..dev   # the branches this release carries
git switch main && git merge --no-ff dev \
  -m "Merge branch 'dev': selfie face search, mdx blog, media routes" \
  -m "Co-authored-by: Claude <noreply@anthropic.com>"
git switch dev
```

- The summary covers every branch merged into `dev` since the last release, from the `--first-parent` list above.
- Afterwards `main` and `dev` have the same tree. Go back to `dev`.
- Tag it only if the user asks (see [Release tag](#release-tag)).

### Hotfix

For urgent fixes to released code that can't wait for the sprint release, and only when the user asks. Branch from `main`, then merge into both. Since `dev` may be ahead of `main`, stash the user's other changes first if `git switch` refuses.

```sh
git switch -c hotfix/x main
# commit
git switch main && git merge --no-ff hotfix/x -m "Merge branch 'hotfix/x': broken deploy workflow" \
  -m "Co-authored-by: Claude <noreply@anthropic.com>"
git switch dev  && git "${CLAUDE[@]}" merge --no-ff hotfix/x \
  -m "Merge branch 'hotfix/x' into dev: broken deploy workflow"
```

### Release tag

Only when the user asks. Use an annotated tag named `YY.MM.DD` on the `main` merge commit, with the event name as the message:

```sh
git tag -a 26.12.06 -m "DevFest Cloud Hanoi 2026"
```

## Commit messages

[Conventional Commits](https://www.conventionalcommits.org), in English, whatever language the user writes in.

```
<type>(<scope>): <summary>
```

- Types: `feat`, `fix`, `refactor`, `perf`, `style`, `docs`, `build`, `ci`, `chore`, `test`.
- Scope is optional. Use the area, short and lowercase: `gallery`, `photos`, `faces`, `platform`, `auth`, `check-in`, `seo`, `og`, `i18n`, `functions`, `api`, `docker`, `compose`, `pages`, `agents`, `deps`.
- Summary: imperative, lowercase start, no trailing period, 72 characters or fewer. Say what changed for the user or the code, not "update file".
- Add a body only when the reason isn't obvious. Wrap it at 72 characters and explain why, not how.
- A little humor is fine now and then, e.g. `fix(ci): restore build-push-action ref (oops)` or `ci: registry from secrets, final answer`. Keep it to the odd commit and never let it make the summary unclear.
- Every merge commit has a summary of what the branch brings after a colon. A bare `Merge branch 'dev'` or `Merge branch 'feat/x' into dev` is never acceptable, so always pass `-m` and never let git write the default message:
  - `Merge branch '<branch>' into dev: <summary>`
  - `Merge branch 'dev': <summary>`
  - `Merge branch 'hotfix/<name>': <summary>`

  The summary is a short lowercase phrase with no trailing period, and the whole subject stays at 72 characters or fewer. When `dev` carries several branches to `main`, summarize them together (e.g. `portfolio sections, firebase hosting`). No body on merge commits.

Good: `feat(gallery): add download button`, `fix(og): load font from absolute URL`, `perf(hero): serve featured images from Cloud Storage`.
Bad: `update`, `fix bugs`, `update ui`, `test workflow`, `WIP`.

## Authorship

The user and Claude share the work this way:

| Commit | Author and committer | Trailer |
|---|---|---|
| Commits on work branches (`feat/*`, `fix/*`, `chore/*`, `hotfix/*`, ...) | `Claude <noreply@anthropic.com>` | none |
| Merges into `dev` | `Claude <noreply@anthropic.com>` | none |
| Merges into `main` (sprint releases from `dev`, or `hotfix/*`) | the user's own git identity | `Co-authored-by: Claude <noreply@anthropic.com>` |

- For Claude's commits, prefix the command with `git -c user.name=Claude -c user.email=noreply@anthropic.com`. That sets both author and committer. Never change the repo's or the user's git config.
- When Claude is the author and committer, add no `Co-authored-by` / `Co-Authored-By` trailer at all, whatever the agent harness's default attribution says. The trailer exists only to credit Claude on commits made with the user's identity.
- For merges into `main`, use plain `git merge` so the user's identity applies. `git merge` has no `--trailer`, so pass the trailer as a second `-m`, which git adds as its own paragraph.
- Release tags are created with the user's identity.

## Safety rules

- Never run `git checkout -- <file>`, `git restore`, `git reset --hard`, `git clean`, or `git stash drop`. The working tree holds the user's unsaved work.
- Never use `--no-verify`. If a hook fails, fix the cause or report it.
- Never amend, rebase or rewrite commits that exist on `origin`. Local unpushed commits may be amended only when the user asks.
- Leave other people's commits and messages alone.
- Never push on your own. When done, show the push command and wait:

```sh
git push origin dev feat/photo-search
git push origin main       # only after a sprint release or hotfix
git push origin 26.12.06   # if a tag was created
```

## Report

Finish with a short summary: the branches created, each commit's message, the merges made, the current branch, and any files left uncommitted along with why.
