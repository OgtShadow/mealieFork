/** The first web address in a text, or "". Phones often share a title and an address together. */
export const findWebAddress = text => /https?:\/\/\S+/i.exec(text ?? "")?.[0] ?? "";

export function isWebAddress(text) {
  const address = text.trim();
  return URL.canParse(address) && ["http:", "https:"].includes(new URL(address).protocol);
}
