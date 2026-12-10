'use client'

/**
 * Search inside the company's newest 10-K and 10-Q, and read what they say.
 *
 * The passages are the filing's own words, each labelled with its form, its
 * filing date and the "Item" it sits under, and each opens the document on
 * EDGAR. When the deployment has a language model, an answer comes first:
 * written only from these passages, every sentence naming the passages it rests
 * on. A sentence that cited nothing found, or quoted a number no cited passage
 * holds, was dropped before it got here, and the count says so. Without a model
 * there is no written answer and the passages are the result.
 *
 * Context to read. The signal, confidence and risk above never read it.
 */

import { useEffect, useState, type FormEvent, type ReactNode } from 'react'

import { Panel, StateBlock } from '@/components/system'
import { readResource } from '@/lib/resource'

interface FilingDocument {
  form: string
  filed_at: string | null
  report_date: string | null
  accession: string
  url: string
  status: 'ok' | 'unavailable' | 'unreadable'
  reason?: string
}

interface FilingPassage {
  id: string
  text: string
  section: string
  form: string
  filed_at: string
  report_date: string | null
  url: string
}

interface FilingAnswer {
  status: 'ok' | 'not_configured' | 'unanswerable' | 'refused' | 'unavailable'
  reason?: string
  sentences?: Array<{ text: string; cites: string[] }>
  provider?: string
  model?: string | null
  dropped?: number
}

interface SearchResponse {
  symbol: string
  query: string
  status: 'ok' | 'no_match' | 'no_filings' | 'unknown_registrant' | 'unavailable' | 'invalid_query'
  reason?: string
  documents: FilingDocument[]
  passages: FilingPassage[]
  terms: string[]
  answer?: FilingAnswer
}

const EXAMPLES = [
  'What are the biggest risks?',
  'What drove revenue?',
  'Who are the competitors?',
  'Share buybacks',
]

const FORM_NAME: Record<string, string> = { '10-K': 'Annual report', '10-Q': 'Quarterly report' }

/** Query words, marked wherever a passage uses them or a longer form of them. */
export function highlight(text: string, terms: string[]): ReactNode[] {
  const stems = terms
    .map((t) => t.toLowerCase().replace(/[^a-z0-9]/g, ''))
    .filter((t) => t.length >= 3)
    .map((t) => (t.length > 4 && t.endsWith('s') ? t.slice(0, -1) : t))
  if (!stems.length) return [text]
  const pattern = new RegExp(`\\b((?:${[...new Set(stems)].join('|')})\\w*)`, 'gi')
  return text.split(pattern).map((part, i) => (i % 2 === 1 ? <mark key={i} className="fs-hit">{part}</mark> : part))
}

function anchor(symbol: string, id: string): string {
  return `fs-${symbol}-${id}`
}

function Answer({ a, symbol }: { a: FilingAnswer; symbol: string }) {
  if (a.status === 'ok' && a.sentences?.length) {
    return (
      <div className="fs-answer">
        <p className="fs-answer__text">
          {a.sentences.map((s, i) => (
            <span key={i}>
              {s.text}
              {s.cites.map((c) => (
                <a key={c} className="fs-cite" href={`#${anchor(symbol, c)}`} aria-label={`passage ${c}`}>{c}</a>
              ))}{' '}
            </span>
          ))}
        </p>
        <p className="fs-foot">
          Written by {a.model ?? a.provider} from the passages below and checked against them.
          {a.dropped ? ` ${a.dropped} sentence${a.dropped === 1 ? ' was' : 's were'} dropped because ${a.dropped === 1 ? 'it' : 'they'} could not be traced to a passage.` : ''}
        </p>
      </div>
    )
  }
  const message: Record<FilingAnswer['status'], string> = {
    ok: '',
    not_configured: 'No AI model is set up on this deployment, so there is no written answer. The passages below are the most relevant text in the filings.',
    unanswerable: 'The passages found do not answer this question. They are shown below as the closest text in the filings.',
    refused: 'The model’s answer could not be traced to the passages, so it is not shown. The passages below are what the filings say.',
    unavailable: 'The model did not answer this time. The passages below are what the filings say.',
  }
  return <p className="fs-note">{message[a.status] || a.reason}</p>
}

function Passage({ p, symbol, terms }: { p: FilingPassage; symbol: string; terms: string[] }) {
  const [open, setOpen] = useState(false)
  const long = p.text.length > 520
  return (
    <li id={anchor(symbol, p.id)} className="fs-passage">
      <div className="fs-passage__meta">
        <span className="fs-id">{p.id}</span>
        <span className="or-chip">{p.form}</span>
        <span>filed {p.filed_at}</span>
        <span className="fs-passage__section">{p.section}</span>
      </div>
      <p className="fs-passage__text" data-open={open || !long ? 'true' : undefined}>
        {highlight(p.text, terms)}
      </p>
      <div className="fs-passage__actions">
        {long ? (
          <button type="button" className="sys-btn sys-btn--ghost" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
            {open ? 'Show less' : 'Show the whole passage'}
          </button>
        ) : null}
        <a className="sys-btn sys-btn--ghost" href={p.url} target="_blank" rel="noopener noreferrer">Open the filing</a>
      </div>
    </li>
  )
}

function Documents({ docs }: { docs: FilingDocument[] }) {
  if (!docs.length) return null
  return (
    <p className="fs-foot">
      Searched{' '}
      {docs.map((d, i) => (
        <span key={d.accession || d.url}>
          {i ? ' · ' : ''}
          <a href={d.url} target="_blank" rel="noopener noreferrer">{FORM_NAME[d.form] ?? d.form} ({d.form})</a>
          {` filed ${d.filed_at ?? 'on an unrecorded date'}`}
          {d.status !== 'ok' ? ` (not read: ${d.reason ?? d.status})` : ''}
        </span>
      ))}
    </p>
  )
}

export default function FilingSearch({ symbol }: { symbol: string }) {
  const [draft, setDraft] = useState('')
  const [asked, setAsked] = useState<{ symbol: string; q: string } | null>(null)
  const [state, setState] = useState<{ key: string; d?: SearchResponse; failed?: boolean } | null>(null)

  const query = asked?.symbol === symbol ? asked.q : ''
  const key = query ? `${symbol}\n${query}` : ''

  useEffect(() => {
    if (!key) return
    let alive = true
    const url = `/api/company/${encodeURIComponent(symbol)}/filings/search?q=${encodeURIComponent(query)}`
    readResource<SearchResponse>(url, 'artifact')
      .then((d) => { if (alive) setState({ key, d }) })
      .catch(() => { if (alive) setState({ key, failed: true }) })
    return () => { alive = false }
  }, [key, symbol, query])

  const ask = (q: string) => {
    const clean = q.replace(/\s+/g, ' ').trim()
    if (clean.length < 2) return
    setDraft(clean)
    setAsked({ symbol, q: clean })
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    ask(draft)
  }

  const current = key && state?.key === key ? state : null
  const d = current?.d

  return (
    <Panel
      title="Search the filings"
      subtitle={`ask a question of ${symbol}’s latest annual and quarterly reports — context to read, never an input to the signal`}
    >
      <div className="fs-body">
        <form className="fs-form" onSubmit={submit} role="search" aria-label={`Search ${symbol}’s filings`}>
          <label className="sys-sr-only" htmlFor={`fs-q-${symbol}`}>Question</label>
          <input
            id={`fs-q-${symbol}`}
            className="sys-input fs-input"
            type="search"
            value={draft}
            maxLength={300}
            placeholder="e.g. What does the company say about China?"
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="submit" className="sys-btn sys-btn--accent" disabled={draft.trim().length < 2}>Search</button>
        </form>
        <div className="fs-examples" role="group" aria-label="Example questions">
          {EXAMPLES.map((q) => (
            <button key={q} type="button" className="fs-example" onClick={() => ask(q)}>{q}</button>
          ))}
        </div>

        {!key ? (
          <p className="fs-note">
            Searches the newest 10-K and 10-Q on EDGAR and returns the passages that match, each with the
            section it comes from. The first search for a company reads its filings and can take a while.
          </p>
        ) : !current ? (
          <StateBlock state="waking" title={`Reading ${symbol}’s latest 10-K and 10-Q from EDGAR`} />
        ) : current.failed || !d ? (
          <StateBlock state="unavailable" title="The search did not complete" detail="The filings could not be read this time. Try again in a moment." />
        ) : d.status === 'ok' ? (
          <>
            {d.answer ? <Answer a={d.answer} symbol={symbol} /> : null}
            <ol className="fs-passages">
              {d.passages.map((p) => <Passage key={p.id} p={p} symbol={symbol} terms={d.terms} />)}
            </ol>
            <Documents docs={d.documents} />
          </>
        ) : d.status === 'no_match' ? (
          <>
            <p className="fs-note">No passage in these filings matches “{d.query}”. Try other words for the same thing.</p>
            <Documents docs={d.documents} />
          </>
        ) : (
          <StateBlock
            state="unavailable"
            title={d.status === 'invalid_query' ? 'Nothing to search for' : 'No filings to search'}
            detail={d.reason}
          />
        )}
      </div>
    </Panel>
  )
}
