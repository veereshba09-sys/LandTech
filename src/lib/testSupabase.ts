
import { supabase } from './supabaseClient'

export async function testSupabaseConnection() {
  const { data, error } = await supabase
    .from('land_parcels')
    .select('id')
    .limit(1)

  if (error) {
    console.error('LandTech database test failed:', error.message)
    return
  }

  console.log('LandTech database connection successful!')
  console.log('Database request completed. Rows returned:', data.length)
}
