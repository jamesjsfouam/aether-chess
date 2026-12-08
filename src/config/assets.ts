export function publicAsset(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
}

declare const __AETHER_STUDIO_HDRI__: readonly string[];

export function studioLight(exr: string, hdr: string): string {
  const file = __AETHER_STUDIO_HDRI__.includes(exr) ? exr : hdr;
  return publicAsset('assets/hdri/' + file);
}

export const STUDIO_ENVIRONMENT = studioLight('photo_studio_loft_hall_4k.exr', 'studio_small_08_1k.hdr');

declare const __AETHER_BOARD_TEXTURES__: readonly string[];

export const STUDIO_STONE = __AETHER_BOARD_TEXTURES__.includes('slate_floor_diff_4k.jpg')
  ? publicAsset('assets/textures/board/slate_floor_diff_4k.jpg')
  : publicAsset('assets/textures/stone_diffuse.jpg');
