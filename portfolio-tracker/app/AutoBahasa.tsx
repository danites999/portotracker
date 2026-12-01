'use client'
import { useEffect, useRef } from 'react'
import { Lang, terjemah } from '@/lib/i18n'

const teksAsliMap = new WeakMap<Text, string>()
const attrAsliMap = new WeakMap<Element, Record<string, string>>()
const ATRIBUT_TARGET = ['placeholder', 'title', 'aria-label'] as const

function diabaikan(el: Element | null): boolean {
  if (!el) return true
  if (el.closest('[data-no-translate]')) return true
  const tag = el.tagName
  return tag === 'SCRIPT' || tag === 'STYLE' || tag === 'CODE' || tag === 'PRE' || tag === 'TEXTAREA'
}

export function AutoBahasa({
  lang,
  children,
}: {
  lang: Lang
  children: React.ReactNode
}) {
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    let sedangProses = false

    const terapkanBahasa = () => {
      if (sedangProses) return
      sedangProses = true

      try {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
        let node = walker.nextNode()
        while (node) {
          const textNode = node as Text
          const parent = textNode.parentElement
          if (!diabaikan(parent)) {
            const saatIni = textNode.nodeValue || ''
            if (saatIni.trim()) {
              let sumber = teksAsliMap.get(textNode)
              if (sumber === undefined) {
                sumber = saatIni
                teksAsliMap.set(textNode, sumber)
              } else {
                const ekspektasi = terjemah(lang, sumber)
                if (saatIni !== sumber && saatIni !== ekspektasi) {
                  sumber = saatIni
                  teksAsliMap.set(textNode, sumber)
                }
              }

              const target = terjemah(lang, sumber)
              if (textNode.nodeValue !== target) {
                textNode.nodeValue = target
              }
            }
          }
          node = walker.nextNode()
        }

        const elements = root.querySelectorAll('*')
        elements.forEach(el => {
          if (diabaikan(el)) return
          let simpanAttr = attrAsliMap.get(el)

          for (const attr of ATRIBUT_TARGET) {
            const val = el.getAttribute(attr)
            if (!val || !val.trim()) continue

            if (!simpanAttr) {
              simpanAttr = {}
              attrAsliMap.set(el, simpanAttr)
            }

            if (simpanAttr[attr] === undefined) {
              simpanAttr[attr] = val
            } else {
              const ekspektasi = terjemah(lang, simpanAttr[attr])
              if (val !== simpanAttr[attr] && val !== ekspektasi) {
                simpanAttr[attr] = val
              }
            }

            const target = terjemah(lang, simpanAttr[attr])
            if (val !== target) {
              el.setAttribute(attr, target)
            }
          }
        })
      } finally {
        sedangProses = false
      }
    }

    terapkanBahasa()

    const observer = new MutationObserver(() => {
      terapkanBahasa()
    })

    observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'title', 'aria-label'],
    })

    return () => observer.disconnect()
  }, [lang])

  return (
    <div ref={rootRef} className="contents">
      {children}
    </div>
  )
}
