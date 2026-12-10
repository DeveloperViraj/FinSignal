/**
 * The link-preview card, drawn from code at build time.
 *
 * It used to be a committed PNG, and a picture cannot be searched: it kept the
 * upstream author's address and a headline the landing page had dropped. Here
 * the headline is text a change to the hero will be next to, and the address is
 * the deployment's own (`NEXT_PUBLIC_SITE_URL`).
 *
 * Fonts are the site's, as static files the renderer can read: Sora at 700 and
 * Inter at 400, cut from the @fontsource variable fonts to Basic Latin plus the
 * punctuation used here (SIL Open Font License; the licences sit beside them).
 */

import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { ImageResponse } from 'next/og'

export const alt = 'FinSignal: free stock research on one page'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://finsignal-opal.vercel.app'

/** The bare host, as a reader would type it. */
export function siteHost(url: string): string {
  try {
    return new URL(url).host
  } catch {
    return url.replace(/^https?:\/\//, '').replace(/\/.*$/, '')
  }
}

const INK = '#eceef8'
const INK_MUTED = '#a9b0c9'
const BRAND = 'linear-gradient(100deg, #d9d2ff 0%, #a596ff 42%, #7d9bff 100%)'
const SIGNAL = 'linear-gradient(135deg, #7357ff 0%, #5b4cf0 55%, #4a55ea 100%)'

export async function renderCard(): Promise<ImageResponse> {
  const dir = join(process.cwd(), 'src', 'app', '_og')
  const [sora, inter] = await Promise.all([
    readFile(join(dir, 'Sora-Bold.ttf')),
    readFile(join(dir, 'Inter-Regular.ttf')),
  ])

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
          justifyContent: 'space-between', padding: '88px 96px 64px',
          backgroundColor: '#07080f',
          backgroundImage:
            'radial-gradient(circle at 82% 8%, rgba(115, 87, 255, 0.34), rgba(7, 8, 15, 0) 46%), ' +
            'radial-gradient(circle at 12% 100%, rgba(74, 85, 234, 0.14), rgba(7, 8, 15, 0) 40%)',
          fontFamily: 'Inter',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
          <div
            style={{
              width: 76, height: 76, borderRadius: 21, display: 'flex', alignItems: 'center',
              justifyContent: 'center', backgroundImage: SIGNAL,
              boxShadow: '0 12px 36px -12px rgba(115, 87, 255, 0.7)',
            }}
          >
            <svg width="48" height="48" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <rect x="1.5" y="9.5" width="2.6" height="5" rx="1" fill="#ffffff" opacity="0.7" />
              <rect x="6.7" y="6.5" width="2.6" height="8" rx="1" fill="#ffffff" opacity="0.85" />
              <rect x="11.9" y="3.5" width="2.6" height="11" rx="1" fill="#ffffff" />
              <path d="M1.5 6.4 6.9 3.2l3 1.6 4.6-3.3" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />
            </svg>
          </div>
          <div style={{ display: 'flex', fontFamily: 'Sora', fontSize: 60, letterSpacing: -1.5, color: INK }}>
            Fin
            <span style={{ backgroundImage: BRAND, backgroundClip: 'text', color: 'transparent' }}>Signal</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontFamily: 'Sora', fontSize: 78, letterSpacing: -2.5, lineHeight: 1.08, color: INK }}>
            Research any stock
          </div>
          <div
            style={{
              display: 'flex', fontFamily: 'Sora', fontSize: 78, letterSpacing: -2.5, lineHeight: 1.08,
              backgroundImage: BRAND, backgroundClip: 'text', color: 'transparent',
            }}
          >
            on one page.
          </div>
          <div style={{ display: 'flex', marginTop: 30, fontSize: 29, lineHeight: 1.45, color: INK_MUTED, maxWidth: 940 }}>
            Live price, financials, news and SEC filings, with a Buy, Hold or Sell signal and the reasons behind it.
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', fontSize: 25, color: '#a596ff' }}>{siteHost(SITE_URL)}</div>
          <div
            style={{
              display: 'flex', alignItems: 'center', gap: 14, padding: '12px 24px', borderRadius: 999,
              border: '1.5px solid rgba(169, 176, 201, 0.28)', backgroundColor: 'rgba(18, 22, 41, 0.7)',
              fontSize: 24, color: INK,
            }}
          >
            <div style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#a596ff' }} />
            Free stock research
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Sora', data: sora, weight: 700, style: 'normal' },
        { name: 'Inter', data: inter, weight: 400, style: 'normal' },
      ],
    },
  )
}

export default function Image(): Promise<ImageResponse> {
  return renderCard()
}
