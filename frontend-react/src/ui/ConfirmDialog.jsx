import { Button, Group, Modal, Text } from "@mantine/core";
import { t } from "../i18n/i18n.js";
import { ErrorText } from "./ErrorText.jsx";

/** Asks before something that cannot be undone. `action` names what will happen: "Usuń listę". */
export function ConfirmDialog({ opened, title, text, action, color = "danger", loading, error, onConfirm, onClose }) {
  return (
    <Modal opened={opened} onClose={onClose} title={title} closeButtonProps={{ "aria-label": t("general.close") }}>
      <Text>{text}</Text>
      {error ? <ErrorText>{error}</ErrorText> : null}
      <Group justify="flex-end" gap="sm" mt="lg">
        <Button variant="outline" data-autofocus onClick={onClose}>{t("general.cancel")}</Button>
        <Button color={color} loading={loading} onClick={onConfirm}>{action}</Button>
      </Group>
    </Modal>
  );
}
