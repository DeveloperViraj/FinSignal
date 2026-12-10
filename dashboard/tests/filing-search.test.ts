/* Searching the filings: the words asked about are marked in each passage.

   The backend ranks passages on word stems, so "risks" finds "risk" and
   "competitors" finds "competitor". The marking has to agree, or a reader sees
   a passage ranked first with nothing in it highlighted. */

import assert from 'node:assert/strict'
import test from 'node:test'

import { createElement, Fragment } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { highlight } from '../src/components/company/FilingSearch'

const marked = (text: string, terms: string[]) =>
  renderToStaticMarkup(createElement(Fragment, null, ...highlight(text, terms)))

test('a query word is marked in its singular, plural and longer forms', () => {
  const html = marked('Export controls are a risk. Such risks restrict exporting.', ['risks', 'export'])
  assert.equal(
    html,
    '<mark class="fs-hit">Export</mark> controls are a <mark class="fs-hit">risk</mark>. ' +
      'Such <mark class="fs-hit">risks</mark> restrict <mark class="fs-hit">exporting</mark>.',
  )
})

test('words shorter than three letters and punctuation in a term mark nothing', () => {
  assert.equal(marked('AI is in the U.S. market', ['ai', 'u.s']), 'AI is in the U.S. market')
})

test('a passage with no query words is returned untouched', () => {
  assert.equal(marked('Revenue grew 23%.', []), 'Revenue grew 23%.')
})
