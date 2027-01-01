import { mdiChevronRight } from "@mdi/js";
import { Link } from "react-router";
import { t } from "../i18n/i18n.js";
import { Icon } from "../ui/Icon.jsx";
import classes from "./PageList.module.css";

/** Pages of the settings to open, from settingsPages.js */
export const PageList = ({ pages }) => (
  <ul className={classes.list}>
    {pages.map(({ to, name, hint, icon }) => (
      <li key={to}>
        <Link className={classes.row} to={to}><Content icon={icon} name={t(name)} hint={t(`home.settings.${hint}`)} /></Link>
      </li>
    ))}
  </ul>
);

/** Things that open in a dialog: { key, name, hint, mark, onOpen } */
export const OpenList = ({ items }) => (
  <ul className={classes.list}>
    {items.map(({ key, name, hint, mark, onOpen }) => (
      <li key={key}>
        <button type="button" className={classes.row} onClick={onOpen}><Content name={name} hint={hint} mark={mark} /></button>
      </li>
    ))}
  </ul>
);

function Content({ icon, name, hint, mark }) {
  return (
    <>
      {icon ? <span className={classes.icon}><Icon path={icon} /></span> : null}
      <span className={classes.text}>
        <span className={classes.name}>{name}</span>
        {hint ? <span className={classes.hint}>{hint}</span> : null}
        {mark}
      </span>
      <span className={classes.arrow}><Icon path={mdiChevronRight} /></span>
    </>
  );
}
