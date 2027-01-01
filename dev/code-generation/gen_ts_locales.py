import os
import pathlib
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import dotenv
import requests
import yaml
from requests import Response
from utils import CodeKeys, inject_inline, log

BASE = pathlib.Path(__file__).parent.parent.parent

API_KEY = dotenv.get_key(BASE / ".env", "CROWDIN_API_KEY") or os.environ.get("CROWDIN_API_KEY", "")


class CrowdinApi:
    project_name = "Mealie"
    project_id = "451976"
    api_key = API_KEY

    def __init__(self, api_key: str | None):
        self.api_key = api_key or API_KEY

    @property
    def headers(self) -> dict:
        return {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {self.api_key}",
        }

    def get_projects(self) -> Response:
        return requests.get("https://api.crowdin.com/api/v2/projects", headers=self.headers)

    def get_project(self) -> Response:
        return requests.get(f"https://api.crowdin.com/api/v2/projects/{self.project_id}", headers=self.headers)

    def _request(self, method: str, path: str, **params) -> Response:
        url = f"https://api.crowdin.com/api/v2/projects/{self.project_id}{path}"
        for attempt in range(5):
            response = requests.request(method, url, headers=self.headers, params=params)
            if response.status_code != 429 or attempt == 4:
                break
            time.sleep(2**attempt)
        response.raise_for_status()
        return response

    def _get_all(self, path: str, **params) -> list[dict]:
        items: list[dict] = []
        while True:
            page = self._request("GET", path, limit=500, offset=len(items), **params).json()["data"]
            items.extend(p["data"] for p in page)
            if len(page) < 500:
                return items

    def get_json_files(self) -> list[dict]:
        return [f for f in self._get_all("/files") if f["path"].endswith(".json")]

    def remove_all_approvals(self) -> int:
        """
        Remove every translation approval, returning the number of strings affected.

        An approved translation is always exported and can't be outvoted, so approvals would
        lock out the community; without them Crowdin exports translations based on votes.
        """
        languages = self.get_project().json()["data"]["targetLanguageIds"]
        string_ids = {
            approval["stringId"]
            for file in self.get_json_files()
            for language in languages
            for approval in self._get_all("/approvals", fileId=file["id"], languageId=language)
        }

        # Removal by fileId only works for asset files, so remove per string.
        # Crowdin allows 20 simultaneous requests per account; stay well under it.
        with ThreadPoolExecutor(max_workers=8) as pool:
            list(pool.map(lambda sid: self._request("DELETE", "/approvals", stringId=sid), string_ids))
        return len(string_ids)


PROJECT_DIR = Path(__file__).parent.parent.parent

locales_dir = PROJECT_DIR / "frontend" / "app" / "lang" / "messages"
reg_valid = PROJECT_DIR / "mealie" / "schema" / "_mealie" / "validators.py"


def inject_registration_validation_values():
    all_langs = []
    for match in locales_dir.glob("*.json"):
        lang_string = f'"{match.stem}",'
        all_langs.append(lang_string)

    # sort
    all_langs.sort()

    log.debug(f"injecting locales into user registration validation -> {reg_valid}")
    inject_inline(reg_valid, CodeKeys.nuxt_local_messages, all_langs)


def remove_crowdin_approvals():
    if not API_KEY:
        log.error("CROWDIN_API_KEY is not set, cannot remove Crowdin approvals")
        return

    api = CrowdinApi(None)
    log.info(f"removed Crowdin approvals from {api.remove_all_approvals()} strings")

    # A source file that moves gets a new file in Crowdin, and the old one keeps collecting translations
    # that are never exported; flag those so they can be cleaned up
    with open(BASE / "crowdin.yml") as f:
        sources = [file["source"] for file in yaml.safe_load(f)["files"]]
    for file in api.get_json_files():
        if not any(file["path"].endswith(source) for source in sources):
            log.warning(f"Crowdin file {file['path']} (id {file['id']}) is not in crowdin.yml and is never exported")


def main():
    inject_registration_validation_values()


if __name__ == "__main__":
    main()
