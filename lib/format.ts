import type { Locale } from '@/lib/i18n/dictionaries'

/**
 * A price as each language writes it: "12,00 €" in Portuguese, "€12.00" in
 * English. Intl puts a no-break space before the Portuguese euro sign, so
 * the figure and the sign never split across lines.
 *
 * Emails and the backoffice are Portuguese only, so they take the default.
 */
const FORMATS: Record<Locale, Intl.NumberFormat> = {
  pt: new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }),
  en: new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }),
}

export function formatPrice(amount: number | string, locale: Locale = 'pt'): string {
  return FORMATS[locale].format(Number(amount))
}
