import { StoreForm } from '../StoreForm'

export default function NewStorePage() {
  return (
    <div>
      <h1 className="text-xl font-semibold text-[#0D0D0D] mb-8">Nova Localização</h1>
      <StoreForm mode="create" />
    </div>
  )
}
