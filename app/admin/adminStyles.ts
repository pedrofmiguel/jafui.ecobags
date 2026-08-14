/**
 * Shared backoffice typography.
 *
 * The old style was 10px, uppercase, wide letter-spacing, in gray-400/500.
 * That combination is genuinely hard to read: uppercase removes word shape,
 * wide tracking breaks words apart, and gray-400 on white is about 2.8:1
 * contrast — below the 4.5:1 WCAG AA minimum.
 *
 * These are bigger, darker and sentence-case. Kept in one place so the
 * admin screens can't drift apart again.
 */

/** Form field labels. */
export const adminLabel = 'text-[13px] font-semibold text-gray-700'

/** Small uppercase eyebrow, where a label really needs to read as a heading. */
export const adminEyebrow =
  'text-[11px] font-bold uppercase tracking-wide text-gray-600'

/** Text inputs, selects and textareas. */
export const adminInput =
  'rounded-sm bg-white border-gray-400 focus:border-[#0D0D0D] text-[#0D0D0D] text-[15px]'

/** Explanatory text under a field or section. */
export const adminHelp = 'text-[13px] text-gray-600 leading-relaxed'

/** Lower-emphasis hints — still meets AA. */
export const adminHint = 'text-xs text-gray-500 leading-relaxed'

/** Section heading inside a page. */
export const adminSectionTitle = 'text-base font-semibold text-[#0D0D0D]'

/** Description under a section heading. */
export const adminSectionDesc = 'text-[13px] text-gray-600 leading-relaxed'
