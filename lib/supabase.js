// lib/supabase.js
// Supabase client — usado em todas as API routes
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_KEY environment variables')
}

// Service key = acesso total (só usar no servidor, nunca no frontend)
export const supabase = createClient(supabaseUrl, supabaseServiceKey)
