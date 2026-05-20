import SumUp from '@sumup/sdk'

let _client: SumUp | null = null

export function getSumUp(): SumUp {
  if (!_client) {
    if (!process.env.SUMUP_API_KEY) throw new Error('SUMUP_API_KEY is not configured')
    _client = new SumUp({ apiKey: process.env.SUMUP_API_KEY })
  }
  return _client
}
