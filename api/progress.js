// api/progress.js
// Guarda o progresso das aulas do utilizador

import { createClient } from '@supabase/supabase-js'

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  if (req.method === 'OPTIONS') return res.status(200).end()
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' })
  }

  const token = authHeader.replace('Bearer ', '')
  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY,
    { global: { headers: { Authorization: `Bearer ${token}` } } }
  )

  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) return res.status(401).json({ error: 'Unauthorized' })

  const { lessonId } = req.body
  if (!lessonId) return res.status(400).json({ error: 'lessonId required' })

  const { error: insertError } = await supabase
    .from('lesson_progress')
    .upsert({
      user_id: user.id,
      lesson_id: lessonId,
      watched_at: new Date().toISOString(),
    }, { onConflict: 'user_id,lesson_id' })

  if (insertError) {
    console.error('Progress save error:', insertError)
    return res.status(500).json({ error: 'Failed to save progress' })
  }

  res.status(200).json({ saved: true, lessonId })
}
