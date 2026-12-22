export { cn } from "cn"

const LEGAL_ENTITY_ALLOWED_REGEX = /^[A-Za-z0-9\u00C0-\u024F\s.,&'()/-]+$/
const DESCRIPTIVE_TEXT_ALLOWED_REGEX = /^[A-Za-z0-9\u00C0-\u024F\s.,&'():?/@#$%!-]+$/
const CONSECUTIVE_SYMBOLS_REGEX = /[@#$%^&*!~`<>|\\]{2,}/
const PERSON_NAME_ALLOWED_REGEX = /^[A-Za-z\u00C0-\u024F\s.'-]+$/
const HAS_LETTER_REGEX = /[A-Za-z\u00C0-\u024F]/

/** Validate descriptive free-text input, rejecting numeric-only or unsupported symbol values. */
export function validateDescriptiveText(
  value: string,
  fieldLabel = "Field",
  language: "en" | "es" = "en",
  minLength = 3,
  required = true
): string | null {
  const trimmed = value.trim()
  if (!trimmed) {
    if (!required) return null
    return language === "es"
      ? `Por favor ingrese ${fieldLabel}.`
      : `Please enter ${fieldLabel}.`
  }
  if (!DESCRIPTIVE_TEXT_ALLOWED_REGEX.test(trimmed) || CONSECUTIVE_SYMBOLS_REGEX.test(trimmed)) {
    return language === "es"
      ? `${fieldLabel} contiene caracteres especiales inválidos o repetidos (ej. @#$%).`
      : `${fieldLabel} contains invalid or repeated special characters (e.g., @#$%).`
  }
  if (!HAS_LETTER_REGEX.test(trimmed)) {
    return language === "es"
      ? `${fieldLabel} debe incluir texto descriptivo y no puede contener solo números.`
      : `${fieldLabel} must include descriptive text and cannot be numeric-only.`
  }
  if (trimmed.length < minLength) {
    return language === "es"
      ? `${fieldLabel} debe tener al menos ${minLength} caracteres.`
      : `${fieldLabel} must be at least ${minLength} characters long.`
  }
  return null
}

/** Validate a company or legal entity name, rejecting numeric-only or invalid-symbol input. */
export function validateLegalEntityName(
  value: string,
  fieldLabel = "Legal Name"
): string | null {
  const trimmed = value.trim()
  if (!trimmed) {
    return `Please enter the ${fieldLabel}.`
  }
  if (!LEGAL_ENTITY_ALLOWED_REGEX.test(trimmed)) {
    return `${fieldLabel} cannot contain special characters like @, #, $, or %.`
  }
  if (!HAS_LETTER_REGEX.test(trimmed)) {
    return `${fieldLabel} must include letters and cannot be numeric-only.`
  }
  if (trimmed.length < 2) {
    return `${fieldLabel} must be at least 2 characters long.`
  }
  return null
}

/** Validate a person's name, rejecting numbers and unsupported special characters. */
export function validatePersonName(
  value: string,
  fieldLabel = "Contact Person",
  language: "en" | "es" = "en",
  required = false
): string | null {
  const trimmed = value.trim()
  if (!trimmed) {
    if (!required) return null
    return language === "es"
      ? `Por favor ingrese el nombre de ${fieldLabel}.`
      : `Please enter the ${fieldLabel} name.`
  }
  if (!PERSON_NAME_ALLOWED_REGEX.test(trimmed)) {
    return language === "es"
      ? `${fieldLabel} solo puede contener letras, espacios, guiones, apóstrofos y puntos.`
      : `${fieldLabel} can only contain letters, spaces, hyphens, apostrophes, and periods.`
  }
  if (!HAS_LETTER_REGEX.test(trimmed) || trimmed.length < 2) {
    return language === "es"
      ? `Por favor ingrese un nombre válido para ${fieldLabel}.`
      : `Please enter a valid ${fieldLabel} name.`
  }
  return null
}

const EMAIL_FORMAT_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** Validate email format (and required presence when specified). */
export function validateEmailAddress(
  value: string,
  fieldLabel = "Email",
  language: "en" | "es" = "en",
  required = false
): string | null {
  const trimmed = value.trim()
  if (!trimmed) {
    if (!required) return null
    return language === "es"
      ? `Por favor ingrese ${fieldLabel}.`
      : `Please enter a ${fieldLabel} address.`
  }
  if (!EMAIL_FORMAT_REGEX.test(trimmed)) {
    return language === "es"
      ? `Ingrese un ${fieldLabel} válido (ej., example@gmail.com).`
      : `Please enter a valid ${fieldLabel} address (e.g., example@gmail.com).`
  }
  return null
}

const PHONE_ALLOWED_REGEX = /^[0-9\s()+.-]+$/

/** Validate phone number format, rejecting letters and unsupported special characters. */
export function validatePhoneNumber(
  value: string,
  fieldLabel = "Phone Number",
  language: "en" | "es" = "en",
  required = false
): string | null {
  const trimmed = value.trim()
  if (!trimmed) {
    if (!required) return null
    return language === "es"
      ? `Por favor ingrese ${fieldLabel}.`
      : `Please enter a ${fieldLabel}.`
  }
  if (!PHONE_ALLOWED_REGEX.test(trimmed)) {
    return language === "es"
      ? `${fieldLabel} solo puede contener dígitos y formato telefónico estándar.`
      : `${fieldLabel} can only contain numeric values and standard phone formatting.`
  }
  const digits = trimmed.replace(/\D/g, "")
  if (digits.length < 10 || digits.length > 15) {
    return language === "es"
      ? `Ingrese un ${fieldLabel} válido de al menos 10 dígitos.`
      : `Please enter a valid ${fieldLabel} with 10 to 15 digits.`
  }
  return null
}
