import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function fieldError(id: string, invalid: boolean) {
  return { 'aria-invalid': invalid, 'aria-describedby': invalid ? `${id}-error` : undefined }
}
