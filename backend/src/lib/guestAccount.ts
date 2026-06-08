import { supabaseAdmin } from './supabase.js'

/**
 * Silently ensure a passwordless 'guest' account exists for this email, and link
 * the booking to it. Fire-and-forget: failures never block the booking.
 *
 * If the email already belongs to any account (guest, or even admin/driver), we
 * reuse it and don't touch its role.
 */
export async function linkGuestAccount(opts: { bookingId: string; email: string; fullName: string }) {
  try {
    const email = opts.email.trim().toLowerCase()
    if (!email) return

    let userId: string | null = null
    const { data: existing } = await supabaseAdmin.rpc('get_user_id_by_email', { p_email: email })
    if (existing) userId = existing as string

    if (!userId) {
      const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
        email,
        email_confirm: true,
        user_metadata: { full_name: opts.fullName, role: 'guest' },
      })
      if (error || !created.user) {
        console.error('Guest account create failed:', error?.message)
        return
      }
      userId = created.user.id
    }

    await supabaseAdmin.from('bookings').update({ guest_user_id: userId }).eq('id', opts.bookingId)
  } catch (e) {
    console.error('linkGuestAccount error', e)
  }
}
