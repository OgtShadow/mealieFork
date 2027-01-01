import { Radio, Stack, useMantineColorScheme } from "@mantine/core";
import { mdiThemeLightDark, mdiWeatherNight, mdiWhiteBalanceSunny } from "@mdi/js";
import { useState } from "react";
import { locale, setLocale, t } from "../../i18n/i18n.js";
import { SettingsLayout } from "../../shared/SettingsLayout.jsx";
import { COLORS, readColor, saveColor } from "../../theme/color.js";
import { Icon } from "../../ui/Icon.jsx";
import classes from "./AppearancePage.module.css";

/** How the app looks on this device. */
export function AppearancePage() {
  const [color, setColor] = useState(readColor);
  const { colorScheme, setColorScheme } = useMantineColorScheme();
  const changeColor = (next) => {
    setColor(next);
    saveColor(next);
  };
  return (
    <SettingsLayout title={t("home.settings.appearance")} text={t("home.settings.appearance-text")}>
      <Stack gap="xl">
        <Choice
          label={t("home.settings.color")}
          value={color}
          onChange={changeColor}
          // data-color gives the sample its own tokens
          options={COLORS.map(name => ({ value: name, label: t(`home.settings.color-${name}`), picture: <span className={classes.sample} data-color={name} /> }))}
        />
        <Choice
          label={t("home.theme.label")}
          value={colorScheme}
          onChange={setColorScheme}
          options={[
            { value: "auto", label: t("home.theme.auto"), picture: <Icon path={mdiThemeLightDark} /> },
            { value: "light", label: t("settings.theme.light"), picture: <Icon path={mdiWhiteBalanceSunny} /> },
            { value: "dark", label: t("settings.theme.dark"), picture: <Icon path={mdiWeatherNight} /> },
          ]}
        />
        {/* Each language in its own name, so people find theirs */}
        <Choice
          label={t("sidebar.language")}
          value={locale}
          onChange={setLocale}
          options={[{ value: "pl-PL", label: "Polski", lang: "pl" }, { value: "en-US", label: "English", lang: "en" }]}
        />
      </Stack>
    </SettingsLayout>
  );
}

function Choice({ label, value, onChange, options }) {
  return (
    <Radio.Group label={label} value={value} onChange={onChange}>
      <div className={classes.options}>
        {options.map(({ value: key, label: name, lang, picture }) => (
          <Radio.Card key={key} value={key} lang={lang} className={classes.option}>
            {picture}
            <span className={classes.name}>{name}</span>
            <Radio.Indicator />
          </Radio.Card>
        ))}
      </div>
    </Radio.Group>
  );
}
