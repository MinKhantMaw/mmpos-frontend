import { intlFormat } from 'date-fns'

const numbers = {
  en: new Intl.NumberFormat('en'),
  my: new Intl.NumberFormat('my', { numberingSystem: 'mymr' }),
}

const currency = { style: 'currency', currency: 'MMK', currencyDisplay: 'code' } as const
const amounts = {
  en: new Intl.NumberFormat('en', currency),
  my: new Intl.NumberFormat('my', { ...currency, numberingSystem: 'mymr' }),
}

type Locale = keyof typeof numbers

// Some embedded browsers support Myanmar digits but lack the Myanmar locale data.
const numericMyanmar = Intl.DateTimeFormat.supportedLocalesOf('my').length === 0
const dates: Record<Locale, Intl.DateTimeFormatOptions> = {
  en: { dateStyle: 'medium' },
  my: numericMyanmar
    ? { day: '2-digit', month: '2-digit', year: 'numeric', numberingSystem: 'mymr' }
    : { dateStyle: 'medium' },
}

export function formatMMK(value: number | bigint, locale: Locale = 'en') {
  return amounts[locale].format(value)
}

export function formatNumber(value: number | bigint, locale: Locale = 'en') {
  return numbers[locale].format(value)
}

export function formatDate(value: Date | number, locale: Locale = 'en') {
  return intlFormat(value, dates[locale], { locale })
}

export function formatDateTime(value: Date | number, locale: Locale = 'en') {
  const time: Intl.DateTimeFormatOptions = locale === 'my' && numericMyanmar
    ? { hour: '2-digit', minute: '2-digit', hour12: false }
    : { timeStyle: 'short' }
  return intlFormat(value, { ...dates[locale], ...time }, { locale })
}
