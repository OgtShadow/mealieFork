/**
 * Splits ingredients or steps into sections. In Mealie an item with a title starts a new section.
 * Returns [{ title, start, items }], where `start` is the position of the first item.
 */
export function groupBySection(items) {
  const sections = [];
  items.forEach((item, index) => {
    if (item.title || sections.length === 0) sections.push({ title: item.title ?? "", start: index, items: [] });
    sections.at(-1).items.push(item);
  });
  return sections;
}
