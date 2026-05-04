// api/webhook.js
// Recebe eventos do Stripe e actualiza a base de dados
// IMPORTANTE: esta route tem de estar acessível publicamente no Vercel

import Stripe from 'stripe'
import { supabase } from '../lib/supabase.js'
import { sendWelcomeEmail, sendCancelledEmail, sendPaymentFailedEmail } from '../lib/emails.js'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

export const config = {
  api: {
    bodyParser: false, // Stripe precisa do body raw para verificar a assinatura
  },
}

async function getRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', (chunk) => chunks.push(chunk))
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const rawBody = await getRawBody(req)
  const sig = req.headers['stripe-signature']

  let event
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret)
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message)
    return res.status(400).json({ error: `Webhook Error: ${err.message}` })
  }

  console.log('Stripe event received:', event.type)

  try {
    switch (event.type) {

      // ─── PAGAMENTO CONCLUÍDO (subscrição criada) ─────────────────────────
      case 'checkout.session.completed': {
        const session = event.data.object
        const customerId = session.customer
        const subscriptionId = session.subscription
        const customerEmail = session.customer_details?.email
        const customerName = session.customer_details?.name
        const plan = session.metadata?.plan || 'uk' // 'uk' ou 'music'

        // 1. Verificar se o utilizador já existe no Supabase
        const { data: existingUser } = await supabase
          .from('users')
          .select('id')
          .eq('email', customerEmail)
          .single()

        let userId

        if (existingUser) {
          userId = existingUser.id
        } else {
          // 2. Criar utilizador novo no Supabase Auth
          const { data: newAuthUser, error: authError } = await supabase.auth.admin.createUser({
            email: customerEmail,
            email_confirm: true,
            user_metadata: { name: customerName, plan }
          })

          if (authError) throw authError
          userId = newAuthUser.user.id
        }

        // 3. Guardar/actualizar subscrição na tabela subscriptions
        const { error: subError } = await supabase
          .from('subscriptions')
          .upsert({
            user_id: userId,
            stripe_customer_id: customerId,
            stripe_subscription_id: subscriptionId,
            plan: plan,
            status: 'active',
            started_at: new Date().toISOString(),
          }, { onConflict: 'user_id' })

        if (subError) throw subError

        // 4. Enviar email de boas-vindas
        await sendWelcomeEmail({
          email: customerEmail,
          name: customerName?.split(' ')[0] || '',
          plan,
        })

        console.log(`✅ New subscriber: ${customerEmail} — plan: ${plan}`)
        break
      }

      // ─── SUBSCRIÇÃO CANCELADA ─────────────────────────────────────────────
      case 'customer.subscription.deleted': {
        const subscription = event.data.object
        const { data: sub } = await supabase
          .from('subscriptions')
          .select('user_id, plan')
          .eq('stripe_subscription_id', subscription.id)
          .single()

        await supabase.from('subscriptions')
          .update({ status: 'cancelled', cancelled_at: new Date().toISOString() })
          .eq('stripe_subscription_id', subscription.id)

        // Send cancellation email
        if (sub?.user_id) {
          const { data: { user } } = await supabase.auth.admin.getUserById(sub.user_id)
          if (user?.email) {
            await sendCancelledEmail({
              email: user.email,
              name: user.user_metadata?.name || '',
              periodEnd: subscription.current_period_end,
            })
          }
        }
        console.log(`❌ Subscription cancelled: ${subscription.id}`)
        break
      }

      // ─── PAGAMENTO FALHADO ────────────────────────────────────────────────
      case 'invoice.payment_failed': {
        const invoice = event.data.object
        await supabase.from('subscriptions')
          .update({ status: 'past_due' })
          .eq('stripe_subscription_id', invoice.subscription)

        // Send payment failed email
        const customer = await stripe.customers.retrieve(invoice.customer)
        if (customer?.email) {
          await sendPaymentFailedEmail({
            email: customer.email,
            name: customer.name || '',
          })
        }
        console.log(`⚠️ Payment failed for subscription: ${invoice.subscription}`)
        break
      }

      // ─── PAGAMENTO RENOVADO (mensal) ──────────────────────────────────────
      case 'invoice.payment_succeeded': {
        const invoice = event.data.object
        if (invoice.billing_reason === 'subscription_cycle') {
          await supabase
            .from('subscriptions')
            .update({ status: 'active', last_payment: new Date().toISOString() })
            .eq('stripe_subscription_id', invoice.subscription)
          console.log(`🔄 Subscription renewed: ${invoice.subscription}`)
        }
        break
      }

      default:
        console.log(`Unhandled event type: ${event.type}`)
    }
  } catch (err) {
    console.error('Error processing webhook:', err)
    return res.status(500).json({ error: 'Internal server error' })
  }

  res.status(200).json({ received: true })
}
