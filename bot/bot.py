"""Private-chat welcome and PDF delivery for @aaexpert_bot."""
import json
import logging
import os
from pathlib import Path
import re
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
from uuid import uuid4

USERNAME = "aaexpert_bot"
PRESENTATION = "https://kosmos2602.github.io/constructor-expert-demo/expert-presentation.html"
PDF = Path(__file__).with_name("expert-presentation.pdf")
WELCOME = (
    "Привет! Это демо приложения «Конструктор Эксперт».\n\n"
    "Хочешь попробовать? Нажми «Открыть витрину» в меню, выбери профессию "
    "и попробуй записаться как клиент. Все записи здесь тестовые.\n\n"
    "А ниже можно посмотреть, чем приложение полезно эксперту."
)

class TelegramError(Exception):
    def __init__(self, method, code=0, retry_after=0):
        self.code = code
        self.retry_after = retry_after
        super().__init__(f"{method}: Telegram code {code}")

def api_call(token, method, payload=None, *, document=None):
    if document is None:
        data = json.dumps(payload or {}, ensure_ascii=False).encode()
        mime = "application/json"
    else:
        boundary = uuid4().hex
        mime = f"multipart/form-data; boundary={boundary}"
        data = (
            f'--{boundary}\r\nContent-Disposition: form-data; name="chat_id"\r\n\r\n'
            f'{int(payload["chat_id"])}\r\n'
            f'--{boundary}\r\nContent-Disposition: form-data; name="document"; '
            f'filename="expert-presentation.pdf"\r\nContent-Type: application/pdf\r\n\r\n'
        ).encode() + document.read_bytes() + f"\r\n--{boundary}--\r\n".encode()
    req = Request(f"https://api.telegram.org/bot{token}/{method}", data=data,
                  headers={"Content-Type": mime}, method="POST")
    try:
        with urlopen(req, timeout=40) as response:
            result = json.load(response)
    except HTTPError as err:
        try:
            delay = int(json.load(err).get("parameters", {}).get("retry_after", 0))
        except (ValueError, TypeError):
            delay = 0
        raise TelegramError(method, err.code, delay) from None
    except (URLError, TimeoutError, ValueError):
        raise TelegramError(method) from None
    if not result.get("ok"):
        raise TelegramError(method, result.get("error_code", 0))
    return result["result"]

def handle(api, update):
    callback = update.get("callback_query")
    if callback:
        msg = callback.get("message") or {}
        chat = msg.get("chat") or {}
        api("answerCallbackQuery", {"callback_query_id": callback["id"]})
        if (callback.get("data") == "expert_pdf" and chat.get("type") == "private"
                and chat.get("id") == callback.get("from", {}).get("id")):
            api("sendDocument", {"chat_id": chat["id"]}, document=PDF)
        return
    msg = update.get("message") or {}
    chat = msg.get("chat") or {}
    if chat.get("type") != "private":
        return
    command = (msg.get("text") or "").split(maxsplit=1)
    if not command or command[0].lower() not in {"/start", f"/start@{USERNAME}"}:
        return
    api("sendMessage", {
        "chat_id": chat["id"], "text": WELCOME,
        "reply_markup": {"inline_keyboard": [
            [{"text": "О приложении", "url": PRESENTATION}],
            [{"text": "PDF-версия", "callback_data": "expert_pdf"}],
        ]},
    })

def main():
    token = os.environ.get("EXPERT_DEMO_BOT_TOKEN", "").strip()
    if not re.fullmatch(r"[0-9]+:[A-Za-z0-9_-]+", token):
        raise SystemExit("Set EXPERT_DEMO_BOT_TOKEN on this host; never commit it.")
    if not PDF.is_file() or PDF.stat().st_size == 0:
        raise SystemExit("Presentation PDF is missing.")
    def api(method, payload=None, **kwargs):
        return api_call(token, method, payload, **kwargs)
    try:
        if api("getMe").get("username", "").lower() != USERNAME:
            raise SystemExit("This token is not for @aaexpert_bot; no changes made.")
        if api("getWebhookInfo").get("url"):
            raise SystemExit("An existing webhook is configured; no changes made.")
    except TelegramError as err:
        raise SystemExit(str(err)) from None
    offset = None
    logging.info("Started welcome handler for @%s", USERNAME)
    while True:
        params = {"timeout": 25, "allowed_updates": ["message", "callback_query"]}
        if offset is not None:
            params["offset"] = offset
        try:
            updates = api("getUpdates", params)
            for update in updates:
                try:
                    handle(api, update)
                except TelegramError as err:
                    if err.code not in (400, 403):
                        raise
                    logging.warning("A response could not be delivered: %s", err)
                offset = update["update_id"] + 1
        except TelegramError as err:
            if err.code == 409:
                raise SystemExit("Another instance or webhook is active; stopping.") from None
            if err.code == 401:
                raise SystemExit("Bot token rejected; stopping.") from None
            logging.warning("Telegram unavailable: %s", err)
            time.sleep(max(5, err.retry_after))

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    main()
