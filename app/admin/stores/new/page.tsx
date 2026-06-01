import { StoreForm } from '../StoreForm'

export default function NewStorePage() {
  return (
    <div>
      <h1 className="text-2xl font-light tracking-[0.1em] uppercase text-ink mb-8">Nova Localização</h1>
      <StoreForm mode="create" />
    </div>
  )
}
