import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'

const supabaseUrl = 'https://tbsdrdwzbkjjtwmvowwa.supabase.co'
const supabaseKey = 'sb_publishable_jQzldFft79Ne-EcBxVGgTg_C5EaZO0v'

export const supabase = createClient(supabaseUrl, supabaseKey)