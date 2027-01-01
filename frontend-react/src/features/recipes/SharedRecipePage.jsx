import { useParams } from "react-router";
import { useSharedRecipe } from "../../api/recipes.js";
import { t } from "../../i18n/i18n.js";
import { Message, PageState } from "../../ui/PageState.jsx";
import { Recipe } from "./RecipePage.jsx";

/** A single recipe for anyone who has the link, also without an account. */
export function SharedRecipePage() {
  const { shareId } = useParams();
  return (
    <PageState query={useSharedRecipe(shareId)}>
      {recipe => recipe ? <Recipe recipe={recipe} /> : <Message title={t("home.share.expired-title")} text={t("home.share.expired-text")} />}
    </PageState>
  );
}
