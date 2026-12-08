# Приветствие @aaexpert_bot

Отдельный обработчик Telegram для демонстрационной витрины. Не меняет рабочий SmartCoach, не меняет кнопку меню и не хранит данные клиентов. Работает на Python 3, без сторонних пакетов.

- На `/start` в личном чате отправляет приветствие и две кнопки.
- «О приложении» открывает HTML-мини-презентацию.
- «PDF-версия» отправляет прилагаемый PDF как документ.

## Проверка и запуск

Локальные проверки без токена и без доступа к Telegram: `python3 -m unittest -v`.

На Linux/VPS создать отдельного системного пользователя `expertdemo` и разместить эту папку в `/opt/expert-demo-bot`, с кодом и PDF, доступными на чтение этому пользователю. Создать файл `/etc/expert-demo-bot.env` от root с правами 600 и записать в нём переменную `EXPERT_DEMO_BOT_TOKEN` с токеном именно @aaexpert_bot. Токен не вводить в чат или Git.

Скопировать `expert-demo-bot.service` в `/etc/systemd/system/`, затем выполнить `sudo systemctl daemon-reload` и `sudo systemctl enable --now expert-demo-bot.service`. Для этого серверу нужен доступ к api.telegram.org. Не запускать одновременно с другим обработчиком этого же токена. Если у бота уже настроен webhook, программа остановится и его не тронет.

После запуска открыть @aaexpert_bot, отправить `/start`, нажать обе кнопки и проверить, что «Открыть витрину» по-прежнему в меню. Если ответа нет: `sudo systemctl status expert-demo-bot.service` и `sudo journalctl -u expert-demo-bot.service -n 25 --no-pager`.
