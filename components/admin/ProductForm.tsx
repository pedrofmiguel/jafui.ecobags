'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { variantImages } from '@/lib/products'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { Plus, X, Upload } from 'lucide-react'
import type { Product, Tag, TagType, ProductCategory } from '@/types'
import { TAG_TYPE_LABELS } from '@/app/admin/tags/TagManager'
import { adminInput as inputClass, adminLabel as labelClass } from '@/app/admin/adminStyles'

interface ProductFormProps {
  product?: Product
  tags: Tag[]
  categories: ProductCategory[]
  /** Top-level products this one may be filed under. Excludes itself. */
  parents: Array<{ id: string; name: string }>
  /** Products that may be placed inside this one. Empty while creating. */
  candidates: Array<{ id: string; name: string }>
  /** Products already inside this one, as currently saved. */
  initialChildIds: string[]
  mode: 'create' | 'edit'
}

interface VariantDraft {
  id: string
  type: 'color' | 'surprise'
  label: string
  value: string
  stock: number
  price_modifier: number
  images: string[]
  /** Overrides the product's type for shipping weight. */
  category_id: string
}

/**
 * Collision-resistant storage path. Kept at module scope: Date.now() and
 * Math.random() are impure, and calling them inside the component body trips
 * react-hooks/purity even though these only ever run from event handlers.
 */
function uploadPath(folder: string, file: File): string {
  const ext = file.name.split('.').pop()
  return `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
}

export function ProductForm({ product, tags, categories, parents, candidates, initialChildIds, mode }: ProductFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)

  const [name, setName] = useState(product?.name ?? '')
  const [slug, setSlug] = useState(product?.slug ?? '')
  const [description, setDescription] = useState(product?.description ?? '')
  const [price, setPrice] = useState(product?.price?.toString() ?? '')
  const [isActive, setIsActive] = useState(product?.is_active ?? true)
  // FEATURE ON HOLD: the "Item surpresa" checkbox is commented out below, so
  // this just preserves whatever the product already had on save.
  const isSurprise = product?.is_surprise ?? false
  const [categoryId, setCategoryId] = useState(product?.category_id ?? '')
  const [parentId, setParentId] = useState(product?.parent_id ?? '')
  const [sellsDirectly, setSellsDirectly] = useState(product?.sells_directly ?? true)
  const [isFeatured, setIsFeatured] = useState(product?.is_featured ?? false)
  const [childIds, setChildIds] = useState<string[]>(initialChildIds)
  // Derived, not a prop: the "vende como produto" box and the Categoria lock
  // have to react the moment she ticks something, not after a save and reload.
  // The saved flag counts too, so a categoria created from the Categorias
  // screen still reads as one here before anything is filed inside it.
  const hasChildren = (product?.is_category ?? false) || childIds.length > 0
  const [images, setImages] = useState<string[]>(product?.images ?? [])
  const [selectedTags, setSelectedTags] = useState<string[]>(
    product?.tags?.map((t) => t.id) ?? []
  )
  const [allTags, setAllTags] = useState<Tag[]>(tags)
  const [newTag, setNewTag] = useState('')
  const [newTagType, setNewTagType] = useState<TagType>('product_type')
  const [addingTag, setAddingTag] = useState(false)
  const [variants, setVariants] = useState<VariantDraft[]>(
    (product?.variants ?? []).map((v) => ({
      ...v,
      images: variantImages(v),
      category_id: v.category_id ?? '',
    })) as VariantDraft[]
  )

  function autoSlug(n: string) {
    return n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
  }

  function handleNameChange(n: string) {
    setName(n)
    if (mode === 'create') setSlug(autoSlug(n))
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files
    if (!files || files.length === 0) return
    setUploading(true)
    const supabase = createClient()
    const urls: string[] = []
    for (const file of Array.from(files)) {
      const path = uploadPath('products', file)
      const { error } = await supabase.storage.from('product-images').upload(path, file)
      if (error) {
        toast.error(`Erro no upload: ${error.message}`)
      } else {
        const { data } = supabase.storage.from('product-images').getPublicUrl(path)
        urls.push(data.publicUrl)
      }
    }
    setImages((prev) => [...prev, ...urls])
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

    const tagSlug = autoSlug(tagName)
    if (!tagSlug) {
      toast.error('Esse nome não é válido para uma tag.')
      return
    }

    // Already on screen — just select it rather than complaining.
    const onScreen = allTags.find((t) => t.slug === tagSlug)
    if (onScreen) {
      if (!selectedTags.includes(onScreen.id)) toggleTag(onScreen.id)
      setNewTag('')
      toast.info(`"${onScreen.name}" já existia — foi selecionada.`)
      return
    }

    setAddingTag(true)
    const supabase = createClient()
    const { data, error } = await supabase
      .from('tags')
      .insert({ name: tagName, slug: tagSlug, type: newTagType })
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
          toast.info(`"${(existing as Tag).name}" já existia — foi selecionada.`)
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
    const supabase = createClient()
    const urls: string[] = []
    for (const file of Array.from(files)) {
      const path = uploadPath('variants', file)
      const { error } = await supabase.storage.from('product-images').upload(path, file)
      if (error) {
        toast.error(`Erro no upload da imagem: ${error.message}`)
      } else {
        const { data } = supabase.storage.from('product-images').getPublicUrl(path)
        urls.push(data.publicUrl)
      }
    }
    // Appends, so picking a second batch adds to the gallery instead of
    // replacing what was already uploaded.
    setVariants((prev) =>
      prev.map((v) => (v.id === variantId ? { ...v, images: [...v.images, ...urls] } : v))
    )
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

  function addVariant() {
    setVariants((prev) => [
      ...prev,
      { id: `new-${Date.now()}`, type: 'color', label: '', value: '', stock: 0, price_modifier: 0, images: [], category_id: '' },
    ])
  }

  function updateVariant(id: string, field: keyof VariantDraft, val: string | number) {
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

    const productData = {
      name,
      slug,
      description,
      price: parseFloat(price),
      is_active: isActive,
      is_surprise: isSurprise,
      category_id: categoryId || null,
      // A product holding sub-products cannot itself sit inside one; the DB
      // trigger enforces this too, so the select is disabled rather than
      // letting the save fail with a Postgres error.
      parent_id: hasChildren ? null : parentId || null,
      sells_directly: sellsDirectly,
      // Promotes a plain product the moment it gains children, and preserves
      // the flag on a categoria that is still empty.
      is_category: hasChildren,
      is_featured: isFeatured,
      images,
    }
    let productId = product?.id

    if (mode === 'create') {
      const { data, error } = await supabase.from('products').insert(productData).select('id').single()
      if (error) { toast.error(error.message); setLoading(false); return }
      productId = data.id
    } else {
      const { error } = await supabase.from('products').update(productData).eq('id', productId!)
      if (error) { toast.error(error.message); setLoading(false); return }
    }

    // Re-parent in both directions. The removals matter as much as the
    // additions: a product unticked here would otherwise stay inside the
    // categoria forever, with nothing in the UI still showing it.
    const addedChildren = childIds.filter((cid) => !initialChildIds.includes(cid))
    const removedChildren = initialChildIds.filter((cid) => !childIds.includes(cid))
    if (addedChildren.length > 0) {
      const { error } = await supabase.from('products').update({ parent_id: productId! }).in('id', addedChildren)
      if (error) { toast.error(error.message); setLoading(false); return }
    }
    if (removedChildren.length > 0) {
      const { error } = await supabase.from('products').update({ parent_id: null }).in('id', removedChildren)
      if (error) { toast.error(error.message); setLoading(false); return }
    }

    await supabase.from('product_tags').delete().eq('product_id', productId!)
    if (selectedTags.length > 0) {
      await supabase.from('product_tags').insert(selectedTags.map((tag_id) => ({ product_id: productId!, tag_id })))
    }

    await supabase.from('product_variants').delete().eq('product_id', productId!)
    const newVariants = variants.filter((v) => v.value)
    if (newVariants.length > 0) {
      // Listed explicitly rather than spread — the draft's client-side `id`
      // must not be sent, and this way new draft fields can't leak into the DB.
      await supabase.from('product_variants').insert(
        newVariants.map((v) => ({
          product_id: productId!,
          type: v.type,
          label: v.label,
          value: v.value,
          stock: v.stock,
          price_modifier: v.price_modifier,
          images: v.images,
          // The legacy singular column is kept in sync so anything still
          // reading it during the transition shows the lead photo.
          image: v.images[0] ?? null,
          category_id: v.category_id || null,
        }))
      )
    }

    toast.success(mode === 'create' ? 'Produto criado!' : 'Produto atualizado!')
    router.push('/admin/products')
    router.refresh()
    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
      {/* Basic info */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className={labelClass}>Nome *</Label>
          <Input required value={name} onChange={(e) => handleNameChange(e.target.value)} className={`${inputClass} h-10`} />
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
            <option value="">— Sem tipo —</option>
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

      {/* Hierarchy */}
      <div className="space-y-1.5">
        <Label className={labelClass}>Categoria</Label>
        <select
          value={parentId}
          onChange={(e) => setParentId(e.target.value)}
          disabled={hasChildren}
          className="w-full h-10 px-2 text-sm bg-white border border-gray-300 text-[#0D0D0D] rounded-sm disabled:bg-gray-100 disabled:text-gray-500"
        >
          <option value="">— Produto solto (sem categoria) —</option>
          {parents.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        {hasChildren ? (
          <p className="text-[13px] text-gray-600">
            Este produto é uma <strong>categoria</strong> e já tem produtos dentro,
            por isso não pode ser colocado dentro de outra.
          </p>
        ) : (
          <p className="text-[13px] text-gray-600">
            Deixe vazio para um produto solto. Escolha uma categoria para o
            colocar dentro dela — na loja aparece a categoria, e os produtos
            dentro dela ao abrir.
          </p>
        )}
      </div>

      {/* The inverse of the select above. Without this she can only build a
          categoria by opening every other product and pointing each one up,
          which is backwards from how she thinks about it. */}
      {mode === "edit" && (
        <div className="space-y-1.5">
          <Label className={labelClass}>Produtos nesta categoria</Label>
          {parentId ? (
            <p className="text-[13px] text-gray-600">
              Este produto está dentro de <strong>outra categoria</strong>, por isso
              não pode ter produtos dentro dele — só existe um nível.
            </p>
          ) : candidates.length === 0 ? (
            <p className="text-[13px] text-gray-600">
              Ainda não há produtos soltos para colocar aqui. Crie os produtos
              primeiro e depois volte a esta página para os agrupar.
            </p>
          ) : (
            <>
              <div className="max-h-56 overflow-y-auto border border-gray-300 rounded-sm bg-white divide-y divide-gray-100">
                {candidates.map((c) => (
                  <label
                    key={c.id}
                    className="flex items-center gap-2 px-3 py-2 text-sm text-[#0D0D0D] cursor-pointer hover:bg-gray-50"
                  >
                    <input
                      type="checkbox"
                      checked={childIds.includes(c.id)}
                      onChange={(e) =>
                        setChildIds((prev) =>
                          e.target.checked ? [...prev, c.id] : prev.filter((x) => x !== c.id)
                        )
                      }
                      className="accent-[#0D0D0D]"
                    />
                    {c.name}
                  </label>
                ))}
              </div>
              <p className="text-[13px] text-gray-600">
                {childIds.length === 0
                  ? "Escolha os produtos que pertencem a esta categoria. Assim que escolher o primeiro, este produto passa a ser uma categoria na loja."
                  : childIds.length + " produto(s) nesta categoria. Na loja aparece a categoria, e estes produtos ao abri-la."}
              </p>
            </>
          )}
        </div>
      )}

      {hasChildren && (
        <div className="space-y-1.5 border border-gray-300 rounded-sm p-4 bg-gray-50">
          <label className="flex items-start gap-2 text-sm text-[#0D0D0D] cursor-pointer">
            <input
              type="checkbox"
              checked={sellsDirectly}
              onChange={(e) => setSellsDirectly(e.target.checked)}
              className="accent-[#0D0D0D] mt-0.5"
            />
            <span>Esta categoria também se vende como produto</span>
          </label>
          <p className="text-[13px] text-gray-600">
            Desligado, a página da categoria só mostra os produtos que estão
            dentro dela, sem preço nem botão de compra.
          </p>
        </div>
      )}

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
              {/* eslint-disable-next-line @next/next/no-img-element -- next.config sets
                  images.unoptimized, so next/image would add no optimisation here,
                  and these are small admin-only thumbnails. */}
              <img src={url} alt="" className="w-full h-full object-cover" />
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
        <div className="space-y-3">
          {(['collection', 'product_type'] as TagType[]).map((group) => {
            const inGroup = allTags.filter((t) => (t.type ?? 'product_type') === group)
            if (inGroup.length === 0) return null
            return (
              <div key={group} className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-gray-600">
                  {TAG_TYPE_LABELS[group]}
                </p>
                <div className="flex flex-wrap gap-2">
                  {inGroup.map((tag) => (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTag(tag.id)}
                      className={`px-3 py-1 text-[11px] font-semibold tracking-wide uppercase border rounded-sm transition-colors ${
                        selectedTags.includes(tag.id)
                          ? 'bg-[#0D0D0D] text-white border-[#0D0D0D]'
                          : 'border-gray-300 text-gray-600 hover:border-[#0D0D0D]'
                      }`}
                    >
                      {tag.name}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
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
            placeholder="Nova tag..."
            className={`${inputClass} h-9 max-w-56`}
          />
          <select
            value={newTagType}
            onChange={(e) => setNewTagType(e.target.value as TagType)}
            aria-label="Tipo da nova tag"
            className="h-9 px-2 text-sm bg-white border border-gray-400 text-[#0D0D0D] rounded-sm"
          >
            <option value="product_type">{TAG_TYPE_LABELS.product_type}</option>
            <option value="collection">{TAG_TYPE_LABELS.collection}</option>
          </select>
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
          A tag fica disponível para todos os produtos.
        </p>
      </div>

      {/* Variants */}
      <div className="space-y-3">
        <Label className={labelClass}>Variantes</Label>
        {variants.map((v) => (
          <div key={v.id} className="flex gap-3 pb-4 border-b border-gray-100 last:border-0 items-start">
            {/* Variant gallery. The first image leads the product page. */}
            <div className="flex-shrink-0 w-14">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-600 mb-1">Imagens</p>
              <div className="flex flex-col gap-1">
                {v.images.map((img) => (
                  <div key={img} className="relative w-14 h-16 overflow-hidden rounded-sm bg-gray-100">
                    {/* eslint-disable-next-line @next/next/no-img-element -- see note above */}
                    <img src={img} alt="" className="w-full h-full object-cover" />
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
              </div>
              {v.images.length > 1 && (
                <p className="text-[9px] text-gray-500 mt-1 leading-tight">A 1.ª é a principal</p>
              )}
            </div>

            {/* Fields */}
            <div className="flex-1 space-y-2">
              <div className="grid grid-cols-2 sm:grid-cols-[1fr_1fr_1fr_72px_72px_auto] gap-2 items-end">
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
                    <option value="">— usar o do produto —</option>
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
            </div>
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
