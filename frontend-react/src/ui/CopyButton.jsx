import { Button, VisuallyHidden } from "@mantine/core";
import { useState } from "react";
import { t } from "../i18n/i18n.js";

/** Copies the text of a field. Give it a `key` with the text, so a new text can be copied again. */
export function CopyButton({ fieldRef, ...props }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    const field = fieldRef.current;
    // The text stays selected, so people can copy it themselves if the browser refuses
    field.focus();
    field.select();
    // The clipboard works only on https, and a home server may use http. The old command works there too.
    setCopied(navigator.clipboard
      ? await navigator.clipboard.writeText(field.value).then(() => true, () => false)
      : document.execCommand("copy"));
  };
  return (
    <>
      <Button onClick={copy} {...props}>{t(copied ? "home.share.copied" : "general.copy")}</Button>
      {/* Outside of the button, or the button would lose its name */}
      <VisuallyHidden role="status">{copied ? t("home.share.copied") : null}</VisuallyHidden>
    </>
  );
}
