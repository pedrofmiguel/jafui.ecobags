'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import { toast } from 'sonner'

interface Settings {
  is_paused: boolean
  pause_title: string
  pause_message: string
  email_pending_subject?: string
  email_pending_body?: string
  email_approved_subject?: string
  email_approved_body?: string
  email_declined_subject?: string
  email_declined_body?: string
}

const PRESETS = [
  {
    label: 'At a market',
    title: "We're at a market today!",
    message:
      "We're out selling in person right now and the online shop is temporarily paused. Follow us on Instagram for live updates, and we'll be back online very soon.",
  },
  {
    label: 'Maintenance',
    title: 'Under maintenance',
    message:
      "We're making some improvements to the shop. Everything will be back up shortly — thank you for your patience!",
  },
  {
    label: 'On holiday',
    title: "We're on a short break",
    message:
      "The shop is taking a little holiday. We'll be back soon with new pieces and full energy. See you shortly!",
  },
]

export function SiteSettingsForm({ settings }: { settings: Settings | null }) {
  const [isPaused, setIsPaused] = useState(settings?.is_paused ?? false)
  const [title, setTitle] = useState(settings?.pause_title ?? "We'll be back soon")
  const [message, setMessage] = useState(settings?.pause_message ?? '')
  const [loading, setLoading] = useState(false)

  // Email templates
  const [pendingSubject, setPendingSubject] = useState(settings?.email_pending_subject ?? 'Your order is waiting for approval')
  const [pendingBody, setPendingBody] = useState(settings?.email_pending_body ?? 'Thank you for your order! We will review it and contact you within 24 hours.')
  const [approvedSubject, setApprovedSubject] = useState(settings?.email_approved_subject ?? "Your order is approved — here's how to pay")
  const [approvedBody, setApprovedBody] = useState(settings?.email_approved_body ?? 'Great news! Your order has been approved. Please use the payment details below.')
  const [declinedSubject, setDeclinedSubject] = useState(settings?.email_declined_subject ?? 'Update on your order')
  const [declinedBody, setDeclinedBody] = useState(settings?.email_declined_body ?? "We're sorry, but we are unable to fulfil your order at this time due to limited stock.")

  function applyPreset(preset: (typeof PRESETS)[number]) {
    setTitle(preset.title)
    setMessage(preset.message)
  }

  async function handleSave() {
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase
      .from('site_settings')
      .update({
        is_paused: isPaused,
        pause_title: title,
        pause_message: message,
        email_pending_subject: pendingSubject,
        email_pending_body: pendingBody,
        email_approved_subject: approvedSubject,
        email_approved_body: approvedBody,
        email_declined_subject: declinedSubject,
        email_declined_body: declinedBody,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1)

    if (error) {
      toast.error('Failed to save settings')
    } else {
      toast.success('Settings saved')
    }
    setLoading(false)
  }

  return (
    <div className="max-w-lg space-y-8">
      {/* Main toggle */}
      <div className={`p-5 border-2 transition-colors ${isPaused ? 'border-ink bg-ink/5' : 'border-[#A89880]/40 bg-[#D5C5B0]'}`}>
        <label className="flex items-center justify-between cursor-pointer gap-4">
          <div>
            <p className="text-sm font-medium text-ink">
              {isPaused ? 'Site is currently paused' : 'Site is currently live'}
            </p>
            <p className="text-xs text-[#8C7D67] mt-0.5">
              {isPaused
                ? 'All public pages are hidden. Only /admin is accessible.'
                : 'The shop is open and visible to everyone.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsPaused((v) => !v)}
            className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${isPaused ? 'bg-ink' : 'bg-[#A89880]'}`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-[#F7F3EE] shadow transition-transform ${isPaused ? 'translate-x-5' : 'translate-x-0'}`}
            />
          </button>
        </label>
      </div>

      <Separator className="bg-[#A89880]/30" />

      {/* Pause message */}
      <div className="space-y-5">
        <div>
          <p className="text-xs tracking-widest uppercase text-ink mb-1">Pause message</p>
          <p className="text-xs text-[#8C7D67]">This is what visitors see when the site is paused.</p>
        </div>

        <div className="space-y-1.5">
          <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Quick presets</Label>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p)}
                className="px-3 py-1.5 text-[10px] tracking-widest uppercase border border-[#A89880] text-ink hover:border-ink hover:bg-[#C4B49C] transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Title</Label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-none bg-[#C4B49C] border-[#A89880] h-10 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">
            Message <span className="normal-case text-[#A89880]">(optional)</span>
          </Label>
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            className="rounded-none bg-[#C4B49C] border-[#A89880] text-sm resize-none"
          />
        </div>

        {(title || message) && (
          <div className="p-4 bg-[#C4B49C] border border-[#A89880]/40 space-y-1.5">
            <p className="text-[9px] tracking-widest uppercase text-[#A89880]">Preview</p>
            <p className="text-sm font-light tracking-wide text-ink uppercase">{title}</p>
            {message && <p className="text-xs text-[#8C7D67] leading-relaxed">{message}</p>}
          </div>
        )}
      </div>

      <Separator className="bg-[#A89880]/30" />

      {/* Email templates */}
      <div className="space-y-6">
        <div>
          <p className="text-xs tracking-widest uppercase text-ink mb-1">Email Templates</p>
          <p className="text-xs text-[#8C7D67]">Customise the messages sent to customers at each order stage.</p>
        </div>

        {/* Pending email */}
        <div className="space-y-3 p-4 bg-[#D5C5B0]">
          <p className="text-[10px] tracking-widest uppercase text-[#8C7D67]">1 — Order Received (pending approval)</p>
          <div className="space-y-1.5">
            <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Subject</Label>
            <Input value={pendingSubject} onChange={(e) => setPendingSubject(e.target.value)} className="rounded-none bg-[#C4B49C] border-[#A89880] h-9 text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Body</Label>
            <Textarea value={pendingBody} onChange={(e) => setPendingBody(e.target.value)} rows={3} className="rounded-none bg-[#C4B49C] border-[#A89880] text-sm resize-none" />
          </div>
        </div>

        {/* Approved email */}
        <div className="space-y-3 p-4 bg-[#D5C5B0]">
          <p className="text-[10px] tracking-widest uppercase text-[#8C7D67]">2 — Order Approved (payment details)</p>
          <div className="space-y-1.5">
            <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Subject</Label>
            <Input value={approvedSubject} onChange={(e) => setApprovedSubject(e.target.value)} className="rounded-none bg-[#C4B49C] border-[#A89880] h-9 text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Body</Label>
            <Textarea value={approvedBody} onChange={(e) => setApprovedBody(e.target.value)} rows={3} className="rounded-none bg-[#C4B49C] border-[#A89880] text-sm resize-none" />
          </div>
        </div>

        {/* Declined email */}
        <div className="space-y-3 p-4 bg-[#D5C5B0]">
          <p className="text-[10px] tracking-widest uppercase text-[#8C7D67]">3 — Order Declined</p>
          <div className="space-y-1.5">
            <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Subject</Label>
            <Input value={declinedSubject} onChange={(e) => setDeclinedSubject(e.target.value)} className="rounded-none bg-[#C4B49C] border-[#A89880] h-9 text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] tracking-widest uppercase text-[#8C7D67]">Body</Label>
            <Textarea value={declinedBody} onChange={(e) => setDeclinedBody(e.target.value)} rows={3} className="rounded-none bg-[#C4B49C] border-[#A89880] text-sm resize-none" />
          </div>
        </div>
      </div>

      <Button
        onClick={handleSave}
        disabled={loading}
        className="bg-ink text-[#F7F3EE] hover:bg-[#8C7D67] tracking-widest uppercase text-xs font-light rounded-none h-11 px-8"
      >
        {loading ? 'Saving...' : 'Save Settings'}
      </Button>
    </div>
  )
}
