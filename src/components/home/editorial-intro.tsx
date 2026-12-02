import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Reveal } from '@/components/motion/reveal'
import { paragraphs, text } from '@/lib/home-copy'
import type { HomeSection } from '@/server/content'

/**
 * The section immediately under the hero. Image first on mobile, side by side
 * on desktop — the layout the brief calls for, expressed as one grid rather
 * than two conditional trees. Copy is edited in the admin (Website → Homepage).
 */
export function EditorialIntro({ section }: { section?: HomeSection }) {
  const body = paragraphs(section?.body, [
    'Every Pashmore piece begins on the Changthang plateau, where pashm is combed by hand from Changthangi goats each spring, and ends in a Srinagar workshop where a single shawl can occupy one loom for six weeks. Nothing in between is hurried.',
    'This is where you buy pashmina shawls online: handcrafted Kashmiri shawls, lighter semi pashmina, and luxury shawls dispatched across India.',
  ])

  return (
    <section
      className="container-luxe section-pad-lg"
      aria-labelledby="art-of-indian-craft"
    >
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-[clamp(2.5rem,4vw,5.5rem)]">
        <Reveal className="order-1 lg:order-2">
          <div className="relative mx-auto aspect-4/5 w-full max-w-[clamp(18rem,32vw,34rem)] overflow-hidden bg-ivory-deep lg:mr-0">
            <Image
              src={section?.imageUrl ?? '/images/editorial/editorial-art-of-craft.png'}
              alt={text(
                section?.imageAlt,
                'Undyed Pashmina yarn resting on a hand-carved wooden charkha in a Srinagar workshop',
              )}
              fill
              sizes="(min-width: 480px) 448px, 92vw"
              className="object-cover"
            />
          </div>
        </Reveal>

        <Reveal className="order-2 lg:order-1" delay={0.1}>
          <p className="eyebrow text-gold">{text(section?.eyebrow, 'Our Craft')}</p>
          <h2
            id="art-of-indian-craft"
            className="mt-5 font-serif type-section text-charcoal"
          >
            {text(section?.heading, 'Luxury Shawls, Handcrafted in Kashmir')}
          </h2>
          <p className="mt-7 max-w-lg text-[1.0625rem] leading-relaxed text-mocha">
            {text(
              section?.subheading,
              'Discover timeless textiles shaped by generations of craftsmanship, refined for the modern wardrobe.',
            )}
          </p>
          {body.map((paragraph) => (
            <p key={paragraph.slice(0, 32)} className="mt-5 max-w-lg text-[0.9375rem] leading-relaxed text-mocha">
              {paragraph}
            </p>
          ))}

          <Link
            href={section?.href ?? '/about'}
            className="group mt-10 inline-flex items-center gap-3 border-b border-charcoal/25 pb-2 text-[0.75rem] uppercase tracking-[0.2em] text-charcoal transition-colors duration-300 hover:border-gold hover:text-gold"
          >
            {text(section?.linkLabel, 'Discover Our Story')}
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-500 ease-[var(--ease-luxe)] group-hover:translate-x-1"
              strokeWidth={1.25}
            />
          </Link>
          <nav aria-label="Shop Pashmore" className="mt-8">
            <ul className="flex max-w-lg flex-wrap gap-x-5 gap-y-2">
              {[
                ['Pure Pashmina', '/collections/pure-pashmina'],
                ['Semi Pashmina', '/semi-pashmina-shawls'],
                ['Kashmiri Shawls', '/kashmiri-shawls'],
                ['Pashmina Shawls', '/pashmina-shawls'],
                ['Women’s Shawls', '/collections/womens-shawls'],
                ['Men’s Shawls', '/collections/mens-shawls'],
                ['Scarves', '/collections/scarves'],
                ['Pashmina Stoles', '/collections/stoles'],
                ['Shawl Gifts', '/collections/gifting'],
                ['What is Pashmina?', '/blog/what-is-pashmina'],
              ].map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="link-underline text-sm text-charcoal hover:text-gold">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Reveal>
      </div>
    </section>
  )
}
