// api/me.js
// Devolve os dados do utilizador logado + status da subscrição

import { createClient } from '@supabase/supabase-js'

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  if (req.method === 'OPTIONS') return res.status(200).end()
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  // Pegar o token JWT do header Authorization
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' })
  }

  const token = authHeader.replace('Bearer ', '')

  // Criar cliente Supabase com o token do utilizador
  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY,
    { global: { headers: { Authorization: `Bearer ${token}` } } }
  )

  // Verificar quem é o utilizador
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) {
    return res.status(401).json({ error: 'Invalid token' })
  }

  // Buscar subscrição
  const { data: subscription } = await supabase
    .from('subscriptions')
    .select('plan, status, started_at')
    .eq('user_id', user.id)
    .single()

  // Buscar progresso das aulas
  const { data: progress } = await supabase
    .from('lesson_progress')
    .select('lesson_id, watched_at')
    .eq('user_id', user.id)

  res.status(200).json({
    user: {
      id: user.id,
      email: user.email,
      name: user.user_metadata?.name || '',
    },
    subscription: subscription || null,
    hasAccess: subscription?.status === 'active',
    watchedLessons: progress?.map(p => p.lesson_id) || [],
  })
}
