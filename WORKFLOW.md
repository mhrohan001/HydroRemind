# Project Workflow Guide - HydroRemind 💧

Your complete, step-by-step development workflow for adding features, fixing bugs,
polishing the UI, and keeping your repository clean and versioned.

---

## 🧠 The Golden Rule

> **Background first, UI second. One branch per change. Merge only when tested.**

---

## 🐛 Fixing a Bug

```bash
# 1. Create a fix branch
git checkout -b fix/short-description
# e.g. fix/alarm-double-fire

# 2. Find the root cause first — don't touch code until you understand why it breaks

# 3. Fix it
#    → background.js first if the bug is state/alarm/storage related
#    → popup.js or popup.css if it's a UI-only issue

# 4. Reload the extension in chrome://extensions/ and test the exact scenario

# 5. Commit
git add .
git commit -m "fix(scope): what was broken and how it's fixed"

# 6. Merge into main
git checkout main
git merge fix/short-description --no-ff -m "merge: fix/short-description into main"
git branch -d fix/short-description

# 7. Bump PATCH version + update docs
#    manifest.json  →  "version": "1.0.2"
#    CHANGELOG.md   →  add ## [1.0.2] - YYYY-MM-DD  (Fixed section)
git add manifest.json CHANGELOG.md
git commit -m "chore: bump version to 1.0.2"
```

---

## ✨ Adding a New Feature

```bash
# 1. Create a feature branch
git checkout -b feature/short-description
# e.g. feature/weekly-chart

# 2. Implement background logic FIRST (background.js)
#    - Plan what gets stored and what messages are needed
#    - Add new message type to the switch in the onMessage handler

# 3. Build the UI SECOND (popup/)
#    - Use existing CSS variables in popup.css — no magic numbers
#    - Keep popup.js thin — no direct storage calls, only sendMsg()

# 4. Reload extension → test thoroughly

# 5. Commit in small, logical steps
git commit -m "feat(background): add weeklyLog storage and getWeeklyData message"
git commit -m "feat(popup): add weekly chart section and renderWeeklyChart()"
git commit -m "ui(popup): style weekly chart with existing CSS tokens"

# 6. Merge into main
git checkout main
git merge feature/short-description --no-ff -m "merge: feature/short-description into main"
git branch -d feature/short-description

# 7. Bump MINOR version + update docs + tag the release
#    manifest.json  →  "version": "1.1.0"
#    CHANGELOG.md   →  add ## [1.1.0] - YYYY-MM-DD  (Added section)
git add manifest.json CHANGELOG.md
git commit -m "chore: bump version to 1.1.0"
git tag -a v1.1.0 -m "Release v1.1.0 - Weekly hydration chart"
```

---

## 🎨 UI Polish / Cosmetic Tweaks

```bash
# 1. Create a ui branch
git checkout -b ui/short-description
# e.g. ui/progress-ring-animation

# 2. Work ONLY in popup.css (and popup.html if structural)
#    - Never touch background.js for a UI-only pass
#    - Use existing CSS variables — never hardcode colors or sizes

# 3. Reload extension → visually verify at default popup size

# 4. Commit
git add .
git commit -m "ui(popup): description of visual change"

# 5. Merge into main (same process as above)

# 6. Bump PATCH version + update CHANGELOG.md (Changed section)
```

---

## 🚀 Pushing to GitHub

After any merge to `main`:

```bash
git push origin main
git push origin --tags   # only if you created a new tag
```

---

## 📋 Pre-Merge Checklist

Run through this before merging any branch into `main`:

- [ ] Works correctly on Chrome and Brave?
- [ ] No existing features broken?
- [ ] No leftover `console.log` debug lines?
- [ ] Commit message follows the convention (`feat:`, `fix:`, `ui:`, `chore:`, `docs:`)?
- [ ] `manifest.json` version bumped?
- [ ] `CHANGELOG.md` updated with a new dated section?

---

## 📁 Which File to Touch — At a Glance

| What you're changing                       | File(s) to edit                          |
|--------------------------------------------|------------------------------------------|
| Alarms, storage, notifications, state      | `src/background/background.js`           |
| Popup layout / HTML structure              | `src/ui/popup/popup.html`                |
| Visual styles, colors, animations          | `src/ui/popup/popup.css`                 |
| Button clicks, UI logic, rendering         | `src/ui/popup/popup.js`                  |
| App version                                | `manifest.json` + `CHANGELOG.md`         |
| Architecture docs / AI guidelines          | `DEVELOPMENT.md`                         |
| This workflow guide                        | `WORKFLOW.md`                            |
| Public-facing overview & install steps     | `README.md`                              |

---

## 🔢 Version Bump Reference (SemVer)

| Change type                            | Version bump        | Example             |
|----------------------------------------|---------------------|---------------------|
| Bug fix, patch, small chore            | PATCH `x.x.+1`      | `1.0.1` → `1.0.2`  |
| New feature, backward-compatible       | MINOR `x.+1.0`      | `1.0.2` → `1.1.0`  |
| Breaking redesign or full overhaul     | MAJOR `+1.0.0`      | `1.1.0` → `2.0.0`  |

> **Note**: The UI footer version is read automatically from `manifest.json` at runtime —
> you never need to update it manually.

---

## 💡 Tips for Working with AI (Antigravity)

- **Start with DEVELOPMENT.md**: Tell Antigravity to read it first so it follows the architecture.
- **One task at a time**: Don't try to add 3 features in one session. Do one, merge it, then start the next.
- **Ask for a plan first**: For complex features, ask for an implementation plan before any code is written.
- **Review diffs**: Ask Antigravity to explain what changed so you understand your own codebase.
- **Enforce standards**: If something looks off, say *"Check DEVELOPMENT.md and follow the architecture."*

---

## 🤝 Contributing

If you're a new contributor (or forking this project):

1. Read **[`DEVELOPMENT.md`](DEVELOPMENT.md)** fully before writing any code — it defines the architecture, message protocol, and all coding standards.
2. Follow the branch naming and commit conventions defined above.
3. Test on both Chrome and Brave before opening a Pull Request.
4. Open a PR against `main` with a clear description of what changed and why.
