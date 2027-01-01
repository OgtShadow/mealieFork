/**
 * Products to choose from before people add their own. Mealie brings the names of foods, and this file the other things
 * that people buy. Names only: lib/departments.js decides where they belong.
 */
const FOODS = {
  pl: () => import("../../../mealie/repos/seed/resources/foods/locales/pl-PL.json"),
  en: () => import("../../../mealie/repos/seed/resources/foods/locales/en-US.json"),
};

/** Names that Mealie has not translated. The list below has the Polish ones. */
const NOT_POLISH = new Set(`mushroom, corn, green onion, lemon juice, lime juice, pasta, veal, chicken, beef, pork, lamb, turkey, fish, tuna, egg white, egg yolk, olive, bean,
  stock, broth, honey, salt, kosher salt, sea salt, flaky salt, black pepper, oil, nut, water, wine, ice`.split(/,\s*/));

export const MORE = {
  pl: `pieczarki, kukurydza, szczypiorek, mięso mielone, kurczak, pierś z kurczaka, wołowina, wieprzowina, jagnięcina, cielęcina, mięso z indyka, ryba, tuńczyk, makaron, oliwki, fasola, orzechy, bulion, miód,
    sól, sól morska, pieprz czarny, olej, sok z cytryny, sok z limonki, woda, wino, lód;
    chleb, chleb żytni, chleb razowy, chleb tostowy, bułki, bułka grahamka, kajzerki, bagietka, rogale, chałka, drożdżówki, pączki, croissanty, tortilla, ciabatta, pieczywo chrupkie;
    frytki, pierogi, pizza mrożona, lody, mrożone warzywa, mrożone owoce, mrożone truskawki, mrożony szpinak, warzywa na patelnię, kopytka, knedle, kluski śląskie, pyzy, uszka, ciasto francuskie, kostki lodu;
    woda gazowana, woda niegazowana, sok jabłkowy, sok pomarańczowy, sok pomidorowy, cola, tonik, lemoniada, oranżada, kompot, herbata zielona, herbata owocowa, kawa mielona, kawa ziarnista, kawa zbożowa, kapsułki do kawy, syrop malinowy, napój owsiany, napój izotoniczny;
    piwo bezalkoholowe, wino czerwone, wino białe, prosecco, wódka, whisky, gin, rum, likier, cydr;
    czekolada mleczna, czekolada gorzka, batony, cukierki, ciastka, herbatniki, wafelki, chipsy, paluszki, krakersy, żelki, guma do żucia, lizaki, biszkopty, chrupki kukurydziane;
    płyn do naczyń, tabletki do zmywarki, sól do zmywarki, nabłyszczacz do zmywarki, proszek do prania, żel do prania, kapsułki do prania, płyn do płukania tkanin, odplamiacz, płyn do podłóg, płyn do szyb, płyn uniwersalny, mleczko do czyszczenia, żel do WC, kostka do WC, odkamieniacz,
    worki na śmieci, woreczki strunowe, woreczki na mrożonki, gąbki, ściereczki, ręczniki papierowe, serwetki, papier do pieczenia, folia aluminiowa, folia spożywcza, rękawiczki gumowe, baterie, żarówki, świeczki, zapałki, filtry do kawy, filtry do wody, wykałaczki, odświeżacz powietrza;
    papier toaletowy, chusteczki higieniczne, mydło, mydło w płynie, żel pod prysznic, szampon, odżywka do włosów, pasta do zębów, szczoteczka do zębów, nić dentystyczna, płyn do ust, dezodorant, antyperspirant, krem do rąk, krem do twarzy, krem do opalania, balsam do ciała,
    maszynki do golenia, pianka do golenia, podpaski, tampony, wkładki higieniczne, patyczki do uszu, płatki kosmetyczne, płyn do demakijażu, zmywacz do paznokci, plastry, witaminy;
    pieluchy, chusteczki nawilżane, mleko modyfikowane, kaszka dla dzieci, słoiczki dla dzieci, mus dla dzieci, krem na odparzenia, smoczek;
    karma dla psa, karma dla kota, mokra karma dla kota, przysmaki dla psa, przysmaki dla kota, żwirek dla kota, karma dla ryb, siano dla królika`,
  en: `bread, rye bread, wholemeal bread, toast, rolls, baguette, croissants, bagels, tortillas, wraps, pita, buns, doughnuts, ciabatta;
    fries, frozen pizza, ice cream, frozen vegetables, frozen fruit, frozen peas, frozen spinach, frozen berries, dumplings, puff pastry, fish fingers, ice cubes, chicken nuggets, sorbet;
    sparkling water, still water, apple juice, orange juice, tomato juice, cola, tonic water, lemonade, green tea, fruit tea, ground coffee, coffee beans, coffee capsules, oat milk, energy drink;
    beer, red wine, white wine, prosecco, vodka, whisky, gin, rum, liqueur, cider;
    milk chocolate, dark chocolate, chocolate bars, candy, cookies, biscuits, wafers, crisps, pretzels, crackers, chewing gum, lollipops, marshmallows, cereal bars;
    washing up liquid, dishwasher tablets, dishwasher salt, rinse aid, laundry detergent, laundry pods, fabric softener, bleach, stain remover, toilet cleaner, glass cleaner, floor cleaner, descaler,
    bin bags, freezer bags, sandwich bags, sponges, cleaning cloths, paper towels, napkins, baking paper, tin foil, cling film, rubber gloves, batteries, light bulbs, candles, matches, coffee filters, water filters, toothpicks, air freshener;
    toilet paper, tissues, soap, shower gel, shampoo, conditioner, toothpaste, toothbrush, dental floss, mouthwash, deodorant, hand cream, face cream, sunscreen, body lotion,
    razors, shaving foam, sanitary pads, tampons, cotton buds, cotton pads, nail polish remover, plasters, vitamins;
    nappies, baby wipes, baby formula, baby food, baby cream, dummy;
    dog food, cat food, dog treats, cat treats, cat litter, fish food, bird seed`,
};

/** All names for a language: [{ name, plural }]. They load only when a page needs them. */
export async function loadCatalog(language) {
  const { default: sections } = await FOODS[language]();
  return [
    ...Object.values(sections).flatMap(({ foods }) => Object.values(foods))
      .map(({ name, plural_name: plural }) => ({ name: name.toLowerCase(), plural }))
      .filter(({ name }) => language !== "pl" || !NOT_POLISH.has(name)),
    ...MORE[language].split(/[,;]/).map(name => ({ name: name.trim() })),
  ].filter(({ name }) => name);
}
