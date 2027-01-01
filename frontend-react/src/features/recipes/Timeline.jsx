import { Anchor, Button, Group, Stack, Text } from "@mantine/core";
import { useState } from "react";
import { Link } from "react-router";
import { useDeleteEvent, useRecipeNames, useTimeline } from "../../api/history.js";
import { eventImageUrl, recipePath } from "../../api/paths.js";
import { useUser } from "../../api/user.js";
import { formatDate, t } from "../../i18n/i18n.js";
import { SafeMarkdown } from "../../shared/SafeMarkdown.jsx";
import classes from "../../shared/Settings.module.css";
import { ConfirmDialog } from "../../ui/ConfirmDialog.jsx";
import { PageState } from "../../ui/PageState.jsx";
import { RowMenu } from "../../ui/RowMenu.jsx";
import timelineClasses from "./Timeline.module.css";

/** What happened to one recipe, or to all of them without `recipeId`. */
export function Timeline({ recipeId, onlyCooked = false }) {
  const query = useTimeline({ recipeId, onlyCooked });
  return (
    <PageState query={query}>
      {({ pages }) => {
        const events = pages.flatMap(page => page.items);
        return events.length === 0 ? <Text c="dimmed">{t("home.history.empty")}</Text> : (
          <Stack gap="md">
            <Events events={events} withRecipe={!recipeId} />
            {query.hasNextPage ? <Button variant="outline" loading={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>{t("home.recipes.more")}</Button> : null}
          </Stack>
        );
      }}
    </PageState>
  );
}

function Events({ events, withRecipe }) {
  const { id: userId, admin, groupSlug } = useUser();
  const { data: recipes } = useRecipeNames(withRecipe ? [...new Set(events.map(event => event.recipeId))] : []);
  const [removed, setRemoved] = useState(null);
  const remove = useDeleteEvent();
  return (
    <>
      <ul className={classes.rows}>
        {events.map((event) => {
          const recipe = recipes?.get(event.recipeId);
          return (
            <li key={event.id}>
              <Group justify="space-between" wrap="nowrap" align="flex-start">
                <div className={timelineClasses.text}>
                  <Text c="dimmed" size="sm">{formatDate(event.timestamp)}</Text>
                  {recipe ? <Anchor className={classes.link} component={Link} to={recipePath(groupSlug, recipe.slug)}>{recipe.name}</Anchor> : null}
                  <Text>{event.subject}</Text>
                  {event.eventMessage ? <SafeMarkdown>{event.eventMessage}</SafeMarkdown> : null}
                </div>
                {/* The server lets people delete only their own events */}
                {event.userId === userId || admin ? <RowMenu name={event.subject} actions={[]} onRemove={() => setRemoved(event)} /> : null}
              </Group>
              {event.image === "has image" ? <img className={timelineClasses.photo} src={eventImageUrl(event)} alt={t("home.history.photo", { name: event.subject })} loading="lazy" /> : null}
            </li>
          );
        })}
      </ul>
      <ConfirmDialog
        opened={!!removed}
        title={t("home.crud.delete-title", { name: removed?.subject ?? "" })}
        text={t("home.history.delete-text")}
        action={t("general.delete")}
        loading={remove.isPending}
        error={remove.isError ? t("home.crud.delete-failed") : null}
        onConfirm={() => remove.mutate(removed.id, { onSuccess: () => setRemoved(null) })}
        onClose={() => setRemoved(null)}
      />
    </>
  );
}
