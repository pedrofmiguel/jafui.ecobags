import { createClient } from '@/lib/supabase/client'

/**
 * Every photograph the backoffice puts in storage goes through here.
 *
 * Photos arrive straight from a phone at several MB each, and Supabase
 * charges for every byte each time anything downloads one: the site's image
 * resizer fetching the original, a backoffice thumbnail, a migration. So a
 * photo is shrunk in the browser before it leaves, to at most LONG_EDGE
 * pixels on its long side, which turns a 4 MB phone photo into a few hundred
 * KB with no visible loss at the sizes the site shows (the largest is the
 * full-screen view).
 *
 * Each upload gets a path of its own and is never replaced at that path, so
 * caches (the browser's, Supabase's CDN, the image resizer's) may keep it
 * for a year.
 */

const LONG_EDGE = 2000
const QUALITY = 0.82
const BUCKET = 'product-images'
const CACHE_SECONDS = '31536000'

/** Collision-resistant path. Module scope: Date.now() and Math.random() trip react-hooks/purity in a component. */
function photoPath(folder: string, file: File): string {
  const ext = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : 'jpg'
  return `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

/**
 * A file the browser cannot draw: a camera's RAW (.CR2, .NEF), an iPhone
 * HEIC outside Safari, a PDF. Visitors' browsers could not show it either,
 * so it is refused rather than stored (two 27 MB RAWs once went up as
 * Sobre photos).
 */
export class UnreadablePhoto extends Error {}

/**
 * True when some pixel is even partly see-through: a cut-out, which must
 * stay PNG (JPEG would fill the background black). Every fourth pixel is
 * enough to find a transparent background.
 */
function hasTransparency(ctx: CanvasRenderingContext2D, width: number, height: number): boolean {
  const { data } = ctx.getImageData(0, 0, width, height)
  for (let i = 3; i < data.length; i += 16) if (data[i] < 255) return true
  return false
}

/**
 * The photo, smaller: WebP where the browser can write it; otherwise JPEG,
 * or PNG only for a cut-out with a transparent background. Returned as it
 * was when shrinking would not make it smaller, and GIFs and SVGs always
 * are. Throws UnreadablePhoto for a file the browser cannot read.
 */
export async function shrinkPhoto(file: File): Promise<File> {
  if (/gif|svg/.test(file.type)) return file
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new UnreadablePhoto(file.name)
  }
  try {
    const scale = Math.min(1, LONG_EDGE / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

    let blob = await toBlob(canvas, 'image/webp', QUALITY)
    // Safari cannot write WebP and hands back a PNG instead. A PNG of a
    // photograph is several MB (they arrived at 4-5 MB each), so only a
    // real cut-out stays PNG; everything else becomes JPEG.
    if (!blob || blob.type !== 'image/webp') {
      const cutOut = /png|webp/.test(file.type) && hasTransparency(ctx, canvas.width, canvas.height)
      blob = cutOut ? await toBlob(canvas, 'image/png', 1) : await toBlob(canvas, 'image/jpeg', QUALITY)
    }
    if (!blob || blob.size >= file.size) return file

    const ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg'
    const base = file.name.replace(/\.[^.]*$/, '') || 'foto'
    return new File([blob], `${base}.${ext}`, { type: blob.type })
  } catch {
    return file
  } finally {
    bitmap.close()
  }
}

/**
 * Shrinks a photo and puts it in storage under `folder`, returning its
 * public address, or the reason it could not go up.
 */
export async function uploadPhoto(folder: string, file: File): Promise<{ url: string } | { error: string }> {
  let photo: File
  try {
    photo = await shrinkPhoto(file)
  } catch (e) {
    if (!(e instanceof UnreadablePhoto)) throw e
    const ext = file.name.includes('.') ? file.name.split('.').pop()!.toUpperCase() : ''
    return {
      error: `«${file.name}» não pode ser usada: o formato${ext ? ` ${ext}` : ''} não aparece no site. Exporta a fotografia como JPEG ou PNG e carrega essa.`,
    }
  }
  const path = photoPath(folder, photo)
  const storage = createClient().storage.from(BUCKET)
  const { error } = await storage.upload(path, photo, {
    cacheControl: CACHE_SECONDS,
    contentType: photo.type || undefined,
  })
  if (error) return { error: error.message }
  return { url: storage.getPublicUrl(path).data.publicUrl }
}
