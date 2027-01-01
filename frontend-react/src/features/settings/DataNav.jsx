import { Select } from "@mantine/core";
import { useNavigate } from "react-router";
import { t } from "../../i18n/i18n.js";
import { KINDS } from "./dataKinds.js";

export function DataNav({ kind }) {
  const navigate = useNavigate();
  return (
    <Select
      label={t("home.data.kind")}
      data={[...Object.entries(KINDS).map(([value, { title }]) => ({ value, label: t(title) })), { value: "recipes", label: t("home.nav.recipes") }]}
      value={kind}
      onChange={next => navigate(`/group/data/${next}`)}
      allowDeselect={false}
    />
  );
}
