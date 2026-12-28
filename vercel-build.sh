#!/bin/sh
set -eu
if [ "${VERCEL_ENV:-}" != production ] || [ "${VERCEL_GIT_COMMIT_REF:-}" != main ]; then
  exec npm run build
fi

# Keep this protected store on its existing database. Never seed during deploy.
case "${CONVEX_DEPLOY_KEY:-}" in
  'dev:perceptive-bloodhound-441|'*) ;;
  *) echo "Missing or mismatched store deployment key" >&2; exit 1 ;;
esac
if [ "${CONVEX_URL%/}" != https://perceptive-bloodhound-441.convex.cloud ]; then
  echo "Unexpected store database URL" >&2
  exit 1
fi
exec npx convex deploy --yes --typecheck disable --cmd 'npm run build'
