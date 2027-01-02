#!/usr/bin/env bash
# Decides whether a commit changes the site. .github/workflows/deploy.yml runs it before each deploy. Vercel's own
# Git builds are off (vercel.json "git"). If they come back, set this script as "ignoreCommand" there.
#
# The exit codes are those of Vercel's Ignored Build Step, so they read backward:
#   exit 0 = skip this build
#   exit 1 = build

set -euo pipefail

# Never interfere with local or external CI invocations outside Vercel's remote build step.
if [ "${VERCEL:-}" != "1" ]; then
  echo "vercel-ignore: VERCEL!=1; proceeding with build."
  exit 1
fi

# Skip all non-production builds (PR previews, bot branches, feature branches).
if [ "${VERCEL_ENV:-}" != "production" ]; then
  echo "vercel-ignore: skipping non-production build (VERCEL_ENV=${VERCEL_ENV:-unset}, ref=${VERCEL_GIT_COMMIT_REF:-unset})."
  exit 0
fi

prev="${VERCEL_GIT_PREVIOUS_SHA:-}"
if [ -z "$prev" ]; then
  echo "vercel-ignore: no VERCEL_GIT_PREVIOUS_SHA; proceeding with build."
  exit 1
fi

# Shallow clones or force-pushed histories may not contain the previous commit.
if ! git cat-file -e "${prev}^{commit}" 2>/dev/null; then
  echo "vercel-ignore: previous commit $prev not in local git history; proceeding with build."
  exit 1
fi

head_sha="$(git rev-parse HEAD)"
prev_sha="$(git rev-parse "$prev")"
if [ "$prev_sha" = "$head_sha" ]; then
  echo "vercel-ignore: previous SHA equals HEAD (${head_sha:0:8}, likely manual redeploy); proceeding with build."
  exit 1
fi

# Inspect every changed file between the last production deploy and HEAD.
# Keep this allowlist synchronized with the verified build inputs of `npm run build` / `npm run db`.
changed_site=0
while IFS=$'\t' read -r status path1 path2; do
  [ -n "${status:-}" ] || continue
  for p in "$path1" "${path2:-}"; do
    [ -n "$p" ] || continue
    case "$p" in
      # Unit tests never affect built site output.
      *.test.ts|*.test.js|*.test.mjs)
        ;;
      # Dev-only OG filming route (astro.config.mjs only injects it when command === 'dev').
      src/og-film/*)
        ;;
      # Site source, layouts, components, client scripts, styles, and static assets.
      src/*|public/*)
        echo "vercel-ignore: site code/asset changed ($p); building."
        changed_site=1
        break 2
        ;;
      # Sync-only data files never read during `npm run build` or `npm run db`.
      data/board-aliases.json|data/field-decisions.json|data/scores/feed-fields.json)
        ;;
      # All other data files affect the site (including discovered*.json, link-health.json, field-review.json).
      data/*)
        echo "vercel-ignore: site data changed ($p); building."
        changed_site=1
        break 2
        ;;
      # Build-time scripts and their exact transitive dependencies.
      scripts/build-db.ts|scripts/lib/indexnow.ts|scripts/lib/indexnow-*.ts|scripts/lib/indexnow/*|scripts/lib/sitemap-meta.ts|scripts/lib/scores.ts|scripts/lib/util.ts)
        echo "vercel-ignore: build script changed ($p); building."
        changed_site=1
        break 2
        ;;
      # src/lib/bench-audit.ts reads scripts/leaderboards/*.ts filenames (not contents) via readdirSync.
      scripts/leaderboards/*.ts)
        case "$status" in
          A*|D*|R*|C*)
            echo "vercel-ignore: leaderboard importer filename changed ($status $p); building."
            changed_site=1
            break 2
            ;;
        esac
        ;;
      # Root build, dependency, TypeScript, and Vercel routing/header configs.
      astro.config.mjs|package.json|package-lock.json|tsconfig.json|vercel.json)
        echo "vercel-ignore: build config changed ($p); building."
        changed_site=1
        break 2
        ;;
    esac
  done
done < <(git -c core.quotepath=false diff --name-status "$prev_sha" "$head_sha")

if [ "$changed_site" -eq 1 ]; then
  exit 1
fi

echo "vercel-ignore: no site-affecting files changed between ${prev_sha:0:8} and ${head_sha:0:8}; skipping build."
exit 0
