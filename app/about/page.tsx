import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'About — Jafui Ecobags',
}

export default function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-16">
      <div className="mb-12 text-center">
        <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-2">Our story</p>
        <h1 className="text-4xl font-light tracking-[0.15em] uppercase text-ink">About Us</h1>
      </div>

      <div className="space-y-8 text-sm text-[#8C7D67] leading-relaxed">
        <p>
          Jafui was born from a simple idea: what if the fabric from a beloved old sofa could live
          on as a bag you carry every day? We saw beauty in the worn velvets, the bold curtain
          prints, the tapestries that once dressed a home — and decided to give them a second life.
        </p>

        <p>
          Every bag is cut and sewn by hand in Porto. Each piece is truly one of a kind — when the
          fabric runs out, that design is gone forever. We embrace the imperfections: the faded
          patches, the quirky patterns, the textures that tell a story.
        </p>

        <p>
          We believe sustainable fashion doesn't have to be boring. It can be bold, personal, and
          full of character — just like the homes these fabrics came from.
        </p>

        <div className="pt-6 border-t border-[#A89880]/40">
          <p className="text-[10px] tracking-[0.4em] uppercase text-[#8C7D67] mb-4">Find us</p>
          <div className="flex gap-6">
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs tracking-widest uppercase text-ink hover:text-[#8C7D67] transition-colors"
            >
              Instagram
            </a>
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs tracking-widest uppercase text-ink hover:text-[#8C7D67] transition-colors"
            >
              Facebook
            </a>
            <a
              href="mailto:hello@jafui.pt"
              className="text-xs tracking-widest uppercase text-ink hover:text-[#8C7D67] transition-colors"
            >
              Email
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
