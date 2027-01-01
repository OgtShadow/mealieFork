import json
from typing import Any

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select

from mealie.db.models.household.shopping_category import ShoppingAiKey, ShoppingCategory, ShoppingCategoryGuess
from tests.utils import api_routes
from tests.utils.fixture_schemas import TestUser

URL = api_routes.households_shopping_categories
KEY_URL = api_routes.households_shopping_categories_ai_key
GUESSES_URL = api_routes.households_shopping_categories_guesses
KEY = "AIza-made-up-key"


class FakeGemini:
    def __init__(self) -> None:
        self.calls: list[dict[str, Any]] = []
        self.known: dict[str, tuple[str | None, str]] = {}
        self.response: httpx.Response | Exception | None = None

    def __call__(self, method: str, url: str, *, headers: dict, json: Any, timeout: float) -> httpx.Response:
        self.calls.append({"method": method, "url": url, "headers": headers, "body": json})
        if isinstance(self.response, Exception):
            raise self.response
        if self.response is not None:
            return self.response
        return httpx.Response(200, json={} if method == "GET" else self._answer(json))

    def _answer(self, body: dict) -> dict:
        products = json.loads(body["contents"][0]["parts"][0]["text"])["products"]
        answers = [
            {"number": p["number"], "meaning": "?", "category": category, "name": name}
            for p in products
            for category, name in [self.known.get(p["product"], (None, p["product"]))]
        ]
        # The order of the answers must not matter
        return {"candidates": [{"content": {"parts": [{"text": json.dumps({"products": answers[::-1]})}]}}]}

    @property
    def questions(self) -> list[dict]:
        return [json.loads(c["body"]["contents"][0]["parts"][0]["text"]) for c in self.calls if c["method"] == "POST"]


@pytest.fixture
def gemini(monkeypatch: pytest.MonkeyPatch) -> FakeGemini:
    fake = FakeGemini()
    monkeypatch.setattr(httpx, "request", fake)
    return fake


@pytest.fixture(autouse=True)
def empty_sets(unique_user: TestUser):
    """The users live as long as the module, so what they saved must not"""
    yield
    session = unique_user.repos.session
    session.rollback()
    for model in (ShoppingCategoryGuess, ShoppingAiKey, ShoppingCategory):
        for row in session.execute(select(model)).scalars().all():
            session.delete(row)
        session.commit()


def add(api_client: TestClient, user: TestUser, *names: str) -> dict[str, str]:
    response = api_client.post(URL, json=[{"name": name} for name in names], headers=user.token)
    assert response.status_code == 201
    return {category["name"]: category["id"] for category in response.json()["categories"]}


def save_key(api_client: TestClient, user: TestUser, key: str = KEY):
    return api_client.put(KEY_URL, json={"apiKey": key}, headers=user.token)


def ask(api_client: TestClient, user: TestUser, *phrases: str):
    return api_client.post(GUESSES_URL, json={"phrases": list(phrases)}, headers=user.token)


def guesses(response) -> dict[str, tuple[str | None, str | None]]:
    assert response.status_code == 200, response.text
    return {guess["phrase"]: (guess["categoryId"], guess["name"]) for guess in response.json()["guesses"]}


def refused(status: int, reason: str = "") -> httpx.Response:
    return httpx.Response(status, json={"error": {"code": status, "message": "No", "details": [{"reason": reason}]}})


def test_the_key_belongs_to_one_person_and_never_comes_back(
    api_client: TestClient, user_tuple: list[TestUser], gemini: FakeGemini
):
    user, other = user_tuple
    response = save_key(api_client, user, f"  {KEY} ")
    assert response.status_code == 200
    assert response.json()["hasAiKey"] is True
    # Gemini checked it first, and the key was not in the address
    assert gemini.calls[0]["headers"] == {"x-goog-api-key": KEY}
    assert KEY not in gemini.calls[0]["url"]

    for url in (URL, api_routes.users_self, api_routes.groups_members):
        for person in (user, other):
            assert KEY not in api_client.get(url, headers=person.token).text
    assert api_client.get(URL, headers=other.token).json()["hasAiKey"] is False
    add(api_client, other, "Home")
    assert ask(api_client, other, "gizmo").status_code == 409

    assert api_client.delete(KEY_URL, headers=other.token).status_code == 404
    assert api_client.delete(KEY_URL, headers=user.token).json()["hasAiKey"] is False


@pytest.mark.parametrize(
    "answer, status",
    [
        (refused(400, "API_KEY_INVALID"), 400),
        (refused(403), 400),
        (refused(429), 502),
        (refused(400), 502),
        (httpx.ConnectTimeout("slow"), 502),
        (httpx.Response(200, text="<html>"), 502),
    ],
)
def test_a_key_that_fails_is_not_saved(
    api_client: TestClient, unique_user: TestUser, gemini: FakeGemini, answer: httpx.Response | Exception, status: int
):
    gemini.response = answer
    response = save_key(api_client, unique_user)
    assert response.status_code == status
    assert KEY not in response.text
    assert api_client.get(URL, headers=unique_user.token).json()["hasAiKey"] is False


@pytest.mark.parametrize("key", ["", "two words", "new\nline", "żółw", "x" * 301])
def test_rejects_what_cannot_be_a_key(api_client: TestClient, unique_user: TestUser, gemini: FakeGemini, key: str):
    assert save_key(api_client, unique_user, key).status_code == 422
    assert gemini.calls == []


def test_asks_once_about_each_product(api_client: TestClient, unique_user: TestUser, gemini: FakeGemini):
    ids = add(api_client, unique_user, "Home", "Garden")
    save_key(api_client, unique_user)
    gemini.known = {
        "wihajstry": ("Home", "wihajster"),
        "sekator": ("Garden", "sekator"),
        # Not a category of this person, and another word instead of a correction
        "glimzy": ("Toys", "glitter"),
    }
    expected = {
        "wihajstry": (ids["Home"], "wihajster"),
        "sekator": (ids["Garden"], None),
        "glimzy": (None, None),
    }
    assert guesses(ask(api_client, unique_user, "Wihajstry", "sekator", " glimzy", "SEKATOR")) == expected
    assert [product["product"] for product in gemini.questions[0]["products"]] == ["wihajstry", "sekator", "glimzy"]

    # Also what nobody knows is not asked again
    assert guesses(ask(api_client, unique_user, "glimzy", "wihajstry")) == expected
    assert len(gemini.questions) == 1


def test_a_new_category_gives_unknown_products_another_chance(
    api_client: TestClient, unique_user: TestUser, gemini: FakeGemini
):
    home = add(api_client, unique_user, "Home")["Home"]
    save_key(api_client, unique_user)
    gemini.known = {"gizmo": ("Home", "gizmo")}
    first = ask(api_client, unique_user, "gizmo", "blorf")
    assert guesses(first) == {"gizmo": (home, None), "blorf": (None, None)}

    add(api_client, unique_user, "Blorfs")
    assert guesses(api_client.get(URL, headers=unique_user.token)) == {"gizmo": (home, None)}

    # The guesses of a category go away with it
    response = api_client.delete(api_routes.households_shopping_categories_category_id(home), headers=unique_user.token)
    assert guesses(response) == {}


def test_a_refused_guess_stays_refused(api_client: TestClient, user_tuple: list[TestUser], gemini: FakeGemini):
    user, other = user_tuple
    add(api_client, user, "Home")
    save_key(api_client, user)
    gemini.known = {"gizmo": ("Home", "gizmo")}
    guess = ask(api_client, user, "gizmo").json()["guesses"][0]
    url = api_routes.households_shopping_categories_guesses_guess_id(guess["id"])

    assert api_client.delete(url, headers=other.token).status_code == 404
    assert guesses(api_client.delete(url, headers=user.token)) == {"gizmo": (None, None)}
    ask(api_client, user, "gizmo")
    assert len(gemini.questions) == 1


def test_a_failure_saves_nothing(api_client: TestClient, unique_user: TestUser, gemini: FakeGemini):
    add(api_client, unique_user, "Home")
    save_key(api_client, unique_user)
    for answer, status in (
        (refused(429), 502),
        (refused(401), 400),
        (httpx.Response(200, json={"candidates": [{"finishReason": "MAX_TOKENS"}]}), 502),
    ):
        gemini.response = answer
        assert ask(api_client, unique_user, "gizmo").status_code == status
    assert guesses(api_client.get(URL, headers=unique_user.token)) == {}

    # The filter of Gemini would refuse the same words again, so this is an answer
    gemini.response = httpx.Response(200, json={"promptFeedback": {"blockReason": "OTHER"}})
    assert guesses(ask(api_client, unique_user, "gizmo")) == {"gizmo": (None, None)}


def test_sends_only_names(api_client: TestClient, unique_user: TestUser, gemini: FakeGemini):
    add(api_client, unique_user, "Home")
    save_key(api_client, unique_user)
    ask(api_client, unique_user, "gizmo")
    assert gemini.questions == [{"categories": [{"name": "Home"}], "products": [{"number": 1, "product": "gizmo"}]}]
    assert unique_user.username not in json.dumps(gemini.calls)


def test_needs_a_user(api_client: TestClient):
    assert api_client.put(KEY_URL, json={"apiKey": KEY}).status_code == 401
    assert api_client.post(GUESSES_URL, json={"phrases": ["gizmo"]}).status_code == 401


def test_deleting_a_user_deletes_the_key(
    api_client: TestClient, unique_user_fn_scoped: TestUser, admin_token: dict, gemini: FakeGemini
):
    user = unique_user_fn_scoped
    add(api_client, user, "Home")
    save_key(api_client, user)
    gemini.known = {"gizmo": ("Home", "gizmo")}
    ask(api_client, user, "gizmo", "blorf")

    response = api_client.delete(api_routes.admin_users_item_id(user.user_id), headers=admin_token)
    assert response.status_code == 200
    for model in (ShoppingAiKey, ShoppingCategoryGuess):
        assert user.repos.session.scalar(select(func.count(model.id)).where(model.user_id == user.user_id)) == 0
