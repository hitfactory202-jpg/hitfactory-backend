// api/create-checkout.js
// Cria uma sessão de pagamento no Stripe e redireciona o utilizador

import Stripe from 'stripe'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)

// IDs dos preços no Stripe (vais criar estes no Stripe Dashboard)
const PRICES = {
  uk:    process.env.STRIPE_PRICE_UK,    // €10/mês — UK course
  music: process.env.STRIPE_PRICE_MUSIC, // €15/mês — Music course
}

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  if (req.method === 'OPTIONS') return res.status(200).end()
  // Aceitar apenas POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { plan = 'uk', email } = req.body

  const priceId = PRICES[plan]
  if (!priceId) {
    return res.status(400).json({ error: `Invalid plan: ${plan}` })
  }

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [{ price: priceId, quantity: 1 }],

      // Email pré-preenchido se o utilizador já estiver logado
      customer_email: email || undefined,

      // Metadata para o webhook saber qual plano foi comprado
      metadata: { plan },
      subscription_data: { metadata: { plan } },

      // URLs de redireccionamento após o pagamento
      success_url: `${process.env.SITE_URL}/dashboard?payment=success`,
      cancel_url:  `${process.env.SITE_URL}/?payment=cancelled`,

      // Permitir código de desconto
      allow_promotion_codes: true,
    })

    // Devolver o URL da página de checkout do Stripe
    res.status(200).json({ url: session.url })

  } catch (err) {
    console.error('Error creating checkout session:', err)
    res.status(500).json({ error: 'Failed to create checkout session' })
  }
}
