'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { slugify } from '@/lib/slug'
import { sortVariants, variantImages } from '@/lib/products'
import { uploadPhoto } from '@/lib/photo-upload'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { Plus, X, Upload, Images, Check } from 'lucide-react'
import type { Product, Tag, ProductCategory } from '@/types'
import { adminInput as inputClass, adminLabel as labelClass } from '@/app/admin/adminStyles'

interface ProductFormProps {
  product?: Product
  tags: Tag[]
  categories: ProductCategory[]
  /** Coleções this product may be placed in. */
  collections: Array<{ id: string; name: string }>
  mode: 'create' | 'edit'
}

interface VariantDraft {
  id: string
  /** Group key. Free text: she names the group, so a union would exclude hers. */
  type: string
  label: string
  value: string
  stock: number
  price_modifier: number
  /** Hex swatch, or '' when this group has no colour to show. */
  color: string
  images: string[]
  /** Overrides the product's type for shipping weight. */
  category_id: string
  /** As loaded. False once sold out, or when taken off the shop with stock left. */
  is_active: boolean
  /** The stock as loaded, or null for a variant added in this form. */
  loadedStock: number | null
  /** Ticked to put a variant that is off the shop with stock left back on sale. */
  relist?: boolean
}

const sameImages = (a: string[], b: string[]) => a.length === b.length && a.every((url, i) => url === b[i])

export function ProductForm({ product, tags, categories, collections, mode }: ProductFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)

  const [name, setName] = useState(product?.name ?? '')
  // The English site shows this, or the Portuguese name while it is empty.
  const [nameEn, setNameEn] = useState(product?.name_en ?? '')
  const [slug, setSlug] = useState(product?.slug ?? '')
  const [description, setDescription] = useState(product?.description ?? '')
  // The same for the description.
  const [descriptionEn, setDescriptionEn] = useState(product?.description_en ?? '')
  const [price, setPrice] = useState(product?.price?.toString() ?? '')
  const [isActive, setIsActive] = useState(product?.is_active ?? true)
  // FEATURE ON HOLD: the "Item surpresa" checkbox is commented out below, so
  // this just preserves whatever the product already had on save.
  const isSurprise = product?.is_surprise ?? false
  const [categoryId, setCategoryId] = useState(product?.category_id ?? '')
  const [collectionId, setCollectionId] = useState(product?.collection_id ?? '')
  const [isFeatured, setIsFeatured] = useState(product?.is_featured ?? false)
  const [images, setImages] = useState<string[]>(product?.images ?? [])
  const [selectedTags, setSelectedTags] = useState<string[]>(
    product?.tags?.map((t) => t.id) ?? []
  )
  const [allTags, setAllTags] = useState<Tag[]>(tags)
  const [newTag, setNewTag] = useState('')
  const [addingTag, setAddingTag] = useState(false)
  // Listed as the shop lists them (1, 2 … 10). Only when the form opens, so
  // a variant does not jump while its name is being typed.
  const [variants, setVariants] = useState<VariantDraft[]>(
    sortVariants(product?.variants ?? []).map((v) => ({
      ...v,
      images: variantImages(v),
      color: v.color ?? '',
      category_id: v.category_id ?? '',
      is_active: v.is_active !== false,
      loadedStock: v.stock,
    })) as VariantDraft[]
  )
  // Pieces of a product without variants. One of a kind unless she has more.
  const [stock, setStock] = useState(product?.stock ?? 1)
  // A variant's photos may be ones already on this product: she picks them
  // again instead of uploading the same file twice (one photograph of all
  // the pieces, numbered, shown on every variant). The pool is every photo
  // on the product, its own first, plus any taken off a variant while the
  // form is open, so a slip can be undone without uploading again.
  const [pickingFor, setPickingFor] = useState<string | null>(null)
  const [seenPhotos, setSeenPhotos] = useState<string[]>(() => [
    ...(product?.images ?? []),
    ...(product?.variants ?? []).flatMap((v) => variantImages(v)),
  ])
  const photoPool = [...new Set([...images, ...variants.flatMap((v) => v.images), ...seenPhotos])]

  function handleNameChange(n: string) {
    setName(n)
    if (mode === 'create') setSlug(slugify(n))
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files
    if (!files || files.length === 0) return
    setUploading(true)
    const urls: string[] = []
    for (const file of Array.from(files)) {
      const result = await uploadPhoto('products', file)
      if ('error' in result) toast.error(`Erro no upload: ${result.error}`)
      else urls.push(result.url)
    }
    setImages((prev) => [...prev, ...urls])
    setSeenPhotos((prev) => [...prev, ...urls])
    setUploading(false)
  }

  function removeImage(url: string) {
    setImages((prev) => prev.filter((i) => i !== url))
  }

  function toggleTag(id: string) {
    setSelectedTags((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    )
  }

  /**
   * Creates a tag without leaving the product form. Tags are global, so this
   * one stays even if the product is never saved — same as the Tags page.
   */
  async function handleAddTag() {
    // Named tagName/tagSlug on purpose: plain name/slug would shadow the
    // product's own state and mislead the next person editing this.
    const tagName = newTag.trim()
    if (!tagName) return

    const tagSlug = slugify(tagName)
    if (!tagSlug) {
      toast.error('Esse nome não é válido para uma tag.')
      return
    }

    // Already on screen — just select it rather than complaining.
    const onScreen = allTags.find((t) => t.slug === tagSlug)
    if (onScreen) {
      if (!selectedTags.includes(onScreen.id)) toggleTag(onScreen.id)
      setNewTag('')
      toast.info(`"${onScreen.name}" já existia e foi selecionada.`)
      return
    }

    setAddingTag(true)
    const supabase = createClient()
    const { data, error } = await supabase
      .from('tags')
      .insert({ name: tagName, slug: tagSlug, type: 'product_type' })
      .select()
      .single()

    if (error) {
      // 23505 = the slug exists but was created elsewhere; adopt it.
      if (error.code === '23505') {
        const { data: existing } = await supabase
          .from('tags')
          .select('*')
          .eq('slug', tagSlug)
          .single()
        if (existing) {
          setAllTags((prev) => [...prev, existing as Tag])
          setSelectedTags((prev) => [...prev, (existing as Tag).id])
          setNewTag('')
          setAddingTag(false)
          toast.info(`"${(existing as Tag).name}" já existia e foi selecionada.`)
          return
        }
      }
      setAddingTag(false)
      toast.error(`Erro ao criar tag: ${error.message}`)
      return
    }

    setAllTags((prev) => [...prev, data as Tag])
    setSelectedTags((prev) => [...prev, (data as Tag).id])
    setNewTag('')
    setAddingTag(false)
    toast.success(`Tag "${tagName}" criada`)
  }

  async function handleVariantImageUpload(variantId: string, e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files
    if (!files || files.length === 0) return
    setUploading(true)
    const urls: string[] = []
    for (const file of Array.from(files)) {
      const result = await uploadPhoto('variants', file)
      if ('error' in result) toast.error(`Erro no upload da imagem: ${result.error}`)
      else urls.push(result.url)
    }
    // Appends, so picking a second batch adds to the gallery instead of
    // replacing what was already uploaded.
    setVariants((prev) =>
      prev.map((v) => (v.id === variantId ? { ...v, images: [...v.images, ...urls] } : v))
    )
    setSeenPhotos((prev) => [...prev, ...urls])
    setUploading(false)
    // Lets the same file be picked again after a removal.
    e.target.value = ''
  }

  function removeVariantImage(variantId: string, url: string) {
    setVariants((prev) =>
      prev.map((v) =>
        v.id === variantId ? { ...v, images: v.images.filter((i) => i !== url) } : v
      )
    )
  }

  /** A photo already on the product, added to a variant's photos, or taken off them again. */
  function toggleVariantImage(variantId: string, url: string) {
    setVariants((prev) =>
      prev.map((v) =>
        v.id !== variantId
          ? v
          : { ...v, images: v.images.includes(url) ? v.images.filter((i) => i !== url) : [...v.images, url] }
      )
    )
  }

  /**
   * Gives every other variant this one's photos: one photograph showing all
   * the pieces, picked once instead of on each variant. It replaces what the
   * others had, so it asks first when any had different photos.
   */
  function copyToAllVariants(source: VariantDraft) {
    const others = variants.filter((v) => v.id !== source.id)
    const differing = others.filter((v) => v.images.length > 0 && !sameImages(v.images, source.images)).length
    if (
      differing > 0 &&
      !window.confirm(
        `${differing === 1 ? 'Uma variante já tem' : `${differing} variantes já têm`} outras imagens. Trocá-las pelas desta?`
      )
    ) {
      return
    }
    setVariants((prev) => prev.map((v) => (v.id === source.id ? v : { ...v, images: [...source.images] })))
    toast.success(
      others.length === 1 ? 'Imagens copiadas para a outra variante.' : `Imagens copiadas para as outras ${others.length} variantes.`,
      { description: 'Carrega em Guardar para ficarem.' }
    )
  }

  function addVariant() {
    setVariants((prev) => [
      ...prev,
      { id: `new-${Date.now()}`, type: 'color', label: '', value: '', stock: 1, price_modifier: 0, color: '', images: [], category_id: '', is_active: true, loadedStock: null },
    ])
  }

  function updateVariant(id: string, field: keyof VariantDraft, val: string | number | boolean) {
    setVariants((prev) => prev.map((v) => (v.id === id ? { ...v, [field]: val } : v)))
  }

  function removeVariant(id: string) {
    setVariants((prev) => prev.filter((v) => v.id !== id))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name || !slug || !price) return
    setLoading(true)
    const supabase = createClient()

    const kept = variants.filter((v) => v.value)

    // Stock is written only when she changed it (or, on a new product, made
    // it more than the one the database starts with). An order placed while
    // the form was open has already taken its piece, and saving a new
    // description must not give it back.
    const stockChanged = mode === 'create' ? stock !== 1 : stock !== (product?.stock ?? 1)
    // Written only when she typed or changed it, so a project that has not
    // run migrations/2026-11-28-product-english.sql still saves the rest.
    // The English description likewise (2026-11-29-product-description-english.sql).
    const nameEnChanged = nameEn.trim() !== (product?.name_en ?? '').trim()
    const descriptionEnChanged = descriptionEn.trim() !== (product?.description_en ?? '').trim()
    const productData = {
      name,
      ...(nameEnChanged ? { name_en: nameEn.trim() || null } : {}),
      slug,
      description,
      ...(descriptionEnChanged ? { description_en: descriptionEn.trim() || null } : {}),
      price: parseFloat(price),
      is_active: isActive,
      is_surprise: isSurprise,
      category_id: categoryId || null,
      // A product holding sub-products cannot itself sit inside one; the DB
      // trigger enforces this too, so the select is disabled rather than
      // letting the save fail with a Postgres error.
      collection_id: collectionId || null,
      is_featured: isFeatured,
      images,
      // A product with variants sells through them; its own stock is unused.
      ...(kept.length === 0 && stockChanged ? { stock: Math.max(0, stock) } : {}),
    }
    let productId = product?.id

    const { data: saved, error } =
      mode === 'create'
        ? await supabase.from('products').insert(productData).select('id').single()
        : await supabase.from('products').update(productData).eq('id', productId!).select('id').single()
    if (error || !saved) {
      toast.error(
        error && /name_en/i.test(error.message)
          ? 'Não foi possível guardar o nome em inglês: falta correr a migração supabase/migrations/2026-11-28-product-english.sql.'
          : error && /description_en/i.test(error.message)
            ? 'Não foi possível guardar a descrição em inglês: falta correr a migração supabase/migrations/2026-11-29-product-description-english.sql.'
          : error && /stock/i.test(error.message)
            ? 'Não foi possível guardar o stock: falta correr a migração supabase/migrations/2026-11-19-stock-sells-out.sql.'
            : error?.message ?? 'Erro ao guardar o produto'
      )
      setLoading(false)
      return
    }
    productId = saved.id

    await supabase.from('product_tags').delete().eq('product_id', productId!)
    if (selectedTags.length > 0) {
      await supabase.from('product_tags').insert(selectedTags.map((tag_id) => ({ product_id: productId!, tag_id })))
    }

    // Variants are saved in place: changed, added and removed one by one.
    // Deleting and re-adding them all gave each a new id on every save,
    // which emptied carts holding one, cut past orders off from it, and
    // switched sold-out ones back on.
    //
    // Listed explicitly rather than spread — the draft's client-side `id`
    // must not be sent, and this way new draft fields can't leak into the DB.
    const fields = (v: VariantDraft) => ({
      product_id: productId!,
      type: v.type,
      label: v.label,
      value: v.value,
      price_modifier: v.price_modifier,
      color: v.color || null,
      images: v.images,
      // The legacy singular column is kept in sync so anything still
      // reading it during the transition shows the lead photo.
      image: v.images[0] ?? null,
      category_id: v.category_id || null,
    })
    // A variant sells while it has stock: setting it decides whether the
    // variant is on sale. Left alone, so is the variant, so one taken off
    // the shop with stock left stays off.
    const stockFields = (v: VariantDraft) => ({ stock: Math.max(0, v.stock), is_active: v.stock > 0 })

    const failures: string[] = []
    const note = (label: string, error: { message: string } | null) => {
      if (error) failures.push(`${label}: ${error.message}`)
    }

    const removed = (product?.variants ?? []).filter((old) => !kept.some((v) => v.id === old.id)).map((v) => v.id)
    if (removed.length) {
      note('remover', (await supabase.from('product_variants').delete().in('id', removed)).error)
    }
    for (const v of kept.filter((d) => d.loadedStock !== null)) {
      const row = v.stock !== v.loadedStock || v.relist ? { ...fields(v), ...stockFields(v) } : fields(v)
      note(v.value, (await supabase.from('product_variants').update(row).eq('id', v.id)).error)
    }
    const added = kept.filter((d) => d.loadedStock === null)
    if (added.length) {
      note('novas', (await supabase.from('product_variants').insert(added.map((v) => ({ ...fields(v), ...stockFields(v) })))).error)
    }
    if (failures.length) {
      toast.error(`O produto foi guardado, mas houve um erro nas variantes (${failures.join('; ')})`)
      setLoading(false)
      return
    }

    toast.success(mode === 'create' ? 'Produto criado!' : 'Produto atualizado!')
    router.push('/admin/products')
    router.refresh()
    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
      {/* Basic info */}
      {/* The name in both languages, side by side, as the tags are. */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className={labelClass}>Nome *</Label>
          <Input required value={name} onChange={(e) => handleNameChange(e.target.value)} className={`${inputClass} h-10`} />
        </div>
        <div className="space-y-1.5">
          <Label className={labelClass}>Nome em inglês</Label>
          <Input
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder={name || 'ex. Glasses case'}
            className={`${inputClass} h-10 ${nameEn.trim() ? '' : 'border-amber-400'}`}
          />
          <p className="text-[13px] text-gray-600">
            O que aparece no site em inglês. Vazio, aparece o nome em português.
          </p>
        </div>
        <div className="space-y-1.5">
          <Label className={labelClass}>Slug *</Label>
          <Input required value={slug} onChange={(e) => setSlug(e.target.value)} className={`${inputClass} h-10 font-mono`} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className={labelClass}>Descrição</Label>
        <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} className={`${inputClass} resize-none`} />
      </div>

      {/* One under the other rather than side by side: a paragraph needs the width. */}
      <div className="space-y-1.5">
        <Label className={labelClass}>Descrição em inglês</Label>
        <Textarea
          value={descriptionEn}
          onChange={(e) => setDescriptionEn(e.target.value)}
          rows={4}
          placeholder={description ? undefined : 'ex. Made from a decorative cushion (outside) and a sheet (inside).'}
          className={`${inputClass} resize-none ${description.trim() && !descriptionEn.trim() ? 'border-amber-400' : ''}`}
        />
        <p className="text-[13px] text-gray-600">
          O que aparece no site em inglês. Vazio, aparece a descrição em português.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5 w-40">
          <Label className={labelClass}>Preço (€) *</Label>
          <Input required type="number" step="0.01" min="0" value={price} onChange={(e) => setPrice(e.target.value)} className={`${inputClass} h-10`} />
        </div>

        <div className="space-y-1.5">
          <Label className={labelClass}>Tipo de Produto</Label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full h-10 px-2 text-sm bg-white border border-gray-300 text-[#0D0D0D] rounded-sm"
          >
            <option value="">Sem tipo</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.weight_g}g)
              </option>
            ))}
          </select>
          <p className="text-[13px] text-gray-600">
            Define o peso usado para calcular o custo de envio.
          </p>
        </div>
      </div>

      {/* Coleção */}
      <div className="space-y-1.5">
        <Label className={labelClass}>Coleção</Label>
        <select
          value={collectionId}
          onChange={(e) => setCollectionId(e.target.value)}
          className="w-full h-10 px-2 text-sm bg-white border border-gray-300 text-[#0D0D0D] rounded-sm"
        >
          <option value="">Sem coleção</option>
          {collections.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <p className="text-[13px] text-gray-600">
          Também pode juntar produtos a uma coleção em <strong>Coleções</strong>,
          escolhendo pelas fotografias.
        </p>
      </div>

      {/* Flags */}
      <div className="flex flex-col gap-3">
        <label className="flex items-center gap-2 text-sm text-[#0D0D0D] cursor-pointer">
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="accent-[#0D0D0D]" />
          Ativo (visível na loja)
        </label>
        <div>
          <label className="flex items-center gap-2 text-sm text-[#0D0D0D] cursor-pointer">
            <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} className="accent-[#0D0D0D]" />
            Destaque na página inicial
          </label>
          <p className="text-[13px] text-gray-600 mt-1">
            A página inicial mostra apenas os destaques. Todos os produtos
            continuam visíveis em Loja.
          </p>
        </div>
        {/* FEATURE ON HOLD: surpresa flag
        <label className="flex items-center gap-2 text-sm text-[#0D0D0D] cursor-pointer">
          <input type="checkbox" checked={isSurprise} onChange={(e) => setIsSurprise(e.target.checked)} className="accent-[#0D0D0D]" />
          Item surpresa
        </label>
        */}
      </div>

      {/* Images */}
      <div className="space-y-2">
        <Label className={labelClass}>Imagens</Label>
        <div className="flex flex-wrap gap-2">
          {images.map((url) => (
            <div key={url} className="relative w-20 h-20 bg-gray-100 overflow-hidden rounded-sm">
              {/* Resized, never the original: a phone photo is several MB,
                  and every download of it is paid for in Supabase egress. */}
              <Image src={url} alt="" fill sizes="80px" className="object-cover" />
              <button
                type="button"
                onClick={() => removeImage(url)}
                className="absolute top-0.5 right-0.5 w-5 h-5 bg-black/60 text-white flex items-center justify-center rounded-sm"
              >
                <X size={10} />
              </button>
            </div>
          ))}
          <label className="w-20 h-20 bg-gray-50 border border-dashed border-gray-300 rounded-sm flex flex-col items-center justify-center cursor-pointer hover:border-[#0D0D0D] transition-colors">
            <Upload size={14} className="text-gray-600" />
            <span className="text-[11px] text-gray-600 mt-1">{uploading ? '...' : 'Upload'}</span>
            <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
          </label>
        </div>
      </div>

      {/* Tags */}
      <div className="space-y-2">
        <Label className={labelClass}>Tags</Label>
        <div className="flex flex-wrap gap-2">
          {allTags.map((tag) => (
            <button
              key={tag.id}
              type="button"
              onClick={() => toggleTag(tag.id)}
              className={[
                'px-3 py-1 text-[11px] font-semibold tracking-wide uppercase border rounded-sm transition-colors',
                selectedTags.includes(tag.id)
                  ? 'bg-[#0D0D0D] text-white border-[#0D0D0D]'
                  : 'border-gray-300 text-gray-600 hover:border-[#0D0D0D]',
              ].join(' ')}
            >
              {tag.name}
            </button>
          ))}
        </div>

        {/* Inline creation. Enter must be intercepted — this sits inside the
            product form, so it would otherwise submit the whole product. */}
        <div className="flex gap-2 pt-1">
          <Input
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleAddTag()
              }
            }}
            placeholder="Nova tag, em português..."
            className={`${inputClass} h-9 max-w-56`}
          />
          <button
            type="button"
            onClick={handleAddTag}
            disabled={addingTag || !newTag.trim()}
            className="flex items-center gap-1.5 h-9 px-4 bg-[#0D0D0D] text-white text-[11px] font-semibold tracking-wide uppercase rounded-sm hover:bg-[#5C4030] transition-colors disabled:opacity-40"
          >
            <Plus size={12} /> {addingTag ? 'A criar...' : 'Criar'}
          </button>
        </div>
        <p className="text-xs text-gray-500">
          A tag fica disponível para todos os produtos. O nome em inglês junta-se depois, em{' '}
          <Link href="/admin/tags" className="underline hover:text-[#0D0D0D]">
            Tags
          </Link>
          .
        </p>
      </div>

      {/* Stock of a product without variants. With variants, each has its own. */}
      {variants.length === 0 && (
        <div className="space-y-1.5">
          <Label className={labelClass}>Stock</Label>
          <Input
            type="number"
            min="0"
            value={stock}
            onChange={(e) => setStock(parseInt(e.target.value) || 0)}
            className={`${inputClass} h-10 w-28`}
          />
          {stock <= 0 ? (
            <p className="text-[13px] text-red-600">
              Esgotado: a loja mostra-o a cinzento com &ldquo;Já fui!&rdquo; e já não se pode
              comprar. Aumenta o stock para o voltar a pôr à venda.
            </p>
          ) : (
            <p className="text-[13px] text-gray-600">
              Quantas peças há. Normalmente 1, porque cada peça é única: uma encomenda tira-a, e
              o produto fica esgotado.
            </p>
          )}
        </div>
      )}

      {/* Variants */}
      <div className="space-y-3">
        <Label className={labelClass}>Variantes</Label>
        <p className="text-[13px] text-gray-600">
          Cada variante tem o seu stock, normalmente 1. A 0 fica esgotada e não se pode comprar;
          quando estão todas esgotadas, a loja mostra o produto a cinzento com &ldquo;Já
          fui!&rdquo;.
        </p>
        {variants.map((v) => (
          <div key={v.id} className="pb-4 border-b border-gray-100 last:border-0">
            <div className="flex gap-3 items-start">
              {/* Variant gallery. The first image leads the product page. */}
              <div className="flex-shrink-0 w-14">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-600 mb-1">Imagens</p>
                <div className="flex flex-col gap-1">
                  {v.images.map((img) => (
                    <div key={img} className="relative w-14 h-16 overflow-hidden rounded-sm bg-gray-100">
                      <Image src={img} alt="" fill sizes="56px" className="object-cover" />
                      <button
                        type="button"
                        onClick={() => removeVariantImage(v.id, img)}
                        aria-label="Remover imagem"
                        className="absolute top-0 right-0 w-4 h-4 bg-[#0D0D0D] text-white flex items-center justify-center rounded-bl-sm"
                      >
                        <X size={8} />
                      </button>
                    </div>
                  ))}
                  <label className="cursor-pointer group">
                    <div className="w-14 h-10 bg-gray-50 border border-dashed border-gray-300 group-hover:border-[#0D0D0D] rounded-sm flex flex-col items-center justify-center transition-colors">
                      <Upload size={12} className="text-gray-500 group-hover:text-[#0D0D0D] transition-colors" />
                      <span className="text-[8px] text-gray-500 group-hover:text-[#0D0D0D] transition-colors">Add</span>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => handleVariantImageUpload(v.id, e)}
                      className="hidden"
                    />
                  </label>
                  {photoPool.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setPickingFor(pickingFor === v.id ? null : v.id)}
                      aria-expanded={pickingFor === v.id}
                      title="Escolher uma imagem já carregada neste produto"
                      className={`group w-14 h-10 border border-dashed rounded-sm flex flex-col items-center justify-center transition-colors ${
                        pickingFor === v.id ? 'bg-white border-[#0D0D0D]' : 'bg-gray-50 border-gray-300 hover:border-[#0D0D0D]'
                      }`}
                    >
                      <Images size={12} className="text-gray-500 group-hover:text-[#0D0D0D] transition-colors" />
                      <span className="text-[8px] text-gray-500 group-hover:text-[#0D0D0D] transition-colors">Escolher</span>
                    </button>
                  )}
                </div>
                {v.images.length > 1 && (
                  <p className="text-[9px] text-gray-500 mt-1 leading-tight">A 1.ª é a principal</p>
                )}
              </div>

              {/* Fields */}
              <div className="flex-1 space-y-2">
                <div className="grid grid-cols-2 sm:grid-cols-[1fr_1fr_1fr_auto_72px_72px_auto] gap-2 items-end">
                  {/* Replaces the old single-option "Tipo" select, which did
                      nothing since Surpresa went on hold. This one decides the
                      variant's shipping weight. */}
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-600">
                      Tipo de Produto
                    </p>
                    <select
                      value={v.category_id}
                      onChange={(e) => updateVariant(v.id, 'category_id', e.target.value)}
                      className="w-full h-9 px-2 text-xs bg-white border border-gray-300 text-[#0D0D0D] rounded-sm"
                    >
                      <option value="">Usar o do produto</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.weight_g}g)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-600">Grupo</p>
                    <Input value={v.label} onChange={(e) => updateVariant(v.id, 'label', e.target.value)} placeholder="ex. Tecido" className={`${inputClass} h-9 text-xs`} />
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-600">Nome</p>
                    <Input value={v.value} onChange={(e) => updateVariant(v.id, 'value', e.target.value)} placeholder="ex. Veludo Verde" className={`${inputClass} h-9 text-xs`} />
                  </div>
                  {/* A swatch she clicks, never a hex she types. Optional on
                      purpose: a group of sizes has no colour, and the shop
                      falls back to showing the option's name. */}
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-600">Cor</p>
                    <div className="flex items-center gap-1.5 h-9">
                      <label
                        className="relative w-9 h-9 rounded-sm border border-gray-300 overflow-hidden cursor-pointer flex-shrink-0"
                        title={v.color ? `Cor: ${v.color}` : 'Escolher cor'}
                      >
                        {v.color ? (
                          <span className="block w-full h-full" style={{ backgroundColor: v.color }} />
                        ) : (
                          // Diagonal rule reads as "none" without needing a word.
                          <span className="block w-full h-full bg-white bg-[linear-gradient(to_top_right,transparent_47%,#d1d5db_47%,#d1d5db_53%,transparent_53%)]" />
                        )}
                        <input
                          type="color"
                          value={v.color || '#000000'}
                          onChange={(e) => updateVariant(v.id, 'color', e.target.value)}
                          className="absolute inset-0 opacity-0 cursor-pointer"
                          aria-label="Cor da variante"
                        />
                      </label>
                      {v.color && (
                        <button
                          type="button"
                          onClick={() => updateVariant(v.id, 'color', '')}
                          className="text-[10px] text-gray-500 hover:text-red-500 transition-colors leading-tight"
                        >
                          sem<br />cor
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-600">Stock</p>
                    <Input type="number" min="0" value={v.stock} onChange={(e) => updateVariant(v.id, 'stock', parseInt(e.target.value) || 0)} className={`${inputClass} h-9 text-xs`} />
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-600">+€</p>
                    <Input type="number" step="0.01" value={v.price_modifier} onChange={(e) => updateVariant(v.id, 'price_modifier', parseFloat(e.target.value) || 0)} className={`${inputClass} h-9 text-xs`} />
                  </div>
                  <button type="button" onClick={() => removeVariant(v.id)} className="col-span-2 sm:col-span-1 h-9 w-9 flex items-center justify-center text-gray-500 hover:text-red-500 transition-colors">
                    <X size={14} />
                  </button>
                </div>

                {v.stock <= 0 ? (
                  <p className="text-[12px] text-red-600">
                    Esgotada: não se pode comprar. Aumenta o stock para a voltar a pôr à venda.
                  </p>
                ) : !v.is_active && v.stock === v.loadedStock ? (
                  // Off the shop with stock left: refused before stock ran out
                  // on its own, or taken off prod by the migrate script.
                  <label className="flex items-center gap-2 text-[12px] text-amber-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!v.relist}
                      onChange={(e) => updateVariant(v.id, 'relist', e.target.checked)}
                      className="accent-[#0D0D0D]"
                    />
                    Fora da loja. Voltar a pôr à venda ao guardar
                  </label>
                ) : null}

                {v.images.length > 0 && variants.length > 1 && (
                  <button
                    type="button"
                    onClick={() => copyToAllVariants(v)}
                    className="text-[12px] text-gray-600 underline underline-offset-2 hover:text-[#0D0D0D] transition-colors"
                  >
                    Usar estas imagens em todas as variantes
                  </button>
                )}
              </div>
            </div>

            {/* The product's photos, to pick from: on and off with a click. */}
            {pickingFor === v.id && (
              <div className="mt-3 sm:ml-[68px] p-3 bg-gray-50 border border-gray-200 rounded-sm space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[13px] text-gray-700 leading-relaxed">
                    As imagens já carregadas neste produto. Carrega numa para a juntar a esta variante,
                    ou outra vez para a tirar.
                  </p>
                  <button
                    type="button"
                    onClick={() => setPickingFor(null)}
                    className="text-[12px] font-semibold text-gray-600 hover:text-[#0D0D0D] transition-colors"
                  >
                    Fechar
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {photoPool.map((url) => {
                    const chosen = v.images.includes(url)
                    return (
                      <button
                        key={url}
                        type="button"
                        onClick={() => toggleVariantImage(v.id, url)}
                        aria-pressed={chosen}
                        aria-label={chosen ? 'Tirar esta imagem da variante' : 'Juntar esta imagem à variante'}
                        className={`relative w-16 h-16 overflow-hidden rounded-sm bg-gray-100 ring-offset-1 transition-shadow ${
                          chosen ? 'ring-2 ring-[#0D0D0D]' : 'ring-1 ring-gray-200 hover:ring-gray-500'
                        }`}
                      >
                        <Image src={url} alt="" fill sizes="64px" className="object-cover" />
                        {chosen && (
                          <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-[#0D0D0D] text-white rounded-sm flex items-center justify-center">
                            <Check size={10} />
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={addVariant}
          className="flex items-center gap-2 px-4 h-9 bg-[#0D0D0D] text-white text-[11px] font-semibold tracking-wide uppercase hover:bg-[#5C4030] transition-colors rounded-sm"
        >
          <Plus size={12} /> Adicionar Variante
        </button>
      </div>

      <div className="flex gap-3 pt-4">
        <Button type="submit" disabled={loading} className="bg-[#0D0D0D] text-white hover:bg-gray-800 tracking-widest uppercase text-xs font-medium rounded-sm h-11 px-8">
          {loading ? 'A guardar...' : mode === 'create' ? 'Criar Produto' : 'Guardar Alterações'}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()} className="border-gray-300 text-[#0D0D0D] hover:bg-gray-50 tracking-widest uppercase text-xs font-medium rounded-sm h-11 px-6">
          Cancelar
        </Button>
      </div>
    </form>
  )
}
