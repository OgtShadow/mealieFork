import { Title } from "@mantine/core";
import { useDocumentTitle } from "@mantine/hooks";

/** The main heading of a page. It also names the browser tab. */
export function PageTitle({ children }) {
  useDocumentTitle(`${children} · Mealie`);
  return <Title>{children}</Title>;
}
