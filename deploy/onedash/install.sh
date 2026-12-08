#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
case "${1:-}" in
  developer) name=expert-developer-bot; acct=expertdev; dir=developer; py=developer.py; asset=konstantin.jpg; var=EXPERT_DEVELOPER_BOT_TOKEN ;;
  demo) name=expert-demo-bot; acct=expertdemo; dir=demo; py=bot.py; asset=expert-presentation.pdf; var=EXPERT_DEMO_BOT_TOKEN ;;
  *) printf 'Использование: sudo bash install.sh developer|demo\n' >&2; exit 2 ;;
esac
[[ $EUID -eq 0 ]] || { echo 'Запусти с sudo'; exit 2; }
command -v systemctl >/dev/null && test -x /usr/bin/python3 || { echo 'Нужны systemd и Python 3'; exit 2; }
home=/opt/$name
envfile=/etc/$name.env
unit=/etc/systemd/system/$name.service
for target in "$unit" "$envfile" "$home"; do
  [[ ! -e "$target" && ! -L "$target" ]] || { echo "Уже существует $target. Ничего не меняю."; exit 2; }
done
if [[ "$dir" == developer && ! -f "$dir/$asset" ]]; then
  /usr/bin/python3 - "$dir/$asset" <<'PYASSET'
import hashlib,sys,urllib.request
from pathlib import Path
url='https://kosmos-digital-portfolio.vercel.app/konstantin.jpg'
with urllib.request.urlopen(url,timeout=12) as res:
    data=res.read(1000001)
if hashlib.sha256(data).hexdigest()!='f3ed788f40f5ae00474151f3cd4a074c24464a228db203c8bd6b4bc7f3f4bc8c':
    raise SystemExit('Фото отличается от проверенного; возьми konstantin.jpg из архива, токен пока не вводи.')
Path(sys.argv[1]).write_bytes(data)
PYASSET
fi
printf 'Если у этого бота уже работает /start или есть другая служба, не устанавливай второй экземпляр.\n'
read -r -p 'Это новый экземпляр, других обработчиков нет? Напечатай yes: ' answer
[[ "$answer" == yes ]] || exit 2
read -r -s -p 'Вставь токен этого бота и нажми Enter (на экране он не появится): ' token
echo
[[ "$token" =~ ^[0-9]+:[A-Za-z0-9_-]+$ ]] || { echo 'Неверный формат токена'; exit 2; }
if ! printf '%s\n' "$token" | /usr/bin/python3 -c '
import sys
sys.path.insert(0,sys.argv[1])
mod=__import__(sys.argv[2])
token=sys.stdin.readline().strip()
try:
    me=mod.api_call(token,"getMe")
    if me.get("username","").lower()!=mod.USERNAME:raise SystemExit("Токен от другого бота. Ничего не изменено.")
    if mod.api_call(token,"getWebhookInfo").get("url"):raise SystemExit("Уже настроен webhook. Ничего не изменено.")
except mod.TelegramError as error:
    raise SystemExit(f"Сервер не прошёл проверку Telegram API: {error}. Ничего не изменено.") from None
' "$dir" "${py%.py}"; then unset token;exit 2;fi
if ! id "$acct" >/dev/null 2>&1; then useradd --system --user-group --no-create-home --shell /usr/sbin/nologin "$acct";fi
install -d -m 0750 -o root -g "$acct" "$home"
install -m 0640 -o root -g "$acct" "$dir/$py" "$dir/$asset" "$home/"
(umask 077; set -o noclobber; printf '%s=%s\n' "$var" "$token" > "$envfile")
unset token
cat > "$unit" <<EOF
[Unit]
Description=$name
Wants=network-online.target
After=network-online.target

[Service]
Type=simple
User=$acct
Group=$acct
WorkingDirectory=$home
EnvironmentFile=$envfile
ExecStart=/usr/bin/python3 -B $home/$py
Restart=on-failure
RestartSec=10
RestartPreventExitStatus=1
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
UMask=0077

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable --now "$name.service"
sleep 2
systemctl is-enabled "$name.service"
systemctl is-active "$name.service"
printf 'Проверь /start в Telegram. Если он не отвечает, журнал: sudo journalctl -u %s.service -n 25 --no-pager\n' "$name"
