import { getImage } from 'astro:assets';
import type { Photo } from './content';
import { formatDate, joinMeta } from './format';

/**
 * Widths generated for every photograph. The browser picks one using `sizes`, so a phone
 * downloads a ~720px image and a 4K display a 2560px one, never the original.
 */
const WIDTHS = [360, 540, 720, 960, 1280, 1600, 2048, 2560];

export interface PhotoView {
  id: string;
  index: number;
  src: string;
  srcset: string;
  width: number;
  height: number;
  ratio: number;
  alt: string;
  title?: string;
  caption?: string;
  color: string;
  /** "Boston, MA · 2 Nov 2026" */
  place?: string;
  /** "Fujifilm X100V · 23 mm · ƒ/2 · 1/250 s · ISO 200", or "iPhone 15 Pro · ƒ/1.8 · 1/120 s · ISO 64" */
  exposure?: string;
  fixture: boolean;
  draft: boolean;
}

export async function toPhotoView(photo: Photo, index: number): Promise<PhotoView> {
  const image = photo.data.image as ImageMetadata;
  const widths = WIDTHS.filter((w) => w < image.width);
  widths.push(Math.min(image.width, WIDTHS.at(-1)!));
  const result = await getImage({ src: image, widths, format: 'webp', quality: 82 });
  const d = photo.data;
  // Phones report their lens as "<model> back camera 6.8mm f/1.78" and a physical focal length
  // that means little; for them the model and the exposure say enough.
  const camera = d.camera?.replace(/^Apple\s+/, '');
  const phone = Boolean(camera && d.lens?.startsWith(camera));
  return {
    id: photo.id,
    index,
    src: result.src,
    srcset: result.srcSet.attribute,
    width: image.width,
    height: image.height,
    ratio: image.width / image.height,
    alt: d.alt,
    title: d.title,
    caption: d.caption,
    color: d.color ?? '#141414',
    place: joinMeta([d.location, d.date && formatDate(d.date)]) || undefined,
    exposure:
      joinMeta([camera, !phone && d.lens, !phone && d.focalLength, d.aperture, d.shutter, d.iso ? `ISO ${d.iso}` : undefined]) ||
      undefined,
    fixture: d.fixture,
    draft: d.draft,
  };
}

export const toPhotoViews = (photos: Photo[]) => Promise.all(photos.map((p, i) => toPhotoView(p, i)));
