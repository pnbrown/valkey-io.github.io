// Resized copies of the blog's lead image and author avatars (Zola's resize_image, op=fill, webp q80).
import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { allImageJobs, type ImageJob } from '../../../lib/blog';

export async function getStaticPaths() {
  const jobs = await allImageJobs();
  return [...jobs.entries()].map(([url, job]) => ({
    params: { name: url.split('/').pop()!.replace(/\.webp$/, '') },
    props: { job },
  }));
}

export const GET: APIRoute = async ({ props }) => {
  const { file, width, height } = props.job as ImageJob;
  const buf = await sharp(file).resize(width, height, { fit: 'cover', position: 'centre' }).webp({ quality: 80 }).toBuffer();
  return new Response(new Uint8Array(buf), { headers: { 'Content-Type': 'image/webp' } });
};
