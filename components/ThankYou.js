'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { supabase } from '../lib/supabaseClient'
import { cldOpt } from '../lib/cloudinary'
import { getSavedOrders } from '../lib/checkout'
import { getRecent } from '../lib/recent'
import { useShop } from './ShopContext'
import PdTopBar from './PdTopBar'
import Footer from './Footer'

// pulls "Key: value" out of the order note ("Postcode: 1234 | Email: a@b.c | ...")
function noteOf(note, key) {
  const m = new RegExp('(?:^|\\|)\\s*' + key + ':\\s*([^|]+)').exec(note || '')
  return m ? m[1].trim() : ''
}

const taka = n => '৳' + Number(n || 0).toLocaleString()

// "Thank You" page after an order, laid out like the reference thank-you page
export default function ThankYou({ show, orderRef: orderProp }) {
  // keep the last order number so the panel does not go blank while it slides away
  const keep = useRef('')
  if (orderProp) keep.current = orderProp
  const orderRef = orderProp || keep.current
  const { closePanel, openTrack, openSearch, t } = useShop()
  const tt = x => t(x) || x
  const [rows, setRows] = useState(null)
  const [failed, setFailed] = useState(false)
  const [prods, setProds] = useState({})
  const [cfg, setCfg] = useState({})
  const [recent, setRecent] = useState([])
  const [used, setUsed] = useState(false)
  useEffect(() => { if (show) setUsed(true) }, [show])

  useEffect(() => {
    if (!show || !orderRef) return
    let alive = true
    setRows(null); setFailed(false)
    ;(async () => {
      const saved = getSavedOrders().find(o => o.ref === orderRef)
      const { data, error } = await supabase.rpc('track_order', { p_ref: orderRef, p_phone: saved ? saved.phone : '' })
      if (!alive) return
      if (error || !data || !data.length) { setFailed(true); return }
      setRows(data)
      const ids = [...new Set(data.map(r => r.product_id).filter(Boolean))]
      if (ids.length) {
        const { data: ps } = await supabase.from('products').select('id,name,imgs').in('id', ids)
        if (alive && ps) { const m = {}; ps.forEach(p => { m[p.id] = p }); setProds(m) }
      }
    })()
    supabase.from('settings').select('key,value')
      .in('key', ['thankyou_banner', 'thankyou_banner_link', 'thankyou_delivery_title', 'thankyou_delivery_text'])
      .then(({ data }) => {
        if (!alive || !data) return
        const m = {}; data.forEach(r => { m[r.key] = r.value }); setCfg(m)
      })
    const ids = getRecent().slice(0, 4)
    if (ids.length) {
      supabase.from('products').select('id,name,price,imgs').in('id', ids).then(({ data }) => {
        if (!alive || !data) return
        setRecent(ids.map(id => data.find(p => p.id === id)).filter(Boolean))
      })
    }
    return () => { alive = false }
  }, [show, orderProp])

  function trackIt(e) {
    e.preventDefault()
    try { sessionStorage.setItem('dz_track_ref', orderRef) } catch (err) {}
    openTrack()
  }

  let body = null
  if (rows) {
    const o = rows[0]
    const note = o.delivery_note || ''
    const pickup = o.delivery_method === 'pickup'
    const email = noteOf(note, 'Email')
    const sub = noteOf(note, 'Sub Area') || noteOf(note, 'Union')
    const post = noteOf(note, 'Postcode')
    const lastPart = (o.delivery_address || '').split(', ').pop()
    const region = !pickup && lastPart && ![o.district, o.upazila, sub, o.address].includes(lastPart) ? lastPart : ''
    const lines = (pickup
      ? [o.customer, o.address]
      : [o.customer, o.address, o.upazila, sub, o.district, region, post]).filter(Boolean)

    const subtotal = rows.reduce((s, r) => s + Number(r.unit_price || 0) * Number(r.quantity || 1), 0)
    const shipping = Number(o.delivery_charge || 0)
    const wallet = Number(o.wallet_used || 0)
    const couponOff = Math.max(0, Number(o.discount || 0) - wallet)
    const total = rows.reduce((s, r) => s + Number(r.total_amount || 0), 0)
    const segs = (o.items || '').split(', ')
    const byIndex = segs.length === rows.length
    const online = String(o.payment || '').toUpperCase() === 'ONLINE'
    const via = noteOf(note, 'Pay via')
    const payLabel = online ? (via ? tt('Online payment') + ' (' + via + ')' : tt('Online payment')) : tt('Cash on delivery')
    const delLines = (cfg.thankyou_delivery_text || '').split('\n').map(x => x.trim()).filter(Boolean)
    const bannerLink = cfg.thankyou_banner_link || '/refund-policy'

    body = (
      <div className="tyWrap">
        <div className="tyIn">
          <div className="tyOrderInfo">
            <div className="tyCircle">
              <svg viewBox="0 0 1792 1792" width="24" height="24" aria-hidden="true"><path fill="#1291ff" d="M1671 566q0 40-28 68l-724 724-136 136q-28 28-68 28t-68-28l-136-136-362-362q-28-28-28-68t28-68l136-136q28-28 68-28t68 28l294 295 656-657q28-28 68-28t68 28l136 136q28 28 28 68z" /></svg>
            </div>
            <div className="tyOrderNo">{tt('Order')} #{orderRef}</div>
            <div className="tyUserN">{tt('Thank you')} {o.customer}</div>
          </div>

          <div className="tyBox tyCust">
            <div className="tyTitle">{tt('Customer Information')}</div>
            <div className="tyContent tyClear">
              {email && (
                <div className="ty2L">
                  <p className="tyB"><strong>{tt('Email')}</strong></p>
                  <p>{email}</p>
                </div>
              )}
              <div className={email ? 'ty2R' : 'ty2L'}>
                <p className="tyB"><strong>{tt('Phone')}</strong></p>
                <p>{o.phone}</p>
              </div>
              <div className="tyGap" />
              <div className="ty2L">
                <p className="tyB"><strong>{pickup ? tt('Pickup address') : tt('Billing address')}</strong></p>
                <div><p>{lines.map((l, i) => <span key={i}>{i > 0 && <br />}{l}</span>)}</p></div>
              </div>
            </div>
          </div>

          <div className="tyBox tyOD">
            <div className="tyTitle">{tt('Order details')}</div>
            <div className="tyProList tyClear">
              {rows.map((r, i) => {
                const p = prods[r.product_id] || {}
                const img = (p.imgs || '').split(',')[0].trim()
                const label = byIndex ? segs[i].replace(/ x\d+$/, '') : (p.name || tt('Item'))
                return (
                  <div className="tyItem tyClear" key={r.id || i}>
                    <div className="tyLeft tyClear">
                      <div className="tyImg">
                        <a href="#" onClick={trackIt} aria-label={tt('Track order')}>
                          {img ? <img src={cldOpt(img, 150)} alt={label} width="100" height="100" /> : <span className="tyNoImg" />}
                        </a>
                        <span className="tyQty">{r.quantity || 1}</span>
                      </div>
                      <div className="tyName">
                        {r.product_id ? (
                          <Link href={`/product/${r.product_id}`} onClick={() => document.documentElement.setAttribute('data-acprod', '1')}><span className="tyT">{label}</span></Link>
                        ) : <span className="tyT">{label}</span>}
                      </div>
                    </div>
                    <div className="tyRight">{taka(Number(r.unit_price || 0) * Number(r.quantity || 1))}</div>
                  </div>
                )
              })}
            </div>
            <table className="tyTable">
              <tfoot>
                <tr><th scope="row">{tt('Subtotal')}:</th><td>{taka(subtotal)}</td></tr>
                {couponOff > 0 && <tr><th scope="row">{tt('Discount')}:</th><td>−{taka(couponOff)}</td></tr>}
                {wallet > 0 && <tr><th scope="row">{tt('Wallet')}:</th><td>−{taka(wallet)}</td></tr>}
                <tr>
                  <th scope="row">{tt('Shipping')}:</th>
                  <td>{shipping > 0 ? taka(shipping) : tt('Free')}&nbsp;<small className="tyVia">{tt('via')} {pickup ? tt('Store Pickup') : tt('Home Delivery')}</small></td>
                </tr>
                <tr><th scope="row">{tt('Payment method')}:</th><td>{payLabel}</td></tr>
                <tr><th scope="row">{tt('Total')}:</th><td>{taka(total)}</td></tr>
              </tfoot>
            </table>
          </div>

          {cfg.thankyou_banner && (
            <div className="tyBox tyImgBox">
              <div className="tyImgW">
                <p className="tyCenter"><a href={bannerLink}><img src={cfg.thankyou_banner} alt="" /></a></p>
              </div>
            </div>
          )}

          {delLines.length > 0 && (
            <div className="tyBox tyText">
              <div className="tyTitle">{cfg.thankyou_delivery_title || tt('When will I get my Products?')}</div>
              <div className="tyContent">{delLines.map((l, i) => <p key={i}>{l}</p>)}</div>
            </div>
          )}
        </div>
      </div>
    )
  } else if (failed) {
    body = <div className="tyWrap"><div className="tyIn"><div className="tyOrderInfo"><div className="tyCircle"><svg viewBox="0 0 1792 1792" width="24" height="24" aria-hidden="true"><path fill="#1291ff" d="M1671 566q0 40-28 68l-724 724-136 136q-28 28-68 28t-68-28l-136-136-362-362q-28-28-28-68t28-68l136-136q28-28 68-28t68 28l294 295 656-657q28-28 68-28t68 28l136 136q28 28 28 68z" /></svg></div><div className="tyOrderNo">{tt('Order')} #{orderRef}</div><div className="tyUserN">{tt('Thank you')}</div></div></div></div>
  }

  if (!used) return <div className="panel ckPanel tyPanel" />

  return (
    <div className={`panel ckPanel tyPanel${show ? ' show' : ''}`}>
      <PdTopBar onBack={closePanel} />
      <div className="ckBody">
        <div className="ckHead"><h2 className="ckTitle">{tt('Thank You')}</h2></div>
        {body}

        <div className="tySide">
          <form className="tySearch" onSubmit={e => { e.preventDefault(); openSearch() }} role="search">
            <div className="tySearchIn" onClick={() => openSearch()}>
              <input type="search" className="tySearchInput" placeholder={tt('Search')} readOnly aria-label={tt('Search')} />
              <button type="submit" className="tySearchBtn" aria-label={tt('Search')}>
                <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M13 5c-3.3 0-6 2.7-6 6 0 1.4.5 2.7 1.3 3.7l-3.8 3.8 1.1 1.1 3.8-3.8c1 .8 2.3 1.3 3.7 1.3 3.3 0 6-2.7 6-6S16.3 5 13 5zm0 10.5c-2.5 0-4.5-2-4.5-4.5s2-4.5 4.5-4.5 4.5 2 4.5 4.5-2 4.5-4.5 4.5z" /></svg>
              </button>
            </div>
          </form>

          {recent.length > 0 && (
            <div className="tyRecent">
              <h2 className="tyWTitle">{tt('Recently Viewed Products')}</h2>
              <ul className="tyList">
                {recent.map(p => (
                  <li key={p.id}>
                    <Link href={`/product/${p.id}`} onClick={() => document.documentElement.setAttribute('data-acprod', '1')}>
                      {(p.imgs || '').split(',')[0].trim() && <img src={cldOpt((p.imgs || '').split(',')[0].trim(), 150)} alt="" width="64" height="64" />}
                      <span className="tyPT">{p.name}</span>
                    </Link>
                    <span className="tyPrice">{taka(p.price)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  )
}
