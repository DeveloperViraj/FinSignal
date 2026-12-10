/* The same card as the Open Graph image; X reads its own tag. */

import type { ImageResponse } from 'next/og'

import { renderCard } from './opengraph-image'

export const alt = 'FinSignal: free stock research on one page'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function Image(): Promise<ImageResponse> {
  return renderCard()
}
