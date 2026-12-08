# Moving an open template pull request from Zola to Astro

The site moved from Zola to Astro.
Content did not move: posts, authors and events are still Markdown with TOML front matter in `content/`, and images, fonts and scripts are still in `static/`.
So blog posts, participants, clients and release pages apply to this branch as they are.
Only changes to templates and styles need porting.

## Where each Zola file went

| Zola | Astro |
| --- | --- |
| `templates/default.html`, `includes/head.html` | `src/layouts/Base.astro` (header, footer, `<head>`, banner) |
| `templates/includes/email-list.html` | `src/components/EmailList.astro` |
| `templates/index.html` | `src/pages/index.astro` |
| `templates/<name>.html` used by a page's `template =` or a section's `page_template =` | `src/templates/<name>.astro` (same name) |
| `templates/macros/*.html`, `includes/*.html` | `src/components/*.astro`, `src/lib/*.ts` |
| `templates/404.html` | `src/pages/404.astro` |
| `templates/atom.xml` | `src/pages/atom.xml.ts`, `src/pages/events/atom.xml.ts` |
| `templates/docs*.html`, `command*.html`, macros `docs.html`, `nav.html`, `command.html` | `src/templates/docs*.astro`, `command*.astro`, `src/components/Docs*.astro`, `src/lib/docs-*.ts` |
| `templates/valkey-website-template.md` | unchanged (the release automation reads it) |
| `sass/*.scss` | `src/styles/*.scss` (`styles.scss` is the entry point) |
| `config.toml` `[extra]` docs menu, nav sources, review list, slug exceptions | `src/lib/paths.mjs` |
| `config.toml` `extra.banner` | `src/lib/site-config.mjs` (`banner`) |
| `build/init-topics.sh`, `init-commands.sh` | not needed: the build reads `../valkey-doc`, `../valkey`, ... directly |

## Template syntax

| Tera (Zola) | Astro |
| --- | --- |
| `{% extends "default.html" %}` and `{% block content %}` | wrap the page in `<Base page={page}>...</Base>` (see `src/templates/fullwidth.astro`) |
| `{{ page.title }}`, `page.extra.x` | `{page.title}`, `page.extra.x` (a `Page` from `src/lib/content.ts`) |
| `{{ page.content \| safe }}` | `<slot />` |
| `{% for p in section.pages %}` | `getSectionPages(sectionUrl)` in the frontmatter fence, then `.map()` |
| `get_page(path=...)`, `get_section(path=...)` | `getPage(id)`, `getSection(path)` |
| `load_data(path=...)` | read the file with `fs` and parse it (`yaml`, `smol-toml`) |
| `resize_image(...)` | `src/lib/blog.ts` `resizedUrl`, `src/lib/home-data.ts` thumbnails (sharp) |
| `{{ x \| markdown \| safe }}` | `md(x)` from `src/lib/home-data.ts`, then `set:html` |
| `{{< youtube id="..." />}}` in Markdown | unchanged (`src/lib/remark-shortcodes.mjs`) |
| `{% raw %}...{% endraw %}` in Markdown | unchanged (dropped from the output) |

## Try it

```shell
npm ci
npm run dev        # http://localhost:4321/
npm run build      # writes public/
```

Before and after screenshots at a few widths are the quickest review for a template change.
