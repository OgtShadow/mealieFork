from typing import Any
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select

from mealie.db.models.household.shopping_category import ShoppingCategory, ShoppingCategoryRule
from mealie.schema.labels import MultiPurposeLabelSave
from tests.utils import api_routes
from tests.utils.factories import random_string
from tests.utils.fixture_schemas import TestUser

URL = api_routes.households_shopping_categories


def get_set(api_client: TestClient, user: TestUser) -> dict[str, Any]:
    response = api_client.get(URL, headers=user.token)
    assert response.status_code == 200
    return response.json()


def add(api_client: TestClient, user: TestUser, *names: str, **fields: Any) -> dict[str, str]:
    """Returns the ids of the categories by name"""
    response = api_client.post(URL, json=[{"name": name, **fields} for name in names], headers=user.token)
    assert response.status_code == 201
    return {category["name"]: category["id"] for category in response.json()["categories"]}


def set_rule(api_client: TestClient, user: TestUser, phrase: str, category_id: str):
    return api_client.put(
        api_routes.households_shopping_categories_rules,
        json={"phrase": phrase, "categoryId": category_id},
        headers=user.token,
    )


def names(data: dict[str, Any]) -> list[str]:
    return [category["name"] for category in data["categories"]]


def rules(data: dict[str, Any]) -> dict[str, str]:
    return {rule["phrase"]: rule["categoryId"] for rule in data["rules"]}


@pytest.fixture(autouse=True)
def empty_sets(unique_user: TestUser, user_tuple: list[TestUser], h2_user: TestUser, g2_user: TestUser):
    """The users live as long as the module, so their categories must not"""
    yield
    session = unique_user.repos.session
    for category in session.execute(select(ShoppingCategory)).scalars().all():
        session.delete(category)
    session.commit()


def test_starts_empty_and_keeps_the_order(api_client: TestClient, unique_user: TestUser):
    assert get_set(api_client, unique_user) == {
        "categories": [],
        "rules": [],
        "guesses": [],
        "hasAiKey": False,
    }

    add(api_client, unique_user, "Dairy", "Fruit", color="#123abc", department="dairy")
    ids = add(api_client, unique_user, "Bread")
    data = get_set(api_client, unique_user)
    assert names(data) == ["Dairy", "Fruit", "Bread"]
    assert data["categories"][0] == {
        "id": ids["Dairy"],
        "name": "Dairy",
        "color": "#123abc",
        "position": 0,
        "department": "dairy",
        "labelId": None,
    }

    # A category that another device has just added is not in the list, and goes last
    order = api_routes.households_shopping_categories_order
    response = api_client.put(order, json=[ids["Bread"], ids["Fruit"]], headers=unique_user.token)
    assert response.status_code == 200
    assert names(response.json()) == names(get_set(api_client, unique_user)) == ["Bread", "Fruit", "Dairy"]


def test_update_one(api_client: TestClient, unique_user: TestUser):
    ids = add(api_client, unique_user, "Dairy", "Fruit")
    response = api_client.put(
        api_routes.households_shopping_categories_category_id(ids["Dairy"]),
        json={"name": "  Milk ", "color": "#ffffff"},
        headers=unique_user.token,
    )
    assert response.status_code == 200
    assert names(response.json()) == ["Milk", "Fruit"]


def test_a_new_rule_replaces_the_old_one(api_client: TestClient, unique_user: TestUser):
    ids = add(api_client, unique_user, "Dry", "Other")
    assert set_rule(api_client, unique_user, "Mąka  żytnia", ids["Dry"]).status_code == 200
    assert rules(get_set(api_client, unique_user)) == {"mąka żytnia": ids["Dry"]}

    data = set_rule(api_client, unique_user, "maka zytnia", ids["Other"]).json()
    assert rules(data) == {"maka zytnia": ids["Other"]}

    response = api_client.delete(
        api_routes.households_shopping_categories_rules_rule_id(data["rules"][0]["id"]), headers=unique_user.token
    )
    assert response.status_code == 200
    assert response.json()["rules"] == []


def test_deleting_a_category_deletes_its_rules(api_client: TestClient, unique_user: TestUser):
    ids = add(api_client, unique_user, "Dairy", "Fruit")
    set_rule(api_client, unique_user, "milk", ids["Dairy"])
    set_rule(api_client, unique_user, "apple", ids["Fruit"])

    response = api_client.delete(
        api_routes.households_shopping_categories_category_id(ids["Dairy"]), headers=unique_user.token
    )
    assert response.status_code == 200
    assert names(response.json()) == ["Fruit"]
    assert rules(response.json()) == {"apple": ids["Fruit"]}


def test_people_of_one_household_have_their_own_sets(api_client: TestClient, user_tuple: list[TestUser]):
    owner, other = user_tuple
    ids = add(api_client, owner, "Dairy")
    rule_id = set_rule(api_client, owner, "milk", ids["Dairy"]).json()["rules"][0]["id"]
    other_ids = add(api_client, other, "Mine")
    before = get_set(api_client, owner)

    assert names(get_set(api_client, other)) == ["Mine"]

    category = api_routes.households_shopping_categories_category_id(ids["Dairy"])
    rule = api_routes.households_shopping_categories_rules_rule_id(rule_id)
    order = api_routes.households_shopping_categories_order
    responses = [
        api_client.put(category, json={"name": "Stolen"}, headers=other.token),
        api_client.delete(category, headers=other.token),
        api_client.delete(rule, headers=other.token),
        api_client.put(order, json=[other_ids["Mine"], ids["Dairy"]], headers=other.token),
        set_rule(api_client, other, "milk", ids["Dairy"]),
    ]
    assert [response.status_code for response in responses] == [404] * 5
    assert get_set(api_client, owner) == before

    # The same phrase for two people is no conflict
    assert set_rule(api_client, other, "milk", other_ids["Mine"]).status_code == 200
    assert get_set(api_client, owner) == before


def test_copy_from_a_person_of_the_household(api_client: TestClient, user_tuple: list[TestUser]):
    source, target = user_tuple
    ids = add(api_client, source, "Dairy", "Fruit", color="#123abc", department="dairy")
    set_rule(api_client, source, "milk", ids["Dairy"])
    source_set = get_set(api_client, source)

    old = add(api_client, target, "Old")
    set_rule(api_client, target, "milk", old["Old"])
    copy_url = api_routes.households_shopping_categories_copy_from_user_id(source.user_id)
    response = api_client.post(copy_url, headers=target.token)
    assert response.status_code == 200

    copied = response.json()
    assert names(copied) == ["Dairy", "Fruit"]
    assert copied["categories"][0]["color"] == "#123abc"
    assert rules(copied) == {"milk": copied["categories"][0]["id"]}

    # The sets live on their own from now on
    assert not {c["id"] for c in copied["categories"]} & set(ids.values())
    api_client.delete(
        api_routes.households_shopping_categories_category_id(copied["categories"][0]["id"]), headers=target.token
    )
    assert get_set(api_client, source) == source_set


def test_copy_refuses_strangers_and_empty_sets(
    api_client: TestClient, unique_user: TestUser, h2_user: TestUser, g2_user: TestUser, user_tuple: list[TestUser]
):
    add(api_client, unique_user, "Mine")
    add(api_client, h2_user, "Other household")
    add(api_client, g2_user, "Other group")

    for source in (h2_user, g2_user, unique_user):
        url = api_routes.households_shopping_categories_copy_from_user_id(source.user_id)
        assert api_client.post(url, headers=unique_user.token).status_code == 404
    assert names(get_set(api_client, unique_user)) == ["Mine"]

    empty, full = user_tuple
    add(api_client, full, "Keep")
    url = api_routes.households_shopping_categories_copy_from_user_id(empty.user_id)
    assert api_client.post(url, headers=full.token).status_code == 404
    assert names(get_set(api_client, full)) == ["Keep"]


@pytest.mark.parametrize(
    "fields",
    [{"name": "  "}, {"name": "a" * 101}, {"color": "red"}, {"color": "#fff; background: url(x)"}, {"department": ""}],
)
def test_rejects_bad_values(api_client: TestClient, unique_user: TestUser, fields: dict):
    response = api_client.post(URL, json=[{"name": "Dairy", **fields}], headers=unique_user.token)
    assert response.status_code == 422
    assert get_set(api_client, unique_user)["categories"] == []


def test_needs_a_user(api_client: TestClient):
    assert api_client.get(URL).status_code == 401


def test_follows_the_label(api_client: TestClient, unique_user: TestUser, g2_user: TestUser):
    def create_label(user: TestUser) -> str:
        label = MultiPurposeLabelSave(name=random_string(), group_id=user.group_id)
        return str(user.repos.group_multi_purpose_labels.create(label).id)

    def label_ids() -> list[str | None]:
        return [category["labelId"] for category in get_set(api_client, unique_user)["categories"]]

    first, second = create_label(unique_user), create_label(unique_user)
    add(api_client, unique_user, "Dairy", labelId=first)

    for unknown in (create_label(g2_user), str(uuid4())):
        response = api_client.post(URL, json=[{"name": "X", "labelId": unknown}], headers=unique_user.token)
        assert response.status_code == 404

    body = {"fromId": first, "toId": second}
    assert api_client.post(api_routes.groups_labels_merge, json=body, headers=unique_user.token).status_code == 200
    assert label_ids() == [second]

    assert api_client.delete(api_routes.groups_labels_item_id(second), headers=unique_user.token).status_code == 200
    assert label_ids() == [None]


def test_deleting_a_user_deletes_the_set(api_client: TestClient, unique_user_fn_scoped: TestUser, admin_token: dict):
    user = unique_user_fn_scoped
    ids = add(api_client, user, "Dairy")
    set_rule(api_client, user, "milk", ids["Dairy"])

    response = api_client.delete(api_routes.admin_users_item_id(user.user_id), headers=admin_token)
    assert response.status_code == 200

    session = user.repos.session
    for model in (ShoppingCategory, ShoppingCategoryRule):
        assert session.scalar(select(func.count(model.id)).where(model.user_id == user.user_id)) == 0
