import { Anchor, Stack, Text, Title } from "@mantine/core";
import { Link, Navigate, useParams } from "react-router";
import { createRecipePath } from "../../../api/paths.js";
import { useGroup } from "../../../api/recipeImport.js";
import { useSource } from "../../../api/source.js";
import { t } from "../../../i18n/i18n.js";
import { Message } from "../../../ui/PageState.jsx";
import { PageTitle } from "../../../ui/PageTitle.jsx";
import { AiForm } from "./AiForm.jsx";
import { BulkForm } from "./BulkForm.jsx";
import classes from "./Create.module.css";
import { NewForm, TextForm, UrlForm, ZipForm } from "./forms.jsx";

const WAYS = {
  url: { Form: UrlForm, title: "home.import.url", text: "home.import.url-text" },
  new: { Form: NewForm, title: "home.import.new", text: "home.import.new-text" },
  ai: { Form: AiForm, title: "home.import.ai", text: "home.import.ai-text" },
  html: { Form: TextForm, title: "home.import.html", text: "home.import.html-text" },
  bulk: { Form: BulkForm, title: "home.import.bulk", text: "home.import.bulk-text" },
  zip: { Form: ZipForm, title: "home.import.zip", text: "home.import.zip-text" },
};

/** Adds a recipe: from a link, from a text, by hand and so on. Each way has its own address. */
export function CreatePage() {
  const { way = "url" } = useParams();
  const { own, groupSlug } = useSource();
  const { data: group } = useGroup();
  const aiEnabled = !!group?.aiProviderSettings?.aiEnabled;
  // The old frontend had a separate page for photos, and more pages for tests
  if (way === "image") return <Navigate to={createRecipePath(groupSlug, "ai")} replace />;
  if (!WAYS[way]) return <Navigate to={createRecipePath(groupSlug, "url")} replace />;
  if (!own) return <Message title={t("home.no-access-title")} text={t("home.no-access-text")} />;

  const { Form, title, text } = WAYS[way];
  const others = Object.entries(WAYS).filter(([name]) => name !== way && (name !== "ai" || aiEnabled));
  return (
    <Stack gap="lg" maw="var(--width-text)">
      <PageTitle>{t(title)}</PageTitle>
      <Text>{t(text)}</Text>
      <Form key={way} group={group} />
      <section>
        <Title order={2}>{t("home.import.other-ways")}</Title>
        <ul className={classes.ways}>
          {others.map(([name, other]) => (
            <li key={name}><Anchor className={classes.way} component={Link} to={createRecipePath(groupSlug, name)}>{t(other.title)}</Anchor></li>
          ))}
        </ul>
      </section>
    </Stack>
  );
}
