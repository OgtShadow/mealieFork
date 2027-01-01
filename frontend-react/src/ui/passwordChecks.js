/** Checks for the fields of ui/FieldsForm.jsx. They give the key of a text, or null. */
export const longEnough = value => (value.length >= 8 ? null : "home.settings.password-short");
export const samePassword = other => (value, values) => (value === values[other] ? null : "user.password-must-match");
