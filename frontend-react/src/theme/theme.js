import { createTheme, defaultVariantColorsResolver } from "@mantine/core";

// Connects Mantine to tokens.css. Values live there; this file only maps names.
// Breakpoints are the exception, because CSS variables do not work in media queries.
const shades = token => Array(10).fill(`var(--color-${token})`);

const FILLED = {
  brand: { background: "var(--color-primary)", hover: "var(--color-primary-hover)", color: "var(--color-on-primary)" },
  danger: { background: "var(--color-danger)", hover: "var(--color-danger-hover)", color: "var(--color-on-danger)" },
};

function variantColorResolver(input) {
  const color = input.color || input.theme.primaryColor;
  if (input.variant === "filled" && FILLED[color]) {
    return { ...FILLED[color], border: "none" };
  }
  return defaultVariantColorsResolver(input);
}

// A long label wraps instead of a cut, for example with a larger text size
const BUTTON_STYLES = {
  root: { display: "inline-flex", alignItems: "center", justifyContent: "center", height: "auto", minHeight: "var(--size-touch)", paddingBlock: "var(--space-2)" },
  inner: { height: "auto" },
  label: { height: "auto", whiteSpace: "normal", overflow: "visible" },
};

const INPUT_STYLES = { input: { minHeight: "var(--size-touch)" } };
const OPTION_STYLES = { minHeight: "var(--size-touch)", fontSize: "var(--text-md)" };

export const theme = createTheme({
  primaryColor: "brand",
  colors: {
    brand: shades("primary"),
    danger: shades("danger"),
    success: shades("success"),
    warning: shades("warning"),
    info: shades("info"),
  },
  variantColorResolver,
  fontFamily: "var(--font-body)",
  fontFamilyMonospace: "var(--font-mono)",
  headings: { fontFamily: "var(--font-body)", fontWeight: "var(--weight-bold)" },
  fontSizes: { xs: "var(--text-xs)", sm: "var(--text-sm)", md: "var(--text-md)", lg: "var(--text-lg)", xl: "var(--text-xl)" },
  spacing: { xs: "var(--space-2)", sm: "var(--space-3)", md: "var(--space-4)", lg: "var(--space-5)", xl: "var(--space-6)" },
  radius: { sm: "var(--radius-sm)", md: "var(--radius-md)", lg: "var(--radius-lg)" },
  defaultRadius: "md",
  breakpoints: { xs: "30em", sm: "40em", md: "60em", lg: "77em", xl: "90em" },
  components: {
    Button: { defaultProps: { size: "md" }, styles: BUTTON_STYLES },
    ActionIcon: { defaultProps: { size: "var(--size-touch)", variant: "subtle" } },
    TextInput: { defaultProps: { size: "md" }, styles: INPUT_STYLES },
    FileInput: { defaultProps: { size: "md" }, styles: INPUT_STYLES },
    PasswordInput: { defaultProps: { size: "md" }, styles: INPUT_STYLES },
    Textarea: { defaultProps: { size: "md" } },
    Select: { defaultProps: { size: "md" }, styles: { ...INPUT_STYLES, option: OPTION_STYLES } },
    Autocomplete: { defaultProps: { size: "md" }, styles: { ...INPUT_STYLES, option: OPTION_STYLES } },
    TagsInput: { defaultProps: { size: "md" }, styles: { ...INPUT_STYLES, option: OPTION_STYLES } },
    MultiSelect: { defaultProps: { size: "md" }, styles: { ...INPUT_STYLES, option: OPTION_STYLES } },
    Checkbox: { defaultProps: { size: "md", radius: "sm", iconColor: "var(--color-on-primary)" }, styles: { labelWrapper: { minWidth: 0, overflowWrap: "anywhere" } } },
    Switch: { defaultProps: { size: "md" }, styles: { body: { alignItems: "center" }, labelWrapper: { minWidth: 0, overflowWrap: "anywhere" }, label: { paddingBlock: "var(--space-3)" } } },
    SegmentedControl: { defaultProps: { size: "md" }, styles: { label: { display: "grid", placeItems: "center", minHeight: "var(--size-touch)", whiteSpace: "normal" } } },
    InputWrapper: { styles: { label: { overflowWrap: "anywhere" } } },
    Title: { styles: { root: { overflowWrap: "anywhere", hyphens: "auto" } } },
    Badge: { defaultProps: { variant: "light", size: "lg" } },
    Card: { defaultProps: { radius: "lg", withBorder: true } },
    Menu: { styles: { dropdown: { maxWidth: "calc(100vw - 2 * var(--space-2))" }, item: { minHeight: "var(--size-touch)", fontSize: "var(--text-md)" } } },
    Modal: { defaultProps: { radius: "lg", centered: true }, styles: { close: { width: "var(--size-touch)", height: "var(--size-touch)" } } },
  },
});

const soft = name => ({
  [`--mantine-color-${name}-light`]: `var(--color-${name}-soft)`,
  [`--mantine-color-${name}-light-hover`]: `var(--color-${name}-soft)`,
  [`--mantine-color-${name}-light-color`]: `var(--color-${name})`,
});

const variables = {
  "--mantine-color-body": "var(--color-bg)",
  "--mantine-color-text": "var(--color-text)",
  "--mantine-color-bright": "var(--color-text)",
  "--mantine-color-dimmed": "var(--color-text-muted)",
  "--mantine-color-placeholder": "var(--color-text-muted)",
  "--mantine-color-anchor": "var(--color-primary)",
  "--mantine-color-error": "var(--color-danger)",
  "--mantine-color-default": "var(--color-surface)",
  "--mantine-color-default-hover": "var(--color-surface-hover)",
  "--mantine-color-default-color": "var(--color-text)",
  "--mantine-color-default-border": "var(--color-border)",
  "--mantine-color-disabled": "var(--color-surface-hover)",
  "--mantine-color-disabled-color": "var(--color-text-muted)",
  "--mantine-color-disabled-border": "var(--color-border)",
  "--mantine-color-brand-light": "var(--color-primary-soft)",
  "--mantine-color-brand-light-hover": "var(--color-primary-soft)",
  "--mantine-color-brand-light-color": "var(--color-primary)",
  ...soft("danger"),
  ...soft("success"),
  ...soft("warning"),
  ...soft("info"),
};

// The tokens already switch between modes, so both modes get the same mapping.
export const cssVariablesResolver = () => ({ variables: {}, light: variables, dark: variables });
