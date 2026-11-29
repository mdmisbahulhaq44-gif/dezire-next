'use client'

import { useEffect, useRef, useState } from 'react'

// Searchable dropdown that looks and works like the select2 box on gorurghash.com
export default function CkSelect({ id, label, value, options, placeholder, disabled, invalid, onChange, onBlur }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [hi, setHi] = useState(-1)
  const box = useRef(null)
  const inp = useRef(null)
  const list = useRef(null)
  const needle = q.trim().toLowerCase()
  const shown = needle ? options.filter(o => String(o.label).toLowerCase().includes(needle)) : options
  const cur = options.find(o => o.value === value)

  function openIt() {
    if (disabled) return
    setQ('')
    setHi(options.findIndex(o => o.value === value))
    setOpen(true)
  }
  function closeIt() {
    setOpen(false)
    if (onBlur) onBlur()
  }
  function pick(o) {
    if (onChange) onChange(o.value)
    setOpen(false)
    if (onBlur) onBlur()
  }

  // tapping anywhere outside closes the list
  useEffect(() => {
    if (!open) return
    const h = e => { if (box.current && !box.current.contains(e.target)) closeIt() }
    document.addEventListener('pointerdown', h)
    return () => document.removeEventListener('pointerdown', h)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // the chosen row is scrolled into view (the keyboard opens only when the search box is tapped)
  useEffect(() => {
    if (!open) return
    const ul = list.current
    if (ul && hi >= 0 && ul.children[hi]) ul.scrollTop = Math.max(0, ul.children[hi].offsetTop - 60)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  function onKey(e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi(h => Math.min(shown.length - 1, h + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => Math.max(0, h - 1)) }
    else if (e.key === 'Enter') { e.preventDefault(); if (shown[hi]) pick(shown[hi]) }
    else if (e.key === 'Escape') { e.preventDefault(); closeIt() }
  }

  function onBoxClick(e) {
    if (disabled) return
    if (e.target && e.target.closest && e.target.closest('.select2-dropdown')) return
    if (open) closeIt(); else openIt()
  }

  const cls = 'select2-container select2-container--default select2-container--below'
    + (open ? ' select2-container--open' : '')
    + (disabled ? ' select2-container--disabled' : '')
    + (invalid ? ' ckS2Bad' : '')

  return (
    <div ref={box} id={id} className={cls} onClick={onBoxClick}>
      <div
        className="select2-selection select2-selection--single"
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-disabled={disabled ? 'true' : 'false'}
        tabIndex={disabled ? -1 : 0}
        onKeyDown={e => {
          if (open) { onKey(e); return }
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); openIt() }
        }}
      >
        <span className={'select2-selection__rendered' + (cur ? '' : ' ckPh')}>{cur ? cur.label : placeholder}</span>
      </div>
      {open && (
        <div className="select2-dropdown select2-dropdown--below">
          <div className="select2-search select2-search--dropdown">
            <input
              ref={inp}
              className="select2-search__field"
              type="search"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
              role="searchbox"
              value={q}
              onChange={e => { setQ(e.target.value); setHi(0) }}
              onKeyDown={onKey}
            />
          </div>
          <div className="select2-results">
            <ul
              ref={list}
              className="select2-results__options"
              role="listbox"
              onTouchMove={() => { if (inp.current) inp.current.blur() }}
            >
              {shown.length === 0 && (
                <li className="select2-results__option select2-results__message" aria-disabled="true">No results found</li>
              )}
              {shown.map((o, i) => (
                <li
                  key={String(o.value)}
                  role="option"
                  aria-selected={o.value === value ? 'true' : 'false'}
                  className={'select2-results__option' + (i === hi ? ' select2-results__option--highlighted' : '')}
                  onMouseEnter={() => setHi(i)}
                  onClick={() => pick(o)}
                >{o.label}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
