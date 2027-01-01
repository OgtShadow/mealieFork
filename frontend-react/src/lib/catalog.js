/**
 * Products to choose from before people add their own: the same list that a new Mealie gets. The Polish list has everything
 * that people buy. The English one has only foods, so this file brings the rest. lib/departments.js decides where they belong.
 */
const FOODS = {
  pl: () => import("../../../mealie/repos/seed/resources/foods/locales/pl-PL.json"),
  en: () => import("../../../mealie/repos/seed/resources/foods/locales/en-US.json"),
};

/** What the English list lacks */
const MORE = `bread, rye bread, wholemeal bread, toast, rolls, baguette, croissants, bagels, tortillas, wraps, pita, buns, doughnuts, ciabatta;
  fries, frozen pizza, ice cream, frozen vegetables, frozen fruit, frozen peas, frozen spinach, frozen berries, dumplings, puff pastry, fish fingers, ice cubes, chicken nuggets, sorbet;
  sparkling water, still water, apple juice, orange juice, tomato juice, cola, tonic water, lemonade, green tea, fruit tea, ground coffee, coffee beans, coffee capsules, oat milk, energy drink;
  beer, red wine, white wine, prosecco, vodka, whisky, gin, rum, liqueur, cider;
  milk chocolate, dark chocolate, chocolate bars, candy, cookies, biscuits, wafers, crisps, pretzels, crackers, chewing gum, lollipops, marshmallows, cereal bars;
  washing up liquid, dishwasher tablets, dishwasher salt, rinse aid, laundry detergent, laundry pods, fabric softener, bleach, stain remover, toilet cleaner, glass cleaner, floor cleaner, descaler,
  bin bags, freezer bags, sandwich bags, sponges, cleaning cloths, paper towels, napkins, baking paper, tin foil, cling film, rubber gloves, batteries, light bulbs, candles, matches, coffee filters, water filters, toothpicks, air freshener;
  toilet paper, tissues, soap, shower gel, shampoo, conditioner, toothpaste, toothbrush, dental floss, mouthwash, deodorant, hand cream, face cream, sunscreen, body lotion,
  razors, shaving foam, sanitary pads, tampons, cotton buds, cotton pads, nail polish remover, plasters, vitamins;
  nappies, baby wipes, baby formula, baby food, baby cream, dummy;
  dog food, cat food, dog treats, cat treats, cat litter, fish food, bird seed`;

/** All names for a language: [{ name, plural }]. They load only when a page needs them. */
export async function loadCatalog(language) {
  const { default: sections } = await FOODS[language]();
  return [
    ...Object.values(sections).flatMap(({ foods }) => Object.values(foods))
      .map(({ name, plural_name: plural }) => ({ name: name.toLowerCase(), plural })),
    ...(language === "en" ? MORE.split(/[,;]/).map(name => ({ name: name.trim() })) : []),
  ];
}
