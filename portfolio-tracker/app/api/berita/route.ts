import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

interface BeritaItem {
  judul: string
  link: string
  sumber: string
  waktu: string
}

function decodeXml(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim()
}

function parseRssItems(xml: string): BeritaItem[] {
  const items: BeritaItem[] = []
  const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/g) || []

  for (const block of itemMatches.slice(0, 15)) {
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/)
    const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/)
    const pubDateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)
    const sourceMatch = block.match(/<source[^>]*>([\s\S]*?)<\/source>/)

    let judul = titleMatch ? decodeXml(titleMatch[1]) : ''
    let sumber = sourceMatch ? decodeXml(sourceMatch[1]) : ''
    const link = linkMatch ? decodeXml(linkMatch[1]) : ''
    const rawDate = pubDateMatch ? decodeXml(pubDateMatch[1]) : ''

    if (!sumber && judul.includes(' - ')) {
      const idx = judul.lastIndexOf(' - ')
      sumber = judul.slice(idx + 3).trim()
      judul = judul.slice(0, idx).trim()
    } else if (sumber && judul.endsWith(` - ${sumber}`)) {
      judul = judul.slice(0, -(` - ${sumber}`.length)).trim()
    }

    let waktu = ''
    if (rawDate) {
      const d = new Date(rawDate)
      if (!isNaN(d.getTime())) waktu = d.toISOString()
    }

    if (judul && link) {
      items.push({ judul, link, sumber: sumber || 'Berita Pasar', waktu })
    }
  }

  return items
}

async function ambilRss(query: string, lang: string, rentang: '1d' | '7d'): Promise<BeritaItem[]> {
  const isEn = lang === 'en'
  const locale = isEn ? 'hl=en-US&gl=US&ceid=US:en' : 'hl=id&gl=ID&ceid=ID:id'
  const fullQuery = `${query} when:${rentang}`
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(fullQuery)}&${locale}`

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 8000)
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PortfolioTracker/1.0)' },
      cache: 'no-store',
      signal: ctrl.signal,
    })
    if (!res.ok) return []
    const xml = await res.text()
    return parseRssItems(xml)
  } finally {
    clearTimeout(timer)
  }
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const q = (sp.get('q') || 'investasi pasar saham').trim()
  const lang = sp.get('lang') === 'en' ? 'en' : 'id'

  try {
    const items24h = await ambilRss(q, lang, '1d')
    if (items24h.length > 0) {
      return NextResponse.json({ items: items24h, rentang: '24h' })
    }

    const items7d = await ambilRss(q, lang, '7d')
    return NextResponse.json({ items: items7d, rentang: '7d' })
  } catch {
    return NextResponse.json({ items: [], error: true }, { status: 200 })
  }
}
