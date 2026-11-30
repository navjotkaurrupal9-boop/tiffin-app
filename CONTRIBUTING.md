# How we work in this repo

## Golden rules
1. **Never commit directly to `main`.** Always work on your own branch.
2. **Pull before you start** and before you push.
3. **Edit only the files you own.** Every file starts with a comment showing its owner. Need to change someone else's file? Tell them first.
4. **Never commit secrets** (`.env`, passwords, Firebase keys).
5. **Commit small and often.** Push whenever something works, not once a week. Navjot reviews pull requests on a fixed day each week.

## One-time setup
```bash
git clone https://github.com/<navjot-username>/tiffin-app.git
cd tiffin-app
git config user.name  "Your Name"
git config user.email "your@email.com"
```
The whole folder structure arrives automatically. Do NOT create folders manually.

## Daily workflow
```bash
git checkout main
git pull                                 # get everyone's latest work
git checkout -b feature/<short-name>     # e.g. feature/login-screen

# ... edit your files ...

git add .
git commit -m "Add login screen UI"
git push -u origin feature/<short-name>
```
Then on GitHub click **Compare & pull request**. Navjot reviews and merges.

After it's merged:
```bash
git checkout main
git pull
git branch -d feature/<short-name>
```

## Branch names
`feature/<what>` new work, `fix/<what>` bug fix, `docs/<what>` documentation.

## Commit messages
Start with a verb: `Add packing list table`, `Fix cutoff check`. Avoid `update`, `changes`, `final`.

## Merge conflict?
Don't delete anything. Message Navjot, or in VS Code use Accept Current / Incoming / Both, then commit.
