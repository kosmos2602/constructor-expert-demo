import json
import logging
import os
from pathlib import Path
import re
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
from uuid import uuid4

USERNAME = "razrabotka_aibot"
PHOTO = Path(__file__).with_name("konstantin.jpg")
PORTFOLIO = "https://kosmos-digital-portfolio.vercel.app/"
CONTACT = "https://t.me/kosmos26"
WELCOME = (
    "Привет! Меня зовут Константин Емельяненко. "
    "Я разрабатываю приложения, ИИ-агентов, сайты и ботов.\n\n"
    "Помогаю автоматизировать рутину: запись клиентов, ответы на вопросы и напоминания.\n\n"
    "Ниже — мои работы. А если у тебя уже есть задача, напиши, что сейчас отнимает больше всего времени. Обсудим, что можно упростить."
)

class TelegramError(Exception):
    def __init__(self, method, code=0, retry_after=0):
        self.code = code
        self.retry_after = retry_after
        super().__init__(f"{method}: Telegram code {code}")

def api_call(token, method, payload=None, *, photo=None):
    if photo is None:
        data = json.dumps(payload or {}, ensure_ascii=False).encode()
        mime = "application/json"
    else:
        boundary = uuid4().hex
        mime = f"multipart/form-data; boundary={boundary}"
        chunks = []
        for field, value in payload.items():
            value = json.dumps(value, ensure_ascii=False) if isinstance(value,dict) else str(value)
            chunks.append((f'--{boundary}\r\nContent-Disposition: form-data; name="{field}"\r\n\r\n{value}\r\n').encode())
        file_header = (f'--{boundary}\r\nContent-Disposition: form-data; name="photo"; '
                       f'filename="konstantin.jpg"\r\nContent-Type: image/jpeg\r\n\r\n').encode()
        data = b''.join(chunks) + file_header + photo.read_bytes() + f"\r\n--{boundary}--\r\n".encode()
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
    msg = update.get("message") or {}
    chat = msg.get("chat") or {}
    command = (msg.get("text") or "").split(maxsplit=1)
    if chat.get("type") != "private" or not command or command[0].lower() not in {"/start",f"/start@{USERNAME}"}:
        return
    api("sendPhoto", {"chat_id":chat["id"], "caption":WELCOME,
        "reply_markup":{"inline_keyboard":[
            [{"text":"Посмотреть портфолио","url":PORTFOLIO}],
            [{"text":"Обсудить задачу","url":CONTACT}]
        ]}}, photo=PHOTO)

def main():
    token = os.environ.get("EXPERT_DEVELOPER_BOT_TOKEN", "").strip()
    if not re.fullmatch(r"[0-9]+:[A-Za-z0-9_-]+", token):
        raise SystemExit("Set EXPERT_DEVELOPER_BOT_TOKEN on this host; never commit it.")
    if not PHOTO.is_file() or PHOTO.stat().st_size == 0:
        raise SystemExit("Portrait photo is missing.")
    def api(method, payload=None, **kwargs):
        return api_call(token, method, payload, **kwargs)
    try:
        if api("getMe").get("username", "").lower() != USERNAME:
            raise SystemExit("This token is not for @Razrabotka_AIbot; no changes made.")
        if api("getWebhookInfo").get("url"):
            raise SystemExit("An existing webhook is configured; no changes made.")
    except TelegramError as err:
        raise SystemExit(str(err)) from None
    offset = None
    logging.info("Started welcome handler for @%s", USERNAME)
    while True:
        params = {"timeout": 25, "allowed_updates": ["message"]}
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
