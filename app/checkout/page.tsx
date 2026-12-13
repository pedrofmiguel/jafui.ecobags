'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { useCartStore } from '@/lib/stores/cart'
import { useIsMounted } from '@/lib/hooks/useIsMounted'
import { OpeningSaved } from '@/components/ui/OpeningSaved'
import { countryOptions, HOME_COUNTRY } from '@/lib/countries'
import { addressFormat, normalizePostcode, postcodeFits } from '@/lib/address'
import { crossesCustoms, shipsTo, zoneFor } from '@/lib/shipping-zones'
import { createClient } from '@/lib/supabase/client'
import {
  estimateShipping,
  ratesForZone,
  toWeighedItems,
  formatWeight,
  DEFAULT_PACKAGING_WEIGHT_G,
} from '@/lib/shipping'
import { useT } from '@/components/i18n/I18nProvider'
import { interpolate } from '@/lib/i18n/dictionaries'
import type { ShippingRate } from '@/types'
import Image from 'next/image'
import Link from 'next/link'
import { toast } from 'sonner'
import { formatPrice } from '@/lib/format'
import { productName } from '@/lib/products'
import { consentText, PRIVACY_PATH, TERMS_LIVE, TERMS_PATH } from '@/lib/legal'
import { normaliseCopy } from '@/lib/copy'
import {
  ARRANGE_BY_EMAIL,
  marketDaysFrom,
  marketLink,
  marketWhen,
  upcomingMarkets,
  type MarketDay,
} from '@/lib/market-days'

type ShippingMethod = 'mail' | 'pickup'

export default function CheckoutPage() {
  const { items, totalPrice, clearCart } = useCartStore()
  // The saved cart is the browser's: until it has been read, the page says
  // it is opening rather than that the cart is empty (components/ui/OpeningSaved).
  const mounted = useIsMounted()
  const { t, locale } = useT()
  const [submitted, setSubmitted] = useState(false)
  const [orderId, setOrderId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod | null>(null)
  // A code ("PT"), not a name: see lib/countries.ts. Portugal to begin with.
  const [country, setCountry] = useState<string>(HOME_COUNTRY)
  // Only where the shop sends: Gibraltar is not on the list (lib/shipping-zones.ts).
  const countries = useMemo(() => countryOptions(locale).filter((c) => shipsTo(c.code)), [locale])
  const isHome = country === HOME_COUNTRY
  // Which address fields the country has, their names and formats.
  const addr = useMemo(() => addressFormat(country), [country])
  // Held here rather than read on submit: the postcode decides the zone in
  // Portugal (the islands) and Spain, so the price follows it as it is typed.
  const [postcode, setPostcode] = useState('')
  const [region, setRegion] = useState('')
  const postcodeRef = useRef<HTMLInputElement>(null)

  const [couponInput, setCouponInput] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null)
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [couponLoading, setCouponLoading] = useState(false)

  const [rates, setRates] = useState<ShippingRate[]>([])
  const [ratesLoaded, setRatesLoaded] = useState(false)
  const [packagingWeight, setPackagingWeight] = useState(DEFAULT_PACKAGING_WEIGHT_G)
  const [dbWeights, setDbWeights] = useState<Record<string, number>>({})
  // Hand delivery: the markets still to come (Localizações), and the one
  // chosen, or ARRANGE_BY_EMAIL. With none listed, the note says she will
  // be in touch, as before.
  const [markets, setMarkets] = useState<MarketDay[]>([])
  const [pickupMarket, setPickupMarket] = useState<string | null>(null)
  const choosingMarket = shippingMethod === 'pickup' && markets.length > 0

  const productIdKey = [...new Set(items.map((i) => i.product_id))].sort().join(',')

  useEffect(() => {
    const supabase = createClient()
    const productIds = productIdKey ? productIdKey.split(',') : []

    Promise.all([
      supabase.from('shipping_rates').select('*').order('max_weight_g'),
      supabase.from('site_settings').select('shipping_packaging_weight_g, copy').eq('id', 1).single(),
      productIds.length > 0
        ? supabase
            .from('products')
            .select(
              'id, category:product_categories(weight_g), product_variants(id, category:product_categories(weight_g))'
            )
            .in('id', productIds)
        : Promise.resolve({ data: [] }),
    ]).then(([ratesRes, settingsRes, productsRes]) => {
      if (ratesRes.data) setRates(ratesRes.data as ShippingRate[])
      setRatesLoaded(true)

      const pkg = settingsRes.data?.shipping_packaging_weight_g
      if (typeof pkg === 'number') setPackagingWeight(pkg)
      setMarkets(upcomingMarkets(marketDaysFrom(normaliseCopy(settingsRes.data?.copy))))

      // Keyed by variant id where the variant carries its own type, and by
      // product id as the fallback for items bought without a variant.
      const weights: Record<string, number> = {}
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const weightOf = (row: any) => {
        const c = Array.isArray(row?.category) ? row.category[0] : row?.category
        return c?.weight_g ? Number(c.weight_g) : undefined
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      for (const p of (productsRes.data ?? []) as any[]) {
        const productWeight = weightOf(p)
        if (productWeight) weights[p.id] = productWeight
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        for (const v of (p.product_variants ?? []) as any[]) {
          const variantWeight = weightOf(v)
          if (variantWeight) weights[v.id] = variantWeight
        }
      }
      setDbWeights(weights)
    })
  }, [productIdKey])

  // The postcode's own message when it does not fit the country's format,
  // or is somewhere the shop does not send (the Spanish islands, Ceuta,
  // Melilla), shown by the browser on submit like any other field's.
  useEffect(() => {
    const input = postcodeRef.current
    if (!input) return
    const fits = !postcode.trim() || postcodeFits(country, postcode)
    const message = isHome
      ? t.checkout.postalCodeFormat
      : interpolate(t.checkout.postalCodeExample, { example: addr.postcodeExample ?? '' })
    input.setCustomValidity(!fits ? message : !shipsTo(country, postcode) ? t.checkout.notShippedNote : '')
  }, [postcode, country, isHome, addr.postcodeExample, t, shippingMethod])

  // A postcode or state from another country never fits the new one, and
  // hand delivery is only in Portugal.
  function changeCountry(code: string) {
    setCountry(code)
    setPostcode('')
    setRegion('')
    if (code !== HOME_COUNTRY && shippingMethod === 'pickup') setShippingMethod('mail')
  }

  // The destination's price list (lib/shipping-zones.ts): by country, and by
  // postcode in Portugal and Spain, mainland until one is typed.
  const zone = zoneFor(country, postcode)
  const served = shipsTo(country, postcode)
  const customs = crossesCustoms(country)

  // The database is the source of truth; the cart snapshot is only a fallback
  // for items added before this lookup resolves or if the fetch fails.
  const estimate = estimateShipping(
    toWeighedItems(items).map((item, i) => ({
      ...item,
      weight_g:
        (items[i].variant?.id ? dbWeights[items[i].variant!.id] : undefined) ??
        dbWeights[items[i].product_id] ??
        item.weight_g,
    })),
    ratesForZone(rates, zone),
    packagingWeight
  )

  // Pickup is always free; mail uses the weight estimate (admin confirms on
  // approval). With no method chosen yet there is no fee at all: counting
  // the mail estimate here showed a total with postage in it beside a
  // shipping line of "–", so pickup looked dearer than it is.
  const shippingFee =
    shippingMethod === null ? null : shippingMethod === 'pickup' ? 0 : estimate.price
  const discount = appliedCoupon?.discount ?? 0
  const grandTotal = Math.max(0, totalPrice() - discount) + (shippingFee ?? 0)

  async function applyCoupon() {
    const code = couponInput.trim()
    if (!code) return

    setCouponLoading(true)
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotal: totalPrice() }),
      })
      const json = await res.json()

      // The server says which answer it is; the words are the dictionary's,
      // so they follow the language and can be changed in Textos.
      const c = t.checkout
      const answers: Record<string, string> = {
        applied: c.couponApplied,
        invalid: c.couponInvalid,
        inactive: c.couponInactive,
        expired: c.couponExpired,
        usedUp: c.couponUsedUp,
        minimum: c.couponMinimum,
        empty: c.couponEmpty,
        error: c.couponError,
      }
      const answer = answers[json.code]
      const text = answer
        ? interpolate(answer, { amount: json.amount ?? '', min: json.amount ?? '' })
        : (json.message ?? c.couponError)

      if (json.valid) {
        setAppliedCoupon({ code: code.toUpperCase(), discount: json.discount })
        setCouponMsg({ ok: true, text })
      } else {
        setAppliedCoupon(null)
        setCouponMsg({ ok: false, text })
      }
    } catch {
      setCouponMsg({ ok: false, text: t.checkout.couponError })
    }
    setCouponLoading(false)
  }

  function removeCoupon() {
    setAppliedCoupon(null)
    setCouponInput('')
    setCouponMsg(null)
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!shippingMethod) {
      toast.error(t.checkout.selectShipping)
      return
    }
    if (choosingMarket && !pickupMarket) {
      toast.error(t.checkout.selectMarket)
      return
    }

    setLoading(true)
    const form = e.currentTarget
    const data = new FormData(form)

    const shippingNote = shippingMethod === 'pickup'
      ? 'Método de envio: Entrega em Mãos (Porto)'
      : 'Método de envio: Envio por Correio'

    const userNotes = (data.get('notes') as string) || ''
    const combinedNotes = [shippingNote, userNotes].filter(Boolean).join('\n\n')

    const text = (name: string) => ((data.get(name) as string) || '').trim()
    const isMail = shippingMethod === 'mail'
    // The second line (andar, porta) rides on the first: orders keep one
    // address field.
    const address = [text('address'), text('address2')].filter(Boolean).join(', ')

    // Fields the country does not have go empty: Singapore has no city, Hong
    // Kong no postcode. The server checks the address by the same rules.
    const customer = {
      name: `${text('firstName')} ${text('lastName')}`.trim(),
      email: text('email'),
      phone: text('phone'),
      address: isMail ? address : '-',
      city: isMail ? (addr.city ? text('city') : '') : '-',
      // Portugal's typed as 4000000 or 4000-000, stored as 4000-000.
      postal_code: isMail ? (addr.postcode ? normalizePostcode(country, postcode) : '') : '-',
      region: isMail && addr.region ? region.trim() : undefined,
      country: isMail ? country : undefined,
      notes: combinedNotes,
    }

    const orderItems = items.map((item) => ({
      product_id: item.product_id,
      variant_id: item.variant?.id,
      quantity: item.quantity,
    }))

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer,
          items: orderItems,
          shippingMethod,
          couponCode: appliedCoupon?.code,
          pickupMarketId: choosingMarket ? pickupMarket : undefined,
        }),
      })

      const json = await res.json()

      if (!res.ok) {
        // The server's own reasons are technical and in English; the
        // customer gets the dictionary's words.
        console.error('Order failed:', json.error)
        // The market passed or left the list while the page was open: it
        // goes from the choices, to choose again.
        if (json.code === 'market') {
          setMarkets((prev) => prev.filter((m) => m.id !== pickupMarket))
          setPickupMarket(null)
        }
        toast.error(
          json.code === 'unavailable'
            ? t.checkout.unavailableError
            : json.code === 'address'
              ? served
                ? t.checkout.addressError
                : t.checkout.notShippedNote
              : json.code === 'market'
                ? t.checkout.marketError
                : t.checkout.genericError
        )
        setLoading(false)
        return
      }

      clearCart()
      setOrderId(json.orderId)
      setSubmitted(true)
    } catch {
      toast.error(t.checkout.connectionError)
      setLoading(false)
    }
  }

  // 16px text and 44px tall: under 16px, Safari on iPhone zooms the page
  // in on every field it focuses. The text box keeps its own height.
  const fieldBase =
    'w-full bg-transparent border-0 border-b border-border focus:border-ink text-[16px] text-ink outline-none transition-colors duration-150'
  const field = `${fieldBase} h-11`
  const label = 'block text-[13px] text-ink mb-1'
  const section = 'text-[12px] text-ink-muted mb-6'

  // Under the total, here and by the button on phones.
  const totalNote =
    shippingMethod === null
      ? t.checkout.shippingNotChosen
      : shippingMethod === 'mail'
        ? estimate.price == null
          ? t.checkout.shippingPending
          : t.checkout.shippingEstimated
        : null

  // What the country calls its postcode and its state or province.
  const postcodeLabel = {
    postal: t.checkout.postalCode,
    zip: t.checkout.zipCode,
    pin: t.checkout.pinCode,
    eircode: t.checkout.eircode,
  }[addr.postcodeKind]
  const regionFieldLabel = {
    state: t.checkout.regionState,
    province: t.checkout.regionProvince,
    prefecture: t.checkout.regionPrefecture,
    county: t.checkout.regionCounty,
    region: t.checkout.region,
  }[addr.regionKind]
  const fieldMark = (required: boolean) =>
    required ? ' *' : <span className="text-ink-muted"> {t.checkout.optional}</span>

  if (!mounted) return <OpeningSaved title={t.checkout.title} message={t.cart.loading} />

  if (items.length === 0 && !submitted) {
    return (
      <div className="max-w-[1100px] mx-auto px-6 sm:px-8 pt-32 pb-28">
        <div className="rise max-w-[46ch]">
          <h1 className="text-[30px] sm:text-[40px] leading-[1.1] tracking-[-0.02em] text-ink mb-5">
            {t.checkout.emptyTitle}
          </h1>
          <p className="text-[14px] text-ink-muted leading-[1.6] mb-10">{t.checkout.emptyBody}</p>
          <Link
            href="/products"
            className="inline-block border border-ink text-ink text-[13px] px-10 py-3.5 transition-[background-color,color,scale] duration-150 hover:bg-ink hover:text-paper active:scale-[0.96]"
          >
            {t.checkout.shopNow}
          </Link>
        </div>
      </div>
    )
  }

  if (submitted) {
    return (
      <div className="max-w-[1100px] mx-auto px-6 sm:px-8 pt-32 pb-28">
        <div className="rise max-w-[50ch] border-t border-ink pt-10">
          <p className="text-[11px] text-ink-faint mb-4">{t.checkout.thanks}</p>
          <h1 className="text-[30px] sm:text-[40px] leading-[1.1] tracking-[-0.02em] text-ink mb-4">
            {t.checkout.received}
          </h1>
          {orderId && (
            <p className="text-[12px] text-ink-muted tabular-nums mb-5">
              {t.checkout.reference} #{orderId.slice(0, 8).toUpperCase()}
            </p>
          )}
          <p className="text-[14px] text-ink-muted leading-[1.6] mb-10">
            {t.checkout.receivedBody}
            <br />
            {t.checkout.receivedBodySecond}
          </p>
          <Link
            href="/products"
            className="inline-block bg-ink text-paper text-[13px] px-10 py-3.5 transition-[background-color,scale] duration-150 hover:bg-ink-muted active:scale-[0.96]"
          >
            {t.checkout.keepShopping}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-[1200px] mx-auto px-6 sm:px-8 pt-32 pb-28">

      <header className="rise mb-14 max-w-[52ch]">
        <p className="text-[11px] text-ink-faint mb-4">{t.checkout.eyebrow}</p>
        <h1 className="text-[30px] sm:text-[40px] leading-[1.1] tracking-[-0.02em] text-ink mb-4">
          {t.checkout.title}
        </h1>
        <p className="text-[14px] text-ink-muted leading-[1.6]">{t.checkout.subtitle}</p>
      </header>

      <div className="rise grid grid-cols-1 lg:grid-cols-12 gap-x-10 gap-y-16" style={{ animationDelay: '100ms' }}>

        {/* ── Form ── */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-14">

          <section className="border-t border-ink pt-10" aria-labelledby="checkout-contact">
            <h2 id="checkout-contact" className={section}>{t.checkout.contactDetails}</h2>
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                <div>
                  <label htmlFor="firstName" className={label}>{t.checkout.firstName} *</label>
                  <input id="firstName" name="firstName" required autoComplete="given-name" className={field} />
                </div>
                <div>
                  <label htmlFor="lastName" className={label}>{t.checkout.lastName} *</label>
                  <input id="lastName" name="lastName" required autoComplete="family-name" className={field} />
                </div>
              </div>
              <div>
                <label htmlFor="email" className={label}>{t.checkout.email} *</label>
                <input
                  id="email"
                  name="email"
                  required
                  type="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  className={field}
                />
              </div>
              <div>
                <label htmlFor="phone" className={label}>{t.checkout.phone} *</label>
                <input id="phone" name="phone" type="tel" required autoComplete="tel" className={field} />
              </div>
            </div>
          </section>

          {/* Real radio buttons, hidden behind the two cards: required, so the
              browser itself points at them when none is chosen, and the
              arrow keys move between them. The submit button used to stay
              greyed out until a choice was made, with nothing saying why. */}
          <section className="border-t border-border pt-10" aria-labelledby="checkout-shipping">
            <h2 id="checkout-shipping" className={section}>{t.checkout.shippingMethod} *</h2>

            {/* The country before the choice: it decides what posting costs
                and whether hand delivery is possible at all. Below the
                cards, the price on them changed only after it was chosen. */}
            <div className="mb-8">
              <label htmlFor="country" className={label}>{t.checkout.country} *</label>
              <select
                id="country"
                name="country"
                required
                autoComplete="country"
                value={country}
                onChange={(e) => changeCountry(e.target.value)}
                className={`${field} cursor-pointer`}
              >
                {countries.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div role="radiogroup" aria-labelledby="checkout-shipping" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {([
                {
                  value: 'mail' as const,
                  label: t.checkout.mailLabel,
                  desc: t.checkout.mailDesc,
                  price:
                    estimate.price != null
                      ? formatPrice(estimate.price, locale)
                      : t.checkout.toBeCalculated,
                },
                {
                  value: 'pickup' as const,
                  label: t.checkout.pickupLabel,
                  desc: isHome ? t.checkout.pickupDesc : t.checkout.pickupPortugalOnly,
                  price: t.checkout.free,
                },
              ] as const).map(({ value, label: optLabel, desc, price }) => {
                const active = shippingMethod === value
                // Hand delivery is at markets around Porto: not for an
                // address abroad.
                const unavailable = value === 'pickup' && !isHome
                return (
                  <label
                    key={value}
                    className={`relative block p-5 text-left border transition-[border-color,scale] duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${
                      unavailable
                        ? 'cursor-not-allowed opacity-50 border-border'
                        : `cursor-pointer active:scale-[0.99] ${active ? 'border-ink' : 'border-border hover:border-ink-muted'}`
                    }`}
                  >
                    <input
                      type="radio"
                      name="shippingMethod"
                      value={value}
                      required
                      disabled={unavailable}
                      checked={active}
                      onChange={() => setShippingMethod(value)}
                      className="sr-only"
                    />
                    <div className="flex items-baseline justify-between gap-3 mb-1.5">
                      <p className={`text-[14px] tracking-[-0.01em] ${active ? 'text-ink' : 'text-ink-muted'}`}>
                        {optLabel}
                      </p>
                      <p className={`text-[13px] tabular-nums flex-shrink-0 ${active ? 'text-ink' : 'text-ink-muted'}`}>
                        {price}
                      </p>
                    </div>
                    <p className="text-[12px] leading-[1.5] text-ink-muted">{desc}</p>
                  </label>
                )
              })}
            </div>

            {shippingMethod === 'mail' && (
              <div className="mt-5 space-y-3 text-[13px] text-ink-muted leading-[1.6]">
                <p role={served ? undefined : 'alert'}>
                  {!served ? (
                    <>
                      <span className="text-[#B3261E]">{t.checkout.notShippedTitle}</span>{' '}
                      {t.checkout.notShippedNote}
                    </>
                  ) : estimate.unpriced && ratesLoaded ? (
                    <>
                      <span className="text-ink">{t.checkout.unpricedTitle}</span>{' '}
                      {t.checkout.unpricedNote}
                    </>
                  ) : estimate.overweight ? (
                    <>
                      <span className="text-ink">{t.checkout.overweightTitle}</span>{' '}
                      {t.checkout.overweightNote}
                    </>
                  ) : (
                    <>
                      <span className="text-ink">{t.checkout.estimateTitle}</span>{' '}
                      {interpolate(t.checkout.estimateNote, {
                        weight: formatWeight(estimate.weightG),
                      })}
                    </>
                  )}
                </p>
                {customs && (
                  <p>
                    <span className="text-ink">{t.checkout.customsTitle}</span> {t.checkout.customsNote}
                  </p>
                )}
              </div>
            )}

            {/* Hand delivery: which market to collect it at, from the ones
                still to come in Localizações, or none of them (arranged by
                email). Real radio buttons, required, as the cards above;
                a market's link sits beside its row rather than inside it. */}
            {choosingMarket && (
              <fieldset className="mt-8" aria-describedby="checkout-market-note">
                <legend className={label}>{t.checkout.pickupChooseTitle} *</legend>
                <p id="checkout-market-note" className="text-[13px] text-ink-muted leading-[1.6] mb-3">
                  {t.checkout.pickupChooseNote}
                </p>
                <div className="border-t border-border">
                  {[
                    ...markets.map((m) => ({
                      id: m.id,
                      title: m.name,
                      detail: [marketWhen(m, locale), m.place?.trim()].filter(Boolean).join(' · '),
                      link: marketLink(m),
                    })),
                    { id: ARRANGE_BY_EMAIL, title: t.checkout.pickupArrangeLabel, detail: t.checkout.pickupArrangeDesc, link: null },
                  ].map(({ id, title, detail, link }) => {
                    const active = pickupMarket === id
                    return (
                      <div key={id} className="flex items-stretch gap-3 border-b border-border">
                        <label className="flex flex-1 min-w-0 items-start gap-3 py-4 cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink">
                          <input
                            type="radio"
                            name="pickupMarket"
                            value={id}
                            required
                            checked={active}
                            onChange={() => setPickupMarket(id)}
                            className="sr-only"
                          />
                          <span
                            aria-hidden
                            className={`mt-[3px] grid h-4 w-4 flex-shrink-0 place-items-center rounded-full border transition-colors duration-150 ${active ? 'border-ink' : 'border-ink-muted'}`}
                          >
                            <span className={`h-2 w-2 rounded-full bg-ink transition-transform duration-150 ${active ? 'scale-100' : 'scale-0'}`} />
                          </span>
                          <span className="min-w-0">
                            <span className={`block text-[14px] leading-[1.4] ${active ? 'text-ink' : 'text-ink-muted'}`}>{title}</span>
                            {detail && <span className="block mt-0.5 text-[12px] leading-[1.5] text-ink-muted">{detail}</span>}
                          </span>
                        </label>
                        {link && (
                          <a
                            href={link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-shrink-0 self-center inline-flex items-center min-h-11 text-[12px] text-ink-muted underline underline-offset-2 hover:text-ink transition-colors"
                          >
                            {t.checkout.pickupMarketLink}
                            <span className="sr-only">: {title}</span>
                          </a>
                        )}
                      </div>
                    )
                  })}
                </div>
              </fieldset>
            )}

            {shippingMethod === 'pickup' && !choosingMarket && (
              <p className="mt-5 text-[13px] text-ink-muted leading-[1.6]">
                <span className="text-ink">{t.checkout.pickupNoteTitle}</span>{' '}
                {t.checkout.pickupNote}
              </p>
            )}
          </section>

          {/* Street, andar, then "4000-000 Porto", as a Portuguese address is
              written. Which of the fields after the street appear, what they
              are called and which are required follow the country chosen
              above (lib/address.ts): a state in the US, no postcode in Hong
              Kong, no city in Singapore. */}
          {shippingMethod === 'mail' && (
            <section className="border-t border-border pt-10" aria-labelledby="checkout-address">
              <h2 id="checkout-address" className={section}>{t.checkout.address}</h2>
              <div className="space-y-8">
                <div>
                  <label htmlFor="address" className={label}>{t.checkout.addressLine} *</label>
                  <input id="address" name="address" required autoComplete="address-line1" className={field} />
                </div>
                <div>
                  <label htmlFor="address2" className={label}>
                    {t.checkout.addressLine2} <span className="text-ink-muted">{t.checkout.optional}</span>
                  </label>
                  <input id="address2" name="address2" autoComplete="address-line2" className={field} />
                </div>
                {(addr.postcode || addr.city) && (
                  <div
                    className={
                      addr.postcode && addr.city
                        ? 'grid grid-cols-1 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-8'
                        : undefined
                    }
                  >
                    {addr.postcode && (
                      <div>
                        <label htmlFor="postal_code" className={label}>
                          {postcodeLabel}
                          {fieldMark(addr.postcodeRequired)}
                        </label>
                        {/* The number pad where postcodes are digits, and a
                            real one as the example. The format is checked on
                            submit (Portugal's typed with or without the dash). */}
                        <input
                          ref={postcodeRef}
                          id="postal_code"
                          name="postal_code"
                          required={addr.postcodeRequired}
                          autoComplete="postal-code"
                          value={postcode}
                          onChange={(e) => setPostcode(e.target.value)}
                          inputMode={addr.postcodeNumeric ? 'numeric' : undefined}
                          autoCapitalize={addr.postcodeNumeric ? undefined : 'characters'}
                          spellCheck={false}
                          placeholder={addr.postcodeExample}
                          maxLength={isHome ? 10 : 16}
                          className={`${field} placeholder:text-ink-faint`}
                        />
                      </div>
                    )}
                    {addr.city && (
                      <div>
                        <label htmlFor="city" className={label}>
                          {t.checkout.city}
                          {fieldMark(addr.cityRequired)}
                        </label>
                        <input
                          id="city"
                          name="city"
                          required={addr.cityRequired}
                          autoComplete="address-level2"
                          className={field}
                        />
                      </div>
                    )}
                  </div>
                )}
                {addr.region && (
                  <div>
                    <label htmlFor="region" className={label}>
                      {regionFieldLabel}
                      {fieldMark(addr.regionRequired)}
                    </label>
                    {addr.regions ? (
                      <select
                        id="region"
                        name="region"
                        required={addr.regionRequired}
                        autoComplete="address-level1"
                        value={region}
                        onChange={(e) => setRegion(e.target.value)}
                        className={`${field} cursor-pointer`}
                      >
                        <option value="" />
                        {addr.regions.map(([value, name]) => (
                          <option key={value} value={value}>
                            {name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id="region"
                        name="region"
                        required={addr.regionRequired}
                        autoComplete="address-level1"
                        value={region}
                        onChange={(e) => setRegion(e.target.value)}
                        className={field}
                      />
                    )}
                  </div>
                )}
              </div>
            </section>
          )}

          <section className="border-t border-border pt-10">
            <label htmlFor="notes" className={label}>
              {t.checkout.notes} <span className="text-ink-muted">{t.checkout.optional}</span>
            </label>
            <textarea
              id="notes"
              name="notes"
              rows={3}
              placeholder={t.checkout.notesPlaceholder}
              className={`${fieldBase} py-2 resize-none placeholder:text-ink-muted`}
            />
          </section>

          {/* The one disclosure someone must not miss: that submitting does
              not take payment. Given weight by a rule and the ink colour
              rather than by inverting a block out of the page's theme. */}
          <section className="border-l-2 border-ink pl-5">
            <p className="text-[12px] text-ink-muted mb-2">{t.checkout.paymentTitle}</p>
            <p className="text-[14px] text-ink leading-[1.6]">
              {t.checkout.paymentNote}{' '}
              <Link
                href="/como-funciona"
                className="underline underline-offset-4 hover:text-ink-muted transition-colors duration-150"
              >
                {t.cart.processLink}
              </Link>
            </p>
          </section>

          {/* Phones: the summary is above the form, far from this button,
              so the total is repeated here, where the order is placed. */}
          <div className="lg:hidden flex items-baseline justify-between gap-4 border-t border-ink pt-5">
            <span className="text-[14px] text-ink">{t.checkout.total}</span>
            <div className="text-right">
              <span className="text-[20px] text-ink tabular-nums">{formatPrice(grandTotal, locale)}</span>
              {totalNote && <p className="text-[12px] text-ink-muted mt-1">{totalNote}</p>}
            </div>
          </div>

          <div className="space-y-3">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-ink text-paper text-[13px] py-4 transition-[background-color,scale] duration-150 hover:bg-ink-muted active:scale-[0.99] disabled:opacity-40 disabled:pointer-events-none"
            >
              {loading ? t.checkout.submitting : t.checkout.submit}
            </button>

            {/* The terms the order is placed under, one click away. [termos]
                and [privacidade] in her text are where the links go. While
                the terms are hidden, consentText takes their part out; a
                wording it does not recognise keeps the name, unlinked. */}
            <p className="text-[12px] text-ink-muted leading-[1.6]">
              {consentText(t.checkout.consent).split(/(\[termos\]|\[privacidade\])/).map((part, i) =>
                part === '[termos]' && !TERMS_LIVE ? (
                  t.checkout.consentTerms
                ) : part === '[termos]' || part === '[privacidade]' ? (
                  <Link
                    key={i}
                    href={part === '[termos]' ? TERMS_PATH : PRIVACY_PATH}
                    target="_blank"
                    className="text-ink underline underline-offset-2 hover:text-ink-muted"
                  >
                    {part === '[termos]' ? t.checkout.consentTerms : t.checkout.consentPrivacy}
                  </Link>
                ) : (
                  part
                )
              )}
            </p>
          </div>
        </form>

        {/* ── Order summary ──
            On a phone it comes first, above the form, so what is being
            ordered is seen before "Fazer pedido"; after the form it sat far
            below the button. Only the look moves: a screen reader and the
            Tab key still go through the form first, as before. */}
        <aside className="order-first lg:order-none lg:col-span-4 lg:col-start-9">
          <div className="border-t border-ink pt-10">
            <p className={section}>{t.checkout.orderSummary}</p>

            <div className="space-y-5">
              {items.map((item) => {
                const key = item.variant?.id ?? item.product_id
                return (
                  <div key={key} className="flex gap-4">
                    <div className="relative w-16 h-20 bg-[#EFEFEF] flex-shrink-0 overflow-hidden">
                      {item.image && (
                        <Image src={item.image} alt={productName(item, locale)} fill sizes="64px" className="object-cover" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] text-ink truncate">{productName(item, locale)}</p>
                      {item.variant && (
                        <p className="text-[12px] text-ink-muted mt-0.5">
                          {item.variant.label}: {item.variant.value}
                        </p>
                      )}
                      <p className="text-[13px] text-ink mt-1 tabular-nums">
                        {formatPrice(item.price * item.quantity, locale)}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="mt-8 pt-6 border-t border-border">
              <p className="text-[12px] text-ink-muted mb-3">{t.checkout.coupon}</p>
              {appliedCoupon ? (
                <div className="flex items-center justify-between gap-3 border-b border-border pb-2">
                  <span className="text-[14px] text-ink uppercase truncate">{appliedCoupon.code}</span>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="text-[12px] text-ink-muted hover:text-ink transition-[color,scale] duration-150 active:scale-[0.96] flex-shrink-0"
                  >
                    {t.checkout.couponRemove}
                  </button>
                </div>
              ) : (
                <div className="flex gap-3 items-end">
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        applyCoupon()
                      }
                    }}
                    placeholder={t.checkout.couponPlaceholder}
                    aria-label={t.checkout.coupon}
                    className={`${field} uppercase placeholder:text-ink-muted placeholder:normal-case`}
                  />
                  <button
                    type="button"
                    onClick={applyCoupon}
                    disabled={couponLoading || !couponInput.trim()}
                    className="text-[13px] text-ink hover:text-ink-muted pb-2 transition-[color,scale] duration-150 active:scale-[0.96] disabled:opacity-40 disabled:pointer-events-none flex-shrink-0"
                  >
                    {couponLoading ? '...' : t.checkout.couponApply}
                  </button>
                </div>
              )}
              {couponMsg && (
                <p className={`text-[12px] mt-2 leading-snug ${couponMsg.ok ? 'text-[#1E6B3A]' : 'text-[#B3261E]'}`}>
                  {couponMsg.text}
                </p>
              )}
            </div>

            <div className="mt-8 pt-6 border-t border-border space-y-2.5">
              <div className="flex justify-between items-baseline">
                <span className="text-[13px] text-ink-muted">{t.checkout.subtotal}</span>
                <span className="text-[13px] text-ink tabular-nums">{formatPrice(totalPrice(), locale)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between items-baseline">
                  <span className="text-[13px] text-[#1E6B3A]">{t.checkout.discount}</span>
                  <span className="text-[13px] text-[#1E6B3A] tabular-nums">-{formatPrice(discount, locale)}</span>
                </div>
              )}
              <div className="flex justify-between items-baseline">
                <span className="text-[13px] text-ink-muted">{t.checkout.shipping}</span>
                <span className="text-[13px] text-ink tabular-nums">
                  {shippingMethod === null
                    ? '-'
                    : shippingFee === 0
                    ? t.checkout.free
                    : shippingFee == null
                    ? t.checkout.toBeCalculated
                    : formatPrice(shippingFee, locale)}
                </span>
              </div>

              <div className="flex justify-between items-baseline pt-4 mt-4 border-t border-ink">
                <span className="text-[13px] text-ink">{t.checkout.total}</span>
                <div className="text-right">
                  <span className="text-[20px] text-ink tabular-nums">{formatPrice(grandTotal, locale)}</span>
                  {totalNote && <p className="text-[12px] text-ink-muted mt-1">{totalNote}</p>}
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
