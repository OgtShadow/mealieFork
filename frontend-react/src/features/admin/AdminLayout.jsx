import { Allowed } from "../../shared/Allowed.jsx";
import { SettingsLayout } from "../../shared/SettingsLayout.jsx";

export const AdminLayout = props => <Allowed to="admin"><SettingsLayout admin {...props} /></Allowed>;
