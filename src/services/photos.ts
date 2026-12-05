/**
 * Topic photos. All are real photographs from Wikimedia Commons, almost all
 * public-domain USDA images taken on Texas farms. Licenses and credits are in
 * src/assets/photos/credits.json and shown on the About page.
 *
 * Images are imported (not referenced as string paths) so Vite fingerprints
 * them and resolves them against the GitHub Pages base path.
 */
import cattle from '../assets/photos/cattle.jpg';
import citrus from '../assets/photos/citrus.jpg';
import corn from '../assets/photos/corn.jpg';
import cotton from '../assets/photos/cotton.jpg';
import goats from '../assets/photos/goats.jpg';
import hero from '../assets/photos/hero.jpg';
import irrigation from '../assets/photos/irrigation.jpg';
import livestock from '../assets/photos/livestock.jpg';
import pecans from '../assets/photos/pecans.jpg';
import pests from '../assets/photos/pests.jpg';
import rangeland from '../assets/photos/rangeland.jpg';
import soil from '../assets/photos/soil.jpg';
import sorghum from '../assets/photos/sorghum.jpg';
import vegetables from '../assets/photos/vegetables.jpg';
import wheat from '../assets/photos/wheat.jpg';
import credits from '../assets/photos/credits.json';

export const PHOTOS: Record<string, string> = {
  cattle,
  citrus,
  corn,
  cotton,
  goats,
  hero,
  irrigation,
  livestock,
  pecans,
  pests,
  rangeland,
  soil,
  sorghum,
  vegetables,
  wheat,
};

export interface PhotoCredit {
  file: string;
  title: string;
  source: string;
  author: string;
  license: string;
  license_url: string;
}

export const PHOTO_CREDITS = credits as Record<string, PhotoCredit>;

export const photoFor = (key?: string) => PHOTOS[key || 'hero'] || PHOTOS.hero;

// 640px versions for the library cards (about 60 KB each instead of 150-360 KB).
const thumbFiles = import.meta.glob<string>('../assets/photos/thumbs/*.jpg', { eager: true, import: 'default' });
const THUMBS: Record<string, string> = Object.fromEntries(
  Object.entries(thumbFiles).map(([path, url]) => [path.split('/').pop()!.replace('.jpg', ''), url])
);
export const thumbFor = (key?: string) => THUMBS[key || 'hero'] || THUMBS.hero || photoFor(key);
