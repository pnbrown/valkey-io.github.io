import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { topicsLoader, commandsLoader } from './lib/docs-loaders';

// Every Markdown file from the `content/` tree, unchanged from the Zola site: TOML (+++) front matter, as Zola had it
// (title, date, description, aliases, authors, taxonomies, extra, template, page_template, ...).
const content = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './content',
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: z
    .object({
      title: z.string().optional(),
      description: z.string().optional(),
      date: z.coerce.date().optional(),
      updated: z.coerce.date().optional(),
      draft: z.boolean().optional(),
      slug: z.string().optional(),
      path: z.string().optional(),
      aliases: z.array(z.string()).optional(),
      authors: z.array(z.string()).optional(),
      template: z.string().optional(),
      page_template: z.string().optional(),
      sort_by: z.string().optional(),
      render: z.boolean().optional(),
      taxonomies: z.record(z.string(), z.array(z.string())).optional(),
      extra: z.record(z.string(), z.any()).optional(),
    })
    .passthrough(),
});

// Documentation read straight from the valkey-doc / valkey checkouts (see src/lib/paths.mjs)
const topics = defineCollection({ loader: topicsLoader() });
const commands = defineCollection({ loader: commandsLoader() });

export const collections = { content, topics, commands };
