import { Text } from "@mantine/core";

/** Tells what went wrong with an action, next to the place where the user started it. */
export function ErrorText({ children }) {
  return <Text c="danger" role="alert">{children}</Text>;
}
