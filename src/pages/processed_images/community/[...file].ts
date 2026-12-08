// Build-time thumbnails for the community photo strip (Zola resize_image(op="fit_width", width=800)).
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { getPage } from '../../../lib/content';
import { fitWidthThumb } from '../../../lib/home-data';

export async function getStaticPaths() {
  const home = await getPage('community/_index');
  const photos: Array<{ src: string }> = home?.extra.photos ?? [];
  const out = [];
  for (const p of photos) {
    const t = await fitWidthThumb(p.src, 800);
    out.push({ params: { file: t.url.replace('/processed_images/community/', '') }, props: { src: p.src, width: t.width } });
  }
  return out;
}

export async function GET({ props }: { props: { src: string; width: number } }) {
  const buf = await sharp(fs.readFileSync(path.join(process.cwd(), 'static', props.src.replace(/^\//, ''))))
    .resize({ width: props.width })
    .toBuffer();
  const ext = path.extname(props.src).slice(1).toLowerCase();
  const type = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : `image/${ext}`;
  return new Response(buf, { headers: { 'Content-Type': type } });
}
