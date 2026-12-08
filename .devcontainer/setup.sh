#!/usr/bin/env bash
# Runs once when the dev container is created: installs the npm packages and checks out the docs repos,
# so `npm run dev` shows the topics and command reference too. The checkouts go in the home folder, which is
# always writable (the folder above the repo may belong to root); devcontainer.json points the build at them.
set -euo pipefail
npm ci
mkdir -p "$HOME/valkey-src"
for repo in valkey-doc valkey valkey-bloom valkey-json valkey-search valkey-large-object; do
  [ -d "$HOME/valkey-src/$repo" ] || git clone --depth 1 "https://github.com/valkey-io/$repo" "$HOME/valkey-src/$repo"
done
echo "Ready: run 'npm run dev' and open the forwarded port 4321."
