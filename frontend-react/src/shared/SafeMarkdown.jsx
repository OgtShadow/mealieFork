import { memo } from "react";
import { useAppInfo } from "../api/user.js";
import { renderInlineMarkdown, renderMarkdown } from "../lib/sanitize/index.js";
import classes from "./SafeMarkdown.module.css";

/** Text written by a user, with its formatting. The only place that may put HTML on the page. */
export const SafeMarkdown = memo(({ children }) => {
  const { data: info } = useAppInfo();
  return <div className={classes.markdown} dangerouslySetInnerHTML={{ __html: renderMarkdown(children, info?.allowedIframeHosts) }} />;
});

/** The same for a single line, such as an ingredient. */
export const SafeInlineMarkdown = memo(({ children }) =>
  <span className={classes.inline} dangerouslySetInnerHTML={{ __html: renderInlineMarkdown(children) }} />);
