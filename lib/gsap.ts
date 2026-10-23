'use client'

import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'

/**
 * GSAP, registered once for the whole app. Import it from here, never from
 * 'gsap' directly, so ScrollTrigger and the React hook are always set up.
 *
 * ignoreMobileResize: the address bar showing and hiding on iOS resizes the
 * viewport on every scroll, which would otherwise re-measure every pinned
 * section mid-gesture.
 */
gsap.registerPlugin(ScrollTrigger, useGSAP)
ScrollTrigger.config({ ignoreMobileResize: true })

export { gsap, ScrollTrigger, useGSAP }
