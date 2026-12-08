"""Private-chat welcome and PDF delivery for @aaexpert_bot."""
import json
import logging
import os
from pathlib import Path
import re
import secrets
import sqlite3
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
from uuid import uuid4

USERNAME = "aaexpert_bot"
PRESENTATION = "https://kosmos2602.github.io/constructor-expert-demo/expert-presentation.html"
PDF = Path(__file__).with_name("expert-presentation.pdf")
DEMO_URL = "https://kosmos2602.github.io/constructor-expert-demo/"
WELCOME = (
    "Привет! Меня зовут Константин Емельяненко. "
    "Я разработчик «Конструктора Эксперт».\n\n"
    "Ты в демо. Нажми «Открыть витрину», выбери свою профессию "
    "и попробуй записаться как клиент. Все записи здесь тестовые.\n\n"
    "В «О приложении» покажу, как витрина помогает с записью, базой "
    "клиентов и напоминаниями. Если нужен файл, отправь /pdf."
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

def open_referrals(path):
    db = sqlite3.connect(path)
    db.executescript("""
        CREATE TABLE IF NOT EXISTS visitors (
            id INTEGER PRIMARY KEY,
            code TEXT UNIQUE,
            inviter INTEGER REFERENCES visitors(id),
            seen_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
    """)
    db.execute("PRAGMA foreign_keys=ON")
    return db

def register_visit(db, user, payload):
    if not db:
        return False
    inviter = None
    if re.fullmatch(r"r_[A-Za-z0-9_-]{16}", payload):
        row = db.execute("SELECT id FROM visitors WHERE code=?", (payload[2:],)).fetchone()
        if row and row[0] != user:
            inviter = row[0]
    with db:
        row = db.execute("INSERT OR IGNORE INTO visitors(id,inviter) VALUES(?,?)", (user,inviter))
        return row.rowcount == 1 and inviter is not None

def personal_link(db, user):
    register_visit(db,user,"")
    with db:
        db.execute("UPDATE visitors SET code=? WHERE id=? AND code IS NULL", (secrets.token_urlsafe(12),user))
        code = db.execute("SELECT code FROM visitors WHERE id=?", (user,)).fetchone()[0]
    return f"https://t.me/{USERNAME}?start=r_{code}"

def handle(api, update, db=None):
    msg = update.get("message") or {}
    chat = msg.get("chat") or {}
    if chat.get("type") != "private":
        return
    command = (msg.get("text") or "").split(maxsplit=1)
    if command and command[0].lower() in {"/pdf", f"/pdf@{USERNAME}"}:
        api("sendDocument", {"chat_id": chat["id"]}, document=PDF)
        return
    if not command:
        return
    verb = command[0].lower()
    payload = command[1].strip() if len(command) == 2 else ""
    if verb not in {"/start", f"/start@{USERNAME}", "/invite", f"/invite@{USERNAME}"}:
        return
    user = (msg.get("from") or {}).get("id")
    db = db if isinstance(user,int) and user == chat.get("id") else None
    if verb.startswith("/invite") or payload == "invite":
        if db is None:
            api("sendMessage", {"chat_id":chat["id"], "text":"Приглашения пока не подключены."})
            return
        link = personal_link(db,user)
        count = db.execute("SELECT COUNT(*) FROM visitors WHERE inviter=?", (user,)).fetchone()[0]
        from urllib.parse import urlencode
        share = "https://t.me/share/url?" + urlencode({"url":link,"text":"Смотри, бесплатное демо приложения для экспертов"})
        api("sendMessage", {"chat_id":chat["id"], "text":
            f"Твоя ссылка для друзей:\n{link}\n\n"
            f"Новых друзей, которые нажали «Старт» по ссылке: {count}. "
            "Пока учитываются только приглашения, выплаты не включены.",
            "link_preview_options":{"is_disabled":True},
            "reply_markup":{"inline_keyboard":[[{"text":"Поделиться в Telegram","url":share}]]}})
        return
    credited = register_visit(db,user,payload) if db is not None else False
    api("sendMessage", {
        "chat_id": chat["id"], "text": WELCOME + ("\n\nТы открыл демо по приглашению." if credited else ""),
        "reply_markup": {"inline_keyboard": [
            [{"text": "Открыть витрину", "web_app": {"url": DEMO_URL + ("?referrals=on" if db is not None else "")}}],
            [{"text": "О приложении", "url": PRESENTATION}],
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
    state_dir = os.environ.get("STATE_DIRECTORY")
    db = open_referrals(Path(state_dir) / "referrals.sqlite") if state_dir else None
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
                    handle(api, update, db)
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

