import { createClient } from '@/lib/supabase/server'
import { TagManager } from './TagManager'

export default async function AdminTagsPage() {
  const supabase = await createClient()
  const { data: tags } = await supabase.from('tags').select('*').order('name')

  return (
    <div>
      <h1 className="text-2xl font-light tracking-[0.1em] uppercase text-ink mb-8">Tags</h1>
      <TagManager initialTags={tags ?? []} />
    </div>
  )
}
