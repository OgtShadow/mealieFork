// Not connected to the backend yet, so every screen shows its error state.
// Mealie's API client will replace this object. Its methods also return { data, error } and never throw.
const notConnected = async () => ({ data: null, error: new Error("The API client is not connected yet") });

export const api = {
  recipes: { getAll: notConnected, getOne: notConnected },
  mealplans: { getAll: notConnected },
  shopping: { getItems: notConnected, setChecked: notConnected, addItems: notConnected },
};

// Will come from the signed-in user
export const GROUP_SLUG = "home";

/** Turns the { data, error } result into a value or an exception, as TanStack Query expects. */
export async function unwrap(request) {
  const { data, error } = await request;
  if (error) throw error;
  return data;
}
