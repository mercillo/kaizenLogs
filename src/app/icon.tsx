import { appIcon } from "@/features/brand/app-icon";

// /icon/32 for the browser tab; /icon/192 and /icon/512 for the home
// screen (listed in manifest.ts).
const SIZES = [32, 192, 512];

export function generateImageMetadata() {
  return SIZES.map((size) => ({
    id: String(size),
    size: { width: size, height: size },
    contentType: "image/png",
  }));
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  return appIcon(Number(await id));
}
