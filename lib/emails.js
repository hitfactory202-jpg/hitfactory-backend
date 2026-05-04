// lib/emails.js — Hit Factory email templates
// Design matches the site: dark bg, red accents, Barlow-inspired typography
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)
const FROM   = 'Hit Factory <noreply@hitfactory.uk>'
const SITE   = process.env.SITE_URL || 'https://hitfactory.uk'

// Shared style strings for all emails
const S = {
  body:    'margin:0;padding:0;background:#05070d;font-family:Helvetica Neue,Arial,sans-serif;',
  outer:   'background:#05070d;padding:48px 20px;',
  card:    'background:#0a0d18;border:1px solid rgba(255,255,255,.07);border-radius:8px;overflow:hidden;max-width:600px;width:100%;',
  redBar:  'height:3px;background:linear-gradient(90deg,transparent,#c8102e,transparent);',
  hdr:     'padding:30px 40px 26px;border-bottom:1px solid rgba(255,255,255,.06);',
  logo:    'font-size:16px;font-weight:900;letter-spacing:5px;text-transform:uppercase;color:#c8102e;',
  body_:   'padding:40px 40px 36px;',
  foot_:   'padding:20px 40px;border-top:1px solid rgba(255,255,255,.06);background:rgba(0,0,0,.15);',
  eyebrow: 'font-size:9px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:rgba(200,16,46,.8);margin:0 0 10px;',
  h1:      'margin:0 0 10px;font-size:34px;font-weight:900;text-transform:uppercase;letter-spacing:1px;color:#fff;line-height:1;',
  lead:    'margin:0 0 28px;font-size:14px;color:#6b7491;line-height:1.8;',
  planBox: 'background:rgba(200,16,46,.05);border:1px solid rgba(200,16,46,.18);border-radius:6px;padding:24px 28px;margin-bottom:28px;',
  rk:      'font-size:12px;color:#6b7491;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.04);',
  rv:      'font-size:12px;font-weight:600;color:#dde1f0;text-align:right;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.04);',
  fli:     'font-size:13px;color:#bbc0d8;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.04);',
  cta:     'display:inline-block;padding:15px 48px;background:#c8102e;color:#fff;text-decoration:none;font-size:11px;font-weight:700;letter-spacing:2.5px;text-transform:uppercase;border-radius:3px;',
  ft:      'font-size:11px;color:#3a3f55;margin:0;',
  flink:   'color:#3a3f55;text-decoration:underline;font-size:11px;',
}

const badge = (txt, green=true) => `display:inline-block;padding:5px 14px;background:${green?'rgba(0,200,83,.1)':'rgba(200,16,46,.1)'};color:${green?'#00c853':'#c8102e'};border:1px solid ${green?'rgba(0,200,83,.25)':'rgba(200,16,46,.25)'};border-radius:2px;font-size:9px;font-weight:700;letter-spacing:2px;text-transform:uppercase;`

const check = `display:inline-block;width:18px;height:18px;background:rgba(0,200,83,.1);color:#00c853;border-radius:50%;text-align:center;line-height:18px;font-size:10px;font-weight:700;margin-right:10px;`

function wrap(inner) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"></head>
<body style="${S.body}">
<table width="100%" cellpadding="0" cellspacing="0" style="${S.outer}"><tr><td align="center">
<table cellpadding="0" cellspacing="0" style="${S.card}">
${inner}
</table></td></tr></table></body></html>`
}

function hdr(txt, green=true) {
  return `<tr><td style="${S.redBar}"></td></tr>
<tr><td style="${S.hdr}">
<table width="100%" cellpadding="0" cellspacing="0"><tr>
<td><span style="${S.logo}">HIT FACTORY</span></td>
<td align="right"><span style="${badge(txt,green)}">${txt}</span></td>
</tr></table></td></tr>`
}

function foot(extra='') {
  return `<tr><td style="${S.foot_}">
<table width="100%" cellpadding="0" cellspacing="0"><tr>
<td><p style="${S.ft}">© 2026 Hit Factory</p></td>
<td align="right">${extra}<a href="mailto:support@hitfactory.uk" style="${S.flink}">Support</a></td>
</tr></table></td></tr>`
}

function features(items) {
  return items.map(i=>`<tr><td style="${S.fli}"><span style="${check}">✓</span>${i}</td></tr>`).join('')
}

// ─── ① WELCOME / PAYMENT CONFIRMED ───────────────────────────────────────────
export async function sendWelcomeEmail({ email, name, plan }) {
  const music     = plan==='music'
  const planLabel = music ? 'Music Course — Pro'    : 'Ultimate Guide to Study in the UK'
  const price     = music ? '€15 / month'           : '€10 / month'
  const list      = music
    ? ['All 5 modules — 60+ video lessons','Download DAW project files','Monthly track feedback from producers','Community Discord access','Cancel anytime in 1 click']
    : ['All 8 video modules','Full ebook — Ultimate Guide to Study in the UK','Monthly updates & new content','Community access','Cancel anytime in 1 click']

  const first = (name||'member').split(' ')[0]

  await resend.emails.send({
    from: FROM, to: email,
    subject: `✓ Payment confirmed — Welcome to Hit Factory!`,
    html: wrap(`
      ${hdr('✓ &nbsp;Payment confirmed', true)}
      <tr><td style="${S.body_}">

        <p style="${S.eyebrow}">Welcome to Hit Factory</p>
        <h1 style="${S.h1}">You're in,<br>${first}!</h1>
        <p style="${S.lead}">Your payment was processed successfully and your subscription is now active. Everything is unlocked and ready for you.</p>

        <table width="100%" cellpadding="0" cellspacing="0" style="${S.planBox}">
          <tr><td>
            <p style="font-size:9px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:rgba(200,16,46,.7);margin:0 0 6px;">Active subscription</p>
            <p style="font-size:20px;font-weight:700;color:#fff;margin:0 0 18px;">${planLabel}</p>
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr><td style="${S.rk}">Billing</td><td style="${S.rv}">${price} &nbsp;·&nbsp; Cancel anytime</td></tr>
              <tr><td style="font-size:12px;color:#6b7491;padding:8px 0;">Access</td><td style="font-size:12px;font-weight:700;color:#00c853;text-align:right;padding:8px 0;">✓ &nbsp;Full access active</td></tr>
            </table>
          </td></tr>
        </table>

        <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
          <tr><td style="height:1px;background:linear-gradient(90deg,transparent,rgba(200,16,46,.25),transparent);"></td></tr>
        </table>

        <p style="${S.eyebrow}">What's included</p>
        <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:36px;">
          ${features(list)}
        </table>

        <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
          <tr><td align="center">
            <a href="${SITE}/?dashboard=1" style="${S.cta}">Access your course →</a>
          </td></tr>
        </table>

        <p style="margin:0;font-size:12px;color:#6b7491;text-align:center;line-height:1.7;">
          Questions? Reply here or write to<br>
          <a href="mailto:support@hitfactory.uk" style="color:#c8102e;">support@hitfactory.uk</a>
        </p>

      </td></tr>
      ${foot(`<a href="${SITE}/cancel" style="${S.flink}">Cancel subscription</a> &nbsp;·&nbsp; `)}
    `)
  })
}

// ─── ② PASSWORD RESET ─────────────────────────────────────────────────────────
export async function sendPasswordResetEmail({ email, resetLink }) {
  await resend.emails.send({
    from: FROM, to: email,
    subject: `Reset your Hit Factory password`,
    html: wrap(`
      ${hdr('Password reset', false)}
      <tr><td style="${S.body_}">
        <p style="${S.eyebrow}">Security</p>
        <h1 style="${S.h1}">Reset your<br>password</h1>
        <p style="${S.lead}">We received a request to reset your password. Click the button below — this link expires in <strong style="color:#fff;">1 hour</strong>.</p>
        <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
          <tr><td align="center"><a href="${resetLink}" style="${S.cta}">Reset password →</a></td></tr>
        </table>
        <p style="margin:0;font-size:12px;color:#3a3f55;text-align:center;">If you didn't request this, ignore this email. Your password won't change.</p>
      </td></tr>
      ${foot()}
    `)
  })
}

// ─── ③ SUBSCRIPTION CANCELLED ─────────────────────────────────────────────────
export async function sendCancelledEmail({ email, name, periodEnd }) {
  const endDate = periodEnd
    ? new Date(periodEnd*1000).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})
    : 'end of current period'
  const first = (name||'member').split(' ')[0]

  await resend.emails.send({
    from: FROM, to: email,
    subject: `Your Hit Factory subscription has been cancelled`,
    html: wrap(`
      ${hdr('Subscription cancelled', false)}
      <tr><td style="${S.body_}">
        <p style="${S.eyebrow}">Subscription update</p>
        <h1 style="${S.h1}">Sorry to<br>see you go</h1>
        <p style="${S.lead}">Hi ${first}, your subscription has been cancelled. You keep full access to all content until <strong style="color:#fff;">${endDate}</strong>.</p>
        <table width="100%" cellpadding="0" cellspacing="0" style="${S.planBox}">
          <tr><td>
            <p style="font-size:9px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:rgba(200,16,46,.7);margin:0 0 14px;">What happens next</p>
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr><td style="${S.rk}">Access until</td><td style="${S.rv}">${endDate}</td></tr>
              <tr><td style="font-size:12px;color:#6b7491;padding:8px 0;">Future charges</td><td style="font-size:12px;font-weight:600;color:#dde1f0;text-align:right;padding:8px 0;">None</td></tr>
            </table>
          </td></tr>
        </table>
        <p style="margin:0 0 28px;font-size:13px;color:#6b7491;line-height:1.75;">Changed your mind? You can resubscribe at any time and pick up right where you left off — your progress is always saved.</p>
        <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
          <tr><td align="center"><a href="${SITE}/#buy" style="${S.cta}">Resubscribe →</a></td></tr>
        </table>
        <p style="margin:0;font-size:12px;color:#6b7491;text-align:center;"><a href="mailto:support@hitfactory.uk" style="color:#c8102e;">support@hitfactory.uk</a></p>
      </td></tr>
      ${foot()}
    `)
  })
}

// ─── ④ PAYMENT FAILED ─────────────────────────────────────────────────────────
export async function sendPaymentFailedEmail({ email, name }) {
  const first = (name||'there').split(' ')[0]
  await resend.emails.send({
    from: FROM, to: email,
    subject: `Action required — Payment failed for Hit Factory`,
    html: wrap(`
      ${hdr('⚠ Payment failed', false)}
      <tr><td style="${S.body_}">
        <p style="${S.eyebrow}">Action required</p>
        <h1 style="${S.h1}">Payment<br>unsuccessful</h1>
        <p style="${S.lead}">Hi ${first}, we were unable to process your Hit Factory payment. Please update your payment method to keep your access active.</p>
        <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
          <tr><td align="center"><a href="${SITE}/dashboard" style="${S.cta}">Update payment method →</a></td></tr>
        </table>
        <p style="margin:0;font-size:12px;color:#6b7491;text-align:center;">Need help? <a href="mailto:support@hitfactory.uk" style="color:#c8102e;">support@hitfactory.uk</a></p>
      </td></tr>
      ${foot()}
    `)
  })
}
