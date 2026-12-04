export { cn } from "cn"

const LEGAL_ENTITY_ALLOWED_REGEX = /^[A-Za-z0-9\u00C0-\u024F\s.,&'()/-]+$/
const PERSON_NAME_ALLOWED_REGEX = /^[A-Za-z\u00C0-\u024F\s.'-]+$/
const HAS_LETTER_REGEX = /[A-Za-z\u00C0-\u024F]/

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

/** Validate a person's name when provided, rejecting numbers and unsupported special characters. */
export function validatePersonName(
  value: string,
  fieldLabel = "Contact Person"
): string | null {
  const trimmed = value.trim()
  if (!trimmed) {
    return null
  }
  if (!PERSON_NAME_ALLOWED_REGEX.test(trimmed)) {
    return `${fieldLabel} can only contain letters, spaces, hyphens, apostrophes, and periods.`
  }
  if (!HAS_LETTER_REGEX.test(trimmed) || trimmed.length < 2) {
    return `Please enter a valid ${fieldLabel} name.`
  }
  return null
}
