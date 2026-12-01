'use client'

import Footer from './Footer'
import { useShop } from './ShopContext'

// "Login with your Facebook or Google account" block, like the reference (Super Socializer plugin markup)
export function Social() {
  const { showToast, t } = useShop()
  const tt = s => { const r = t(s); return r || s }
  const soon = n => showToast(tt(n + ' login will be available soon.'))
  return (
    <>
      <div className="the_champ_outer_login_container">
        <div className="the_champ_social_login_title">{tt('Login with your Facebook or Google account')}</div>
        <div className="the_champ_login_container">
          <ul className="the_champ_login_ul">
            <li><i className="theChampLogin theChampFacebookBackground" role="button" aria-label="Login with Facebook" title="Login with Facebook" onClick={() => soon('Facebook')}><span className="theChampFacebookLogoContainer"><span className="theChampLoginSvg theChampFacebookLoginSvg" style={{ display: 'block' }} /></span></i></li>
            <li><i className="theChampLogin theChampGoogleBackground" role="button" aria-label="Login with Google" title="Login with Google" onClick={() => soon('Google')}><span className="theChampLoginSvg theChampGoogleLoginSvg" style={{ display: 'block' }} /></span></i></li>
          </ul>
        </div>
      </div>
      <div style={{ clear: 'both', marginBottom: 6 }} />
    </>
  )
}

// Login / Register page frame, like the reference: "My Account" banner, boxed form, footer
export default function AuthPage({ children }) {
  const { t } = useShop()
  const tt = s => { const r = t(s); return r || s }
  return (
    <div className="aaPage">
      <div className="aaBan">
        <div className="aaBanIn">
          <h1>{tt('My Account')}</h1>
          <div className="aaDiv"><span /></div>
        </div>
      </div>
      <div className="aaSec"><div className="aaBox">{children}</div></div>
      <Footer />
    </div>
  )
}
