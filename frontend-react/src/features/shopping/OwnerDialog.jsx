import { Button, Modal, Select, Stack, Text } from "@mantine/core";
import { useState } from "react";
import { useMembers } from "../../api/household.js";
import { useUpdateList } from "../../api/shopping.js";
import { t } from "../../i18n/i18n.js";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { PageState } from "../../ui/PageState.jsx";

export function OwnerDialog({ list, opened, onClose }) {
  return (
    <Modal opened={opened} onClose={onClose} title={t("home.shopping.change-owner")} closeButtonProps={{ "aria-label": t("general.close") }}>
      {opened ? <OwnerForm list={list} onDone={onClose} /> : null}
    </Modal>
  );
}

function OwnerForm({ list, onDone }) {
  const members = useMembers();
  const [userId, setUserId] = useState(list.userId);
  const save = useUpdateList();
  const submit = (event) => {
    event.preventDefault();
    if (userId === list.userId) onDone();
    else save.mutate({ id: list.id, changes: { userId } }, { onSuccess: onDone });
  };
  return (
    <PageState query={members} skeleton={<div />}>
      {people => (
        <form onSubmit={submit}>
          <Stack gap="md" align="flex-start">
            <Text>{t("home.shopping.owner-text")}</Text>
            <Select
              label={t("general.owner")}
              data={people.map(person => ({ value: person.id, label: person.fullName || person.username }))}
              value={userId}
              onChange={setUserId}
              allowDeselect={false}
              w="100%"
            />
            {save.isError ? <ErrorText>{t("home.shopping.needs-connection")}</ErrorText> : null}
            <Button type="submit" loading={save.isPending}>{t("general.save")}</Button>
          </Stack>
        </form>
      )}
    </PageState>
  );
}
