import { useRef } from 'react'

// Controlled Radix dialogs opened without a Trigger have no built-in return target.
export function useDialogFocus() {
  const opener = useRef<HTMLElement | null>(null)
  return {
    onOpenAutoFocus() {
      const active = document.activeElement
      opener.current = active instanceof HTMLElement && active !== document.body ? active : null
    },
    onCloseAutoFocus(event: Event) {
      const target = opener.current
      if (!target?.isConnected || target.matches(':disabled') || target.closest('[inert]')) return
      event.preventDefault()
      target.focus({ preventScroll: true })
    },
  }
}
