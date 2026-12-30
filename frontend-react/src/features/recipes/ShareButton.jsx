import { ActionIcon, Button, Group, Modal, Select, Stack, Text, TextInput } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { mdiDeleteOutline } from "@mdi/js";
import { useState } from "react";
import { useHref } from "react-router";
import { sharedRecipePath } from "../../api/paths.js";
import { useCreateShareLink, useDeleteShareLink, useShareLinks } from "../../api/share.js";
import { useUser } from "../../api/user.js";
import { formatDate, t } from "../../i18n/i18n.js";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { Icon } from "../../ui/Icon.jsx";
import { PageState } from "../../ui/PageState.jsx";
import classes from "./ShareButton.module.css";

const DAYS = [7, 30, 365];

export function ShareButton({ recipe }) {
  const [opened, { open, close }] = useDisclosure(false);
  return (
    <>
      <Button variant="outline" onClick={open}>{t("general.share")}</Button>
      <Modal opened={opened} onClose={close} title={t("recipe-share.share-recipe")} closeButtonProps={{ "aria-label": t("general.close") }}>
        <ShareLinks recipeId={recipe.id} />
      </Modal>
    </>
  );
}

function ShareLinks({ recipeId }) {
  const [days, setDays] = useState("30");
  const links = useShareLinks(recipeId);
  const create = useCreateShareLink(recipeId);
  const remove = useDeleteShareLink(recipeId);

  return (
    <Stack gap="md">
      <Text>{t("home.share.text")}</Text>
      <Group align="flex-end" gap="sm">
        <Select
          label={t("home.share.valid")}
          data={DAYS.map(value => ({ value: String(value), label: t("home.share.days", value) }))}
          value={days}
          onChange={setDays}
          allowDeselect={false}
          flex="1 1 8rem"
        />
        <Button loading={create.isPending} onClick={() => create.mutate(Number(days))}>{t("home.share.create")}</Button>
      </Group>
      {create.isError || remove.isError ? <ErrorText>{t("home.recipe.save-failed")}</ErrorText> : null}
      <PageState query={links} skeleton={<div />}>
        {items => (
          <ul className={classes.links}>
            {items.map(link => <ShareLink key={link.id} link={link} removing={remove.isPending} onRemove={() => remove.mutate(link.id)} />)}
          </ul>
        )}
      </PageState>
    </Stack>
  );
}

function ShareLink({ link, removing, onRemove }) {
  const { groupSlug } = useUser();
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const address = window.location.origin + useHref(sharedRecipePath(groupSlug, link.id));
  const label = t("home.share.until", { date: formatDate(link.expiresAt) });

  // The clipboard works only on https, and a home server may use http. Then people copy from the field.
  const copy = () => navigator.clipboard.writeText(address).then(() => setCopied(true), () => {});

  return (
    <li className={classes.link}>
      <TextInput label={label} value={address} readOnly onFocus={event => event.currentTarget.select()} flex="1 1 10rem" />
      {navigator.clipboard ? <Button variant="outline" onClick={copy}><span role="status">{t(copied ? "home.share.copied" : "general.copy")}</span></Button> : null}
      {confirming
        ? <Button color="danger" variant="outline" autoFocus loading={removing} onClick={onRemove} onBlur={() => setConfirming(false)}>{t("home.share.confirm")}</Button>
        : <ActionIcon color="danger" aria-label={t("home.share.delete")} onClick={() => setConfirming(true)}><Icon path={mdiDeleteOutline} /></ActionIcon>}
    </li>
  );
}
