import { expect, test } from "vitest";
import { DEPARTMENTS } from "./departments.js";
import { chooseCategory, editContents, findDepartment, listProducts, phraseOf } from "./shoppingCategories.js";

/** What people really write on a list. Add an entry here when the app gets one wrong. */
const POLISH = {
  dairy: "mleko, mleko 3,2%, 2 litry mleka, masło, jajka, 10 jajek, ser żółty, twaróg, jogurt naturalny, śmietana 18%, ser feta, mozzarella, jaja od chłopa, kefir 400 ml, drożdże, mleko bez laktozy, jajka z wolnego wybiegu, serek wiejski, ser w plastrach, śmietanka do kawy, jogurt truskawkowy",
  bakery: "chleb, chleb żytni, bułki, bagietka, chleb tostowy, kajzerki 6 szt, tortilla, bułeczki maślane, chleb na zakwasie",
  produce: "pomidory, pomidorki koktajlowe, ogórki, ogórek, ziemniaki, 2 kg ziemniaków, cebula, czosnek, marchewka, jabłka, banany, cytryna, sałata lodowa, pęczek koperku, natka pietruszki, papryka czerwona, pieczarki, awokado, winogrona, młode ziemniaki, szczypiorek, cebula dymka, pomidory malinowe, mieszanka sałat, jabłka na szarlotkę, mango",
  meat: "szynka, kiełbasa, kurczak, pierś z kurczaka, mielone, mięso mielone, schab, parówki, udka z kurczaka, boczek wędzony, mielone z indyka, filet z kurczaka, kiełbasa śląska, szynka konserwowa",
  fish: "łosoś, śledzie, filet z dorsza, wędzona makrela, paluszki rybne",
  dry: "makaron, ryż, mąka, cukier, kasza gryczana, płatki owsiane, mąka pszenna 2kg, cukier puder, bułka tarta, makaron świderki, ryż basmati 1 kg, orzechy włoskie, płatki kukurydziane",
  spices: "sól, papryka w proszku, pieprz czarny, cynamon, liść laurowy, kostka rosołowa, przyprawa do kurczaka, proszek do pieczenia",
  sauces: "olej, oliwa, ketchup, majonez, sos sojowy, oliwa z oliwek, ocet, sos pomidorowy, olej rzepakowy 1l, musztarda, ocet balsamiczny",
  drinks: "kawa, herbata, woda, sok pomarańczowy, mleko owsiane, woda gazowana, cola zero, kawa mielona, sok z jabłek, woda niegazowana 6x1,5l, sok jabłkowy, herbata miętowa",
  alcohol: "piwo, wino czerwone, piwo bezalkoholowe, piwo w puszce",
  sweets: "czekolada, chipsy paprykowe, paluszki, żelki, ciastka owsiane, czekolada mleczna, guma do żucia",
  hygiene: "papier toaletowy, pasta do zębów, szampon, mydło miodowe, szczoteczka do zębów, żel pod prysznic, chusteczki, podpaski, krem do rąk, płatki kosmetyczne, papier toalet",
  household: "płyn do naczyń, worki na śmieci, proszek do prania, ręcznik papierowy, tabletki do zmywarki, płyn do płukania, gąbki do naczyń, folia aluminiowa, papier do pieczenia, baterie AA, żarówka, serwetki, sól do zmywarki, ręczniki papierowe, mleczko do czyszczenia, worki 60l, pasta do butów",
  pets: "karma dla kota, żwirek dla kota, przysmaki dla psa, karma w puszce, sucha karma dla psa",
  canned: "mleko kokosowe, masło orzechowe, kapusta kiszona, tuńczyk w puszce, koncentrat pomidorowy, passata, dżem truskawkowy, miód, dwa ogórki kiszone, fasola w puszce, groszek konserwowy, ananas w puszce, zupa pomidorowa",
  frozen: "mrożone truskawki, frytki, lody waniliowe, pizza mrożona, pierogi, mrożony szpinak, pizza",
  baby: "pieluchy, mleko modyfikowane, kaszka dla niemowląt, chusteczki nawilżane",
};
const UNKNOWN = "deska do chleba, nóż do masła, prezent dla mamy, buty, deska do krojenia, foremki do ciasta, kartka urodzinowa, odebrać paczkę, zadzwonić do mamy";

const department = (text, language = "pl") => findDepartment(text, language)?.department;

test.each(Object.entries(POLISH))("finds Polish products of the department %s", (expected, products) => {
  const wrong = products.split(/, (?=\D)/).filter(product => department(product) !== expected);
  expect(wrong).toEqual([]);
});

test("does not guess when only a part of the text is a product", () => {
  expect(UNKNOWN.split(", ").filter(text => department(text))).toEqual([]);
});

test.each([
  ["orange juice", "drinks"], ["tomato soup", "canned"], ["2 lb ground beef", "meat"], ["milk chocolate", "sweets"], ["bag of rice", "dry"],
  ["peanut butter", "canned"], ["cat food", "pets"], ["dish soap", "household"], ["toilet paper", "hygiene"], ["knife for butter", undefined],
])("finds the English product %s", (text, expected) => {
  expect(department(text, "en")).toBe(expected);
});

test("reads another language only when it explains the whole text", () => {
  expect(department("orange juice")).toBe("drinks");
  expect(department("pasta")).toBe("dry");
  expect(department("pasta do butów")).toBe("household");
  expect(department("pasta do drewna")).toBeUndefined();
  expect(department("mleko", "en")).toBe("dairy");
});

test("accents are optional, except where they change the meaning", () => {
  expect(department("maka zytnia")).toBe("dry");
  expect(department("pączki")).toBe("bakery");
  expect(department("paczka chipsów")).toBe("sweets");
});

test("both languages know the same departments", () => {
  expect(Object.keys(DEPARTMENTS.en)).toEqual(Object.keys(DEPARTMENTS.pl));
});

test("a phrase has no amount", () => {
  expect(phraseOf("2 kg Ziemniaków")).toBe("ziemniaków");
  expect(phraseOf("mleko 3,2%")).toBe("mleko");
  expect(phraseOf("12")).toBe("");
});

const DAIRY = { id: "dairy", department: "dairy", labelId: "l-dairy" };
const SWEETS = { id: "sweets", department: "sweets" };
const PARTY = { id: "party" };
const choose = (item, rules = [], categories = [DAIRY, SWEETS, PARTY]) =>
  chooseCategory(typeof item === "string" ? { note: item } : item, { categories, rules }, "pl")?.id;
const rule = (phrase, categoryId = "party") => ({ phrase, categoryId });

test("a correction wins over everything, also with another amount or form of the word", () => {
  const rules = [rule("mleko")];
  expect(choose("mleko")).toBe("dairy");
  for (const text of ["mleko", "Mleko 3,2%", "2 litry mleka", "swieze mleko"]) expect(choose(text, rules)).toBe("party");
  expect(choose({ food: { name: "mleko", label: { id: "l-dairy" } } }, rules)).toBe("party");
  expect(choose("bułek 5", [rule("bułka")])).toBe("party");
});

test("a correction does not reach products that are something else", () => {
  const rules = [rule("mleko"), rule("woda"), rule("mak")];
  expect(choose("czekolada z mlekiem", rules)).toBe("sweets");
  expect(choose("mleko w proszku", rules)).toBeUndefined();
  expect(choose("wódka", rules)).toBeUndefined();
  expect(choose("makaron", rules)).toBeUndefined();
});

test("the longer correction wins, and an exact one before it", () => {
  const rules = [rule("mleko"), rule("mleko bez laktozy", "sweets")];
  expect(choose("mleko bez laktozy 1 l", rules)).toBe("sweets");
  expect(choose("mleko", rules)).toBe("party");
});

test("uses the label of the food, then the dictionary, then the label from the server", () => {
  const label = { id: "l-dairy" };
  expect(choose({ food: { name: "czekolada", label } })).toBe("dairy");
  expect(choose({ note: "czekolada", label })).toBe("sweets");
  expect(choose({ note: "coś dziwnego", label })).toBe("dairy");
  expect(choose({ note: "coś dziwnego" })).toBeUndefined();
  expect(choose({})).toBeUndefined();
});

test("ignores a correction to a category that is gone", () => {
  expect(choose("mleko", [rule("mleko", "removed")])).toBe("dairy");
});

test("lists each product once, with the correction of exactly this product", () => {
  const foods = [{ name: "Żurek" }, { name: "Mleko" }];
  const items = [{ note: "2 l mleka" }, { note: "mleko 3,2%" }, { food: foods[0], note: "duży" }, { note: "500 g" }, {}];
  const rules = [{ id: "r1", phrase: "mleko" }, { id: "r2", phrase: "łopata" }, { phrase: "mleka" }];
  expect(listProducts({ foods, items, rules }, "pl-PL").map(({ name, ruleId }) => [name, ruleId])).toEqual([
    ["łopata", "r2"], ["mleka", undefined], ["Mleko", "r1"], ["Żurek", undefined],
  ]);
});

test("edits the products of a category as text", () => {
  const set = {
    categories: [{ id: "dairy", department: "dairy" }, { id: "party" }],
    rules: [{ id: "r1", phrase: "serpentyny", categoryId: "dairy" }, { id: "r2", phrase: "zorbka", categoryId: "dairy" }],
  };
  const foods = [{ name: "mleko" }, { name: "masło" }, { name: "zorbka duża" }, { name: "balony" }];
  const products = listProducts({ foods, rules: set.rules }, "pl-PL").map(product => ({ ...product, category: chooseCategory(product.item, set, "pl") }));
  const edit = (text, targetId) => {
    const { added, removed, homeless, forget, remember } = editContents(text, { categoryId: "dairy", targetId, products, set, language: "pl" });
    const name = item => item.food?.name ?? item.note;
    return { added: added.map(name), removed: removed.map(product => product.name), homeless: homeless.map(product => product.name), forget, remember: remember.map(([item, id]) => [name(item), id]) };
  };
  const all = "masło\nmleko\nserpentyny\nzorbka\nzorbka duża";
  expect(edit(all)).toEqual({ added: [], removed: [], homeless: [], forget: [], remember: [] });
  // Known and new products, an amount, an empty line and a line that is there twice
  expect(edit(`${all}\n\n2 kg balony\nkefir\nKefir`)).toMatchObject({ added: ["balony", "Kefir"], remember: [["balony", "dairy"], ["Kefir", "dairy"]] });
  // Only the correction put it here
  expect(edit("masło\nmleko\nzorbka\nzorbka duża")).toMatchObject({ removed: ["serpentyny"], homeless: [], forget: ["r1"], remember: [] });
  // The dictionary would put it back, so it needs another category
  expect(edit("masło\nserpentyny\nzorbka\nzorbka duża")).toMatchObject({ homeless: ["mleko"], remember: [] });
  expect(edit("masło\nserpentyny\nzorbka\nzorbka duża", "party")).toMatchObject({ remember: [["mleko", "party"]] });
  // A similar product was here thanks to the correction that goes away, and the text still has it
  expect(edit("masło\nmleko\nserpentyny\nzorbka duża")).toMatchObject({ forget: ["r2"], remember: [["zorbka duża", "dairy"]] });
});

test("the catalog adds what is not there in any form", () => {
  const catalog = [{ name: "ziemniak", plural: "ziemniaki" }, { name: "jabłko" }, { name: "sok jabłkowy" }, { name: "mop" }];
  const rules = [{ id: "r1", phrase: "mop" }];
  const products = listProducts({ foods: [{ name: "Ziemniaki" }], items: [{ note: "3 jabłka" }], rules, catalog }, "pl-PL");
  expect(products.map(({ name }) => name)).toEqual(["jabłka", "mop", "sok jabłkowy", "Ziemniaki"]);
  // Without the correction it is still there
  expect(products.find(({ name }) => name === "mop").onlyRule).toBe(false);
});
