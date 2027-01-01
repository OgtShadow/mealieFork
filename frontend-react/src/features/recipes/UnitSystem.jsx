import { Button, Menu } from "@mantine/core";
import { useLocalStorage } from "@mantine/hooks";
import { mdiScaleBalance } from "@mdi/js";
import { t } from "../../i18n/i18n.js";
import { canConvert, convertIngredient } from "../../lib/unitConversion.js";
import { Icon } from "../../ui/Icon.jsx";

const AS_WRITTEN = "as-written";
const unitName = unit => t(`home.units.${unit}`);

/** Each device keeps its own choice, also for guests. Nobody gets other units without asking. */
export const useUnitSystem = () => useLocalStorage({ key: "mealie.units", defaultValue: AS_WRITTEN, getInitialValueInEffect: false });

/** Only for showing. Shopping and the editor need the ingredients as they are saved. */
export const convertIngredients = (items, system, scale) => items.map(item => convertIngredient(item, system, scale, unitName));

/** Changes the units of the ingredients. Without amounts to convert there is nothing to choose. */
export function UnitSystem({ items, value, onChange }) {
  if (!items.some(canConvert)) return null;
  const options = [
    [AS_WRITTEN, t("home.units.as-written")],
    ["metric", t("home.units.metric")],
    ["us", t("home.units.us")],
  ];
  const [, label] = options.find(([key]) => key === value) ?? options[0];
  return (
    <Menu position="bottom-start">
      <Menu.Target>
        <Button variant="default" leftSection={<Icon path={mdiScaleBalance} />}>{t("home.units.button", { name: label })}</Button>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.RadioGroup value={value} onChange={onChange}>
          {options.map(([key, name]) => <Menu.RadioItem key={key} value={key} closeMenuOnClick>{name}</Menu.RadioItem>)}
        </Menu.RadioGroup>
      </Menu.Dropdown>
    </Menu>
  );
}
