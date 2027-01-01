import { ActionIcon, Group, Rating, Text } from "@mantine/core";
import { mdiHeart, mdiHeartOutline, mdiStar, mdiStarOutline } from "@mdi/js";
import { useOpinion, useSaveOpinion } from "../../api/ratings.js";
import { locale, t } from "../../i18n/i18n.js";
import { formatNumber } from "../../lib/quantity.js";
import { ErrorText } from "../../ui/ErrorText.jsx";
import { Icon } from "../../ui/Icon.jsx";
import classes from "./RecipePage.module.css";

/** The favorite button and the stars of the signed-in user. */
export function Opinion({ recipe }) {
  const opinion = useOpinion(recipe.id);
  const save = useSaveOpinion(recipe);
  if (!opinion) return null;
  const { rating, isFavorite } = opinion;

  return (
    <div>
      <Group gap="sm">
        <ActionIcon
          aria-label={t(isFavorite ? "recipe.remove-from-favorites" : "recipe.add-to-favorites")}
          onClick={() => save.mutate({ isFavorite: !isFavorite })}
        >
          <Icon path={isFavorite ? mdiHeart : mdiHeartOutline} />
        </ActionIcon>
        <Rating
          role="group"
          aria-label={t("home.recipe.your-rating")}
          classNames={{ root: classes.rating, label: classes.star }}
          value={rating ?? 0}
          onChange={value => save.mutate({ rating: value })}
          allowClear
          getSymbolLabel={value => t("home.recipe.stars", value)}
          emptySymbol={<Icon path={mdiStarOutline} />}
          fullSymbol={<Icon path={mdiStar} />}
        />
        {/* The server gives the average of the whole home */}
        {!rating && recipe.rating ? <Text c="dimmed">{t("home.recipe.average", { n: formatNumber(recipe.rating, locale) })}</Text> : null}
      </Group>
      {save.isError ? <ErrorText>{t("home.recipe.save-failed")}</ErrorText> : null}
    </div>
  );
}
