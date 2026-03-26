import { useFormContext } from 'react-hook-form'
import { Building2 } from 'lucide-react'
import type { OnboardingFormState } from '../types'

// ── Timezones — grouped by region, comprehensive IANA list ──────────────────
const TIMEZONE_GROUPS = [
  {
    label: 'UTC',
    zones: [
      { value: 'UTC', label: 'UTC — Coordinated Universal Time (UTC+0)' },
    ],
  },
  {
    label: 'Europe',
    zones: [
      { value: 'Europe/London',     label: 'London (GMT / BST, UTC+0/+1)' },
      { value: 'Europe/Dublin',     label: 'Dublin (GMT / IST, UTC+0/+1)' },
      { value: 'Europe/Lisbon',     label: 'Lisbon (WET / WEST, UTC+0/+1)' },
      { value: 'Atlantic/Azores',   label: 'Azores (AZOT, UTC−1)' },
      { value: 'Europe/Paris',      label: 'Paris (CET / CEST, UTC+1/+2)' },
      { value: 'Europe/Berlin',     label: 'Berlin (CET / CEST, UTC+1/+2)' },
      { value: 'Europe/Madrid',     label: 'Madrid (CET / CEST, UTC+1/+2)' },
      { value: 'Europe/Rome',       label: 'Rome (CET / CEST, UTC+1/+2)' },
      { value: 'Europe/Amsterdam',  label: 'Amsterdam (CET / CEST, UTC+1/+2)' },
      { value: 'Europe/Brussels',   label: 'Brussels (CET / CEST, UTC+1/+2)' },
      { value: 'Europe/Zurich',     label: 'Zurich (CET / CEST, UTC+1/+2)' },
      { value: 'Europe/Vienna',     label: 'Vienna (CET / CEST, UTC+1/+2)' },
      { value: 'Europe/Stockholm',  label: 'Stockholm (CET / CEST, UTC+1/+2)' },
      { value: 'Europe/Oslo',       label: 'Oslo (CET / CEST, UTC+1/+2)' },
      { value: 'Europe/Copenhagen', label: 'Copenhagen (CET / CEST, UTC+1/+2)' },
      { value: 'Europe/Warsaw',     label: 'Warsaw (CET / CEST, UTC+1/+2)' },
      { value: 'Europe/Prague',     label: 'Prague (CET / CEST, UTC+1/+2)' },
      { value: 'Europe/Budapest',   label: 'Budapest (CET / CEST, UTC+1/+2)' },
      { value: 'Europe/Bucharest',  label: 'Bucharest (EET / EEST, UTC+2/+3)' },
      { value: 'Europe/Athens',     label: 'Athens (EET / EEST, UTC+2/+3)' },
      { value: 'Europe/Helsinki',   label: 'Helsinki (EET / EEST, UTC+2/+3)' },
      { value: 'Europe/Kiev',       label: 'Kyiv (EET / EEST, UTC+2/+3)' },
      { value: 'Europe/Istanbul',   label: 'Istanbul (TRT, UTC+3)' },
      { value: 'Europe/Moscow',     label: 'Moscow (MSK, UTC+3)' },
    ],
  },
  {
    label: 'Africa & Middle East',
    zones: [
      { value: 'Africa/Lagos',         label: 'Lagos / West Africa (WAT, UTC+1)' },
      { value: 'Africa/Cairo',         label: 'Cairo (EET, UTC+2)' },
      { value: 'Africa/Johannesburg',  label: 'Johannesburg (SAST, UTC+2)' },
      { value: 'Africa/Nairobi',       label: 'Nairobi (EAT, UTC+3)' },
      { value: 'Africa/Accra',         label: 'Accra / Ghana (GMT, UTC+0)' },
      { value: 'Africa/Casablanca',    label: 'Casablanca (WET, UTC+0/+1)' },
      { value: 'Asia/Tehran',          label: 'Tehran (IRST / IRDT, UTC+3:30/+4:30)' },
      { value: 'Asia/Dubai',           label: 'Dubai / UAE (GST, UTC+4)' },
      { value: 'Asia/Riyadh',          label: 'Riyadh / Saudi Arabia (AST, UTC+3)' },
      { value: 'Asia/Qatar',           label: 'Doha / Qatar (AST, UTC+3)' },
      { value: 'Asia/Kuwait',          label: 'Kuwait City (AST, UTC+3)' },
      { value: 'Asia/Bahrain',         label: 'Bahrain (AST, UTC+3)' },
      { value: 'Asia/Jerusalem',       label: 'Jerusalem / Israel (IST / IDT, UTC+2/+3)' },
      { value: 'Asia/Baku',            label: 'Baku / Azerbaijan (AZT, UTC+4)' },
    ],
  },
  {
    label: 'Asia & Pacific',
    zones: [
      { value: 'Asia/Karachi',        label: 'Karachi / Pakistan (PKT, UTC+5)' },
      { value: 'Asia/Tashkent',       label: 'Tashkent / Uzbekistan (UZT, UTC+5)' },
      { value: 'Asia/Kolkata',        label: 'Mumbai / Delhi / Kolkata (IST, UTC+5:30)' },
      { value: 'Asia/Colombo',        label: 'Colombo / Sri Lanka (SLST, UTC+5:30)' },
      { value: 'Asia/Kathmandu',      label: 'Kathmandu / Nepal (NPT, UTC+5:45)' },
      { value: 'Asia/Dhaka',          label: 'Dhaka / Bangladesh (BST, UTC+6)' },
      { value: 'Asia/Rangoon',        label: 'Yangon / Myanmar (MMT, UTC+6:30)' },
      { value: 'Asia/Bangkok',        label: 'Bangkok / Thailand (ICT, UTC+7)' },
      { value: 'Asia/Ho_Chi_Minh',    label: 'Ho Chi Minh City / Vietnam (ICT, UTC+7)' },
      { value: 'Asia/Jakarta',        label: 'Jakarta / Indonesia West (WIB, UTC+7)' },
      { value: 'Asia/Singapore',      label: 'Singapore (SGT, UTC+8)' },
      { value: 'Asia/Kuala_Lumpur',   label: 'Kuala Lumpur / Malaysia (MYT, UTC+8)' },
      { value: 'Asia/Shanghai',       label: 'Shanghai / Beijing / China (CST, UTC+8)' },
      { value: 'Asia/Hong_Kong',      label: 'Hong Kong (HKT, UTC+8)' },
      { value: 'Asia/Taipei',         label: 'Taipei / Taiwan (CST, UTC+8)' },
      { value: 'Asia/Manila',         label: 'Manila / Philippines (PST, UTC+8)' },
      { value: 'Australia/Perth',     label: 'Perth / AU Western (AWST, UTC+8)' },
      { value: 'Asia/Seoul',          label: 'Seoul / South Korea (KST, UTC+9)' },
      { value: 'Asia/Tokyo',          label: 'Tokyo / Japan (JST, UTC+9)' },
      { value: 'Australia/Darwin',    label: 'Darwin / AU Northern (ACST, UTC+9:30)' },
      { value: 'Australia/Adelaide',  label: 'Adelaide (ACST / ACDT, UTC+9:30/+10:30)' },
      { value: 'Australia/Brisbane',  label: 'Brisbane (AEST, UTC+10)' },
      { value: 'Australia/Sydney',    label: 'Sydney / Canberra (AEST / AEDT, UTC+10/+11)' },
      { value: 'Australia/Melbourne', label: 'Melbourne (AEST / AEDT, UTC+10/+11)' },
      { value: 'Pacific/Auckland',    label: 'Auckland / New Zealand (NZST / NZDT, UTC+12/+13)' },
      { value: 'Pacific/Fiji',        label: 'Fiji (FJT, UTC+12)' },
    ],
  },
  {
    label: 'Americas',
    zones: [
      { value: 'America/St_Johns',             label: 'St. John\'s / Newfoundland (NST, UTC−3:30)' },
      { value: 'America/Halifax',              label: 'Halifax / Atlantic Canada (AST / ADT, UTC−4/−3)' },
      { value: 'America/New_York',             label: 'New York / Eastern (ET, UTC−5/−4)' },
      { value: 'America/Toronto',              label: 'Toronto / Eastern Canada (ET, UTC−5/−4)' },
      { value: 'America/Chicago',              label: 'Chicago / Central (CT, UTC−6/−5)' },
      { value: 'America/Winnipeg',             label: 'Winnipeg / Central Canada (CT, UTC−6/−5)' },
      { value: 'America/Denver',               label: 'Denver / Mountain (MT, UTC−7/−6)' },
      { value: 'America/Phoenix',              label: 'Phoenix / Arizona (MST, UTC−7, no DST)' },
      { value: 'America/Los_Angeles',          label: 'Los Angeles / Pacific (PT, UTC−8/−7)' },
      { value: 'America/Vancouver',            label: 'Vancouver / Pacific Canada (PT, UTC−8/−7)' },
      { value: 'America/Anchorage',            label: 'Anchorage / Alaska (AKT, UTC−9/−8)' },
      { value: 'Pacific/Honolulu',             label: 'Honolulu / Hawaii (HST, UTC−10)' },
      { value: 'America/Mexico_City',          label: 'Mexico City (CST / CDT, UTC−6/−5)' },
      { value: 'America/Bogota',               label: 'Bogotá / Colombia (COT, UTC−5)' },
      { value: 'America/Lima',                 label: 'Lima / Peru (PET, UTC−5)' },
      { value: 'America/Caracas',              label: 'Caracas / Venezuela (VET, UTC−4)' },
      { value: 'America/Santiago',             label: 'Santiago / Chile (CLT, UTC−4/−3)' },
      { value: 'America/Sao_Paulo',            label: 'São Paulo / Brazil East (BRT, UTC−3)' },
      { value: 'America/Argentina/Buenos_Aires', label: 'Buenos Aires / Argentina (ART, UTC−3)' },
    ],
  },
]

// ── Currencies — all major business currencies ───────────────────────────────
const CURRENCIES = [
  // Major world reserve currencies
  { value: 'USD', label: 'USD — US Dollar ($)' },
  { value: 'EUR', label: 'EUR — Euro (€)' },
  { value: 'GBP', label: 'GBP — British Pound (£)' },
  { value: 'JPY', label: 'JPY — Japanese Yen (¥)' },
  { value: 'CHF', label: 'CHF — Swiss Franc' },
  // Major Asia-Pacific
  { value: 'AUD', label: 'AUD — Australian Dollar (A$)' },
  { value: 'CAD', label: 'CAD — Canadian Dollar (CA$)' },
  { value: 'NZD', label: 'NZD — New Zealand Dollar (NZ$)' },
  { value: 'HKD', label: 'HKD — Hong Kong Dollar (HK$)' },
  { value: 'SGD', label: 'SGD — Singapore Dollar (S$)' },
  { value: 'CNY', label: 'CNY — Chinese Yuan (¥)' },
  { value: 'INR', label: 'INR — Indian Rupee (₹)' },
  { value: 'KRW', label: 'KRW — South Korean Won (₩)' },
  { value: 'TWD', label: 'TWD — Taiwan Dollar (NT$)' },
  { value: 'MYR', label: 'MYR — Malaysian Ringgit (RM)' },
  { value: 'IDR', label: 'IDR — Indonesian Rupiah (Rp)' },
  { value: 'THB', label: 'THB — Thai Baht (฿)' },
  { value: 'PHP', label: 'PHP — Philippine Peso (₱)' },
  { value: 'PKR', label: 'PKR — Pakistani Rupee (₨)' },
  { value: 'BDT', label: 'BDT — Bangladeshi Taka (৳)' },
  // Middle East
  { value: 'AED', label: 'AED — UAE Dirham (د.إ)' },
  { value: 'SAR', label: 'SAR — Saudi Riyal (﷼)' },
  { value: 'QAR', label: 'QAR — Qatari Riyal (﷼)' },
  { value: 'KWD', label: 'KWD — Kuwaiti Dinar (د.ك)' },
  { value: 'BHD', label: 'BHD — Bahraini Dinar (.د.ب)' },
  { value: 'ILS', label: 'ILS — Israeli Shekel (₪)' },
  { value: 'TRY', label: 'TRY — Turkish Lira (₺)' },
  // Europe (non-EUR)
  { value: 'SEK', label: 'SEK — Swedish Krona (kr)' },
  { value: 'NOK', label: 'NOK — Norwegian Krone (kr)' },
  { value: 'DKK', label: 'DKK — Danish Krone (kr)' },
  { value: 'PLN', label: 'PLN — Polish Zloty (zł)' },
  { value: 'CZK', label: 'CZK — Czech Koruna (Kč)' },
  { value: 'HUF', label: 'HUF — Hungarian Forint (Ft)' },
  { value: 'RON', label: 'RON — Romanian Leu (lei)' },
  // Americas
  { value: 'BRL', label: 'BRL — Brazilian Real (R$)' },
  { value: 'MXN', label: 'MXN — Mexican Peso (MX$)' },
  { value: 'ARS', label: 'ARS — Argentine Peso ($)' },
  { value: 'CLP', label: 'CLP — Chilean Peso (CLP$)' },
  { value: 'COP', label: 'COP — Colombian Peso (COL$)' },
  // Africa
  { value: 'ZAR', label: 'ZAR — South African Rand (R)' },
  { value: 'NGN', label: 'NGN — Nigerian Naira (₦)' },
  { value: 'KES', label: 'KES — Kenyan Shilling (KSh)' },
  { value: 'GHS', label: 'GHS — Ghanaian Cedi (GH₵)' },
  { value: 'EGP', label: 'EGP — Egyptian Pound (E£)' },
  { value: 'MAD', label: 'MAD — Moroccan Dirham (MAD)' },
]

export default function StepOrganisation() {
  const {
    register,
    formState: { errors },
  } = useFormContext<OnboardingFormState>()

  const inputClass = (hasError: boolean) =>
    [
      'w-full h-10 rounded-btn border bg-white text-body-lg text-gray-900 px-3',
      'placeholder:text-gray-400',
      'transition-colors duration-150',
      'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 focus-visible:border-accent',
      hasError
        ? 'border-danger focus-visible:ring-danger/20 focus-visible:border-danger'
        : 'border-gray-300 hover:border-gray-400',
    ].join(' ')

  return (
    <div className="flex flex-col gap-5">
      {/* Org name */}
      <div>
        <label className="block text-label-md font-semibold text-gray-700 mb-1.5">
          Organisation name <span className="text-danger">*</span>
        </label>
        <div className="relative">
          <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            type="text"
            autoComplete="organization"
            placeholder="Acme Corp"
            {...register('orgName')}
            className={inputClass(!!errors.orgName) + ' pl-9'}
          />
        </div>
        {errors.orgName && (
          <p className="mt-1 text-label-sm text-danger">{errors.orgName.message}</p>
        )}
      </div>

      {/* Industry sector */}
      <div>
        <label className="block text-label-md font-semibold text-gray-700 mb-1.5">
          Industry sector
        </label>
        <select
          {...register('industryType')}
          className={inputClass(false) + ' cursor-pointer'}
        >
          <option value="">— Select your industry —</option>
          <option value="retail">Retail</option>
          <option value="manufacturing">Manufacturing</option>
          <option value="wholesale">Wholesale</option>
          <option value="ecommerce">E-commerce</option>
          <option value="healthcare">Healthcare</option>
          <option value="distribution">Distribution</option>
          <option value="other">Other</option>
        </select>
      </div>

      {/* Timezone + Currency side by side */}
      <div className="grid grid-cols-2 gap-3">
        {/* Timezone */}
        <div>
          <label className="block text-label-md font-semibold text-gray-700 mb-1.5">
            Timezone <span className="text-danger">*</span>
          </label>
          <select
            {...register('timezone')}
            className={inputClass(!!errors.timezone) + ' cursor-pointer'}
          >
            {TIMEZONE_GROUPS.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.zones.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          {errors.timezone && (
            <p className="mt-1 text-label-sm text-danger">{errors.timezone.message}</p>
          )}
        </div>

        {/* Currency */}
        <div>
          <label className="block text-label-md font-semibold text-gray-700 mb-1.5">
            Currency <span className="text-danger">*</span>
          </label>
          <select
            {...register('currency')}
            className={inputClass(!!errors.currency) + ' cursor-pointer'}
          >
            {CURRENCIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          {errors.currency && (
            <p className="mt-1 text-label-sm text-danger">{errors.currency.message}</p>
          )}
        </div>
      </div>

      <p className="text-label-sm text-gray-400">
        These settings can be changed any time in Account Settings.
      </p>
    </div>
  )
}
