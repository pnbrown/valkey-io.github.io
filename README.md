# Valkey.io website

This repo contains the source for the valkey.io website (build scripts, template, blog posts, stylesheets, etc.).
The build integrates content from [`valkey-io/valkey-doc`](https://github.com/valkey-io/valkey-doc) and the commands definitions from [`valkey-io/valkey`](https://github.com/valkey-io/valkey), [`valkey-io/valkey-bloom`](https://github.com/valkey-io/valkey-bloom), and [`valkey-io/valkey-json`](https://github.com/valkey-io/valkey-json) (see [Build Locally](#build-locally) below for more details)

## Contributing

We welcome contributions! Please see our [CONTRIBUTING](CONTRIBUTING.md) page to learn more about how to contribute to the website.

## Security

If you discover potential security issues, see the reporting instructions on our [CONTRIBUTING](CONTRIBUTING.md#security-issue-notifications) page for more information.

## Build Locally

This site is built with [Astro](https://astro.build/) 7 (Node 22.23.4 or newer; `.nvmrc` names the version).

**Writing a blog post or editing content?** You don't need to install anything.
Edit the Markdown on GitHub and open a pull request: the PR gets a preview link to the built site.

**No Node on your machine?** Open this repo in [GitHub Codespaces](https://github.com/codespaces), or in VS Code with "Reopen in Container".
The dev container in `.devcontainer/` installs everything, including the documentation checkouts below. Then run `npm run dev`.

To set it up yourself:

1. Switch to the directory with your fork of this repo.
2. `npm ci`
3. `npm run dev`, then open `http://localhost:4321/`.
   Astro rebuilds on changes to templates, styles and content in this repo.
   Changes to the documentation checkouts below need a restart of `npm run dev`.

`npm run build` writes the site to `public/` (the same folder the Zola build used, so CI, previews and the link checks are unchanged).
Static files such as images, fonts and scripts live in `static/`.

### Checking catalog entries

The clients and integrations entries in `_data/libraries/` are checked by `build/validate-libraries.py`, against the rules in `_data/libraries/schema.json` and the SPDX license list.
CI runs it on pull requests that change the catalog and before every deploy.
To run it locally with [uv](https://docs.astral.sh/uv/), which installs the dependencies pinned in the script's `# /// script` header:

```shell
./build/validate-libraries.py
```

Without uv, install the dependencies listed in that header yourself, then run `python3 build/validate-libraries.py` with the Python version the header requires.

The script downloads the SPDX license list, so it needs network access.

## Building additional content

**By default, the site will build without documentation topics or the command reference.**
The content for documentation topics is stored within the `valkey-io/valkey-doc` repo.
The content for the command reference page is in the `valkey-io/valkey` repo, plus the module repos.
The clients and integrations pages (`/clients/`, `/integrations/`) are built from `_data/libraries/` in this repo, so they need no other repo.

To build the topics and the command reference, check out these repos next to this one (same parent directory), then restart `npm run dev` or rerun `npm run build`.
No setup script is needed: the build reads the checkouts directly.

```shell
cd ..
for r in valkey-doc valkey valkey-bloom valkey-json valkey-search valkey-large-object; do
  git clone --depth 1 https://github.com/valkey-io/$r
done
```

To use checkouts somewhere else, set `VALKEY_DOC_DIR`, `VALKEY_DIR`, `VALKEY_BLOOM_DIR`, `VALKEY_JSON_DIR`, `VALKEY_SEARCH_DIR` or `VALKEY_LARGE_OBJECT_DIR` (see `src/lib/paths.mjs`).

```mermaid
flowchart TD
    A[Webpage: /topics/keyspace/ ] --> B[Template: src/templates/docs-page.astro]
    B --> H[Repo: valkey-io/valkey-doc ] --> I[File: /topics/keyspace.md ] --> Y[Topic content]
    C[Webpage: /commands/set/ ] --> D[Template: src/templates/command-page.astro]
    D --> F[Repo: valkey-io/valkey and module repos ] --> G[File: /src/commands/set.json ] --> X[Command metadata]
    D --> H --> J[File: /commands/set.md ] --> Z[Command description]
```

Extra front matter for individual topics, such as redirects from old URLs, is in `build/custom-frontmatter/topics/`.
Commit description changes to your copy of `valkey-io/valkey-doc` and command JSON changes to `valkey-io/valkey` (or the module repo).

### Checking links

Pull requests and deploys check the built site for links to missing pages or `#anchors`, and for valkey-doc links that weren't converted to site URLs.
To run the checks locally (needs [lychee](https://lychee.cli.rs/) and jq), check out the documentation repos as above, then:

```shell
npm run build
build/broken-links.sh public
build/unconverted-doc-links.sh public
```

## License

This project is licensed under the BSD-3-Clause License.
