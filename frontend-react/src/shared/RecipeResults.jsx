import { Button, Skeleton, Text } from "@mantine/core";
import { t } from "../i18n/i18n.js";
import { PageState } from "../ui/PageState.jsx";
import { RecipeGrid } from "./RecipeCard.jsx";
import cardClasses from "./RecipeCard.module.css";

const skeleton = (
  <div className={cardClasses.grid}>
    {[1, 2, 3, 4, 5, 6, 7, 8].map(card => <Skeleton key={card} height={200} />)}
  </div>
);

/** The cards of the recipes found by useRecipes, with a button for the next ones. */
export function RecipeResults({ query, empty }) {
  return (
    <PageState query={query} skeleton={skeleton}>
      {({ pages }) => pages[0].total > 0 ? (
        <>
          <Text c="dimmed" role="status">{t("home.recipes.count", pages[0].total)}</Text>
          <RecipeGrid recipes={pages.flatMap(page => page.items)} />
          {query.hasNextPage ? (
            <Button variant="outline" loading={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>
              {t("home.recipes.more")}
            </Button>
          ) : null}
        </>
      ) : empty}
    </PageState>
  );
}
