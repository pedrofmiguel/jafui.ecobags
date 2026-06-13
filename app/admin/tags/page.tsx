import { createClient } from '@/lib/supabase/server'
import { TagManager } from './TagManager'

export default async function AdminTagsPage() {
  const supabase = await createClient()
  const { data: tags } = await supabase.from('tags').select('*').order('name')

  return (
    <div>
      <h1 className="text-xl font-semibold text-[#0D0D0D] mb-8">Tags</h1>
      <TagManager initialTags={tags ?? []} />
    </div>
  )
}
