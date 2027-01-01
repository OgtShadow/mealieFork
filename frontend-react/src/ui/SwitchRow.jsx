import { Switch } from "@mantine/core";
import classes from "./SwitchRow.module.css";

// The hint belongs to the label, so it comes close to it
const WITH_HINT = { label: { paddingBottom: 0 } };

/** A setting to turn on and off: the text on the left, the switch on the right. */
export function SwitchRow({ onChange, ...props }) {
  return (
    <Switch
      labelPosition="left"
      classNames={{ root: props.description ? `${classes.root} ${classes.withHint}` : classes.root, body: classes.body }}
      styles={props.description ? WITH_HINT : undefined}
      onChange={event => onChange(event.currentTarget.checked)}
      {...props}
    />
  );
}
