#!/usr/bin/env bash
set -euo pipefail
[[ $EUID -eq 0 ]] || { echo "Запусти с sudo на OneDash"; exit 2; }
src="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)/demo/bot.py"
svc=expert-demo-bot.service
dst=/opt/expert-demo-bot/bot.py
dir=/etc/systemd/system/expert-demo-bot.service.d
cfg=$dir/50-referrals.conf
[[ "$(systemctl show "$svc" -p User --value)" == expertdemo ]] &&
  systemctl is-active --quiet "$svc" &&
  [[ -f "$dst" && ! -L "$dst" && -f "$src" && ! -e "$cfg" && ! -L "$cfg" ]] ||
  { echo "Ожидаемая рабочая служба не найдена или уже обновлена. Ничего не меняю."; exit 2; }
printf '%s  %s\n' 'b6fd6fef2a9fb32b68870dd6834e8942ee2619b82c31544953e2cec2915b8eb2' "$dst" | sha256sum --status -c ||
  { echo "На сервере другая версия бота. Ничего не меняю."; exit 2; }
/usr/bin/python3 - "$src" <<'PY'
import sys
from pathlib import Path
p=Path(sys.argv[1])
compile(p.read_bytes(),str(p),"exec")
PY
backup=$(mktemp /opt/expert-demo-bot/bot.py.before-referrals.XXXXXXXX)
cp -p -- "$dst" "$backup"
tmp=$dst.new.$$
install -m 0640 -o root -g expertdemo "$src" "$tmp"
mkdir -p "$dir"
rollback(){
  rm -f -- "$tmp" "$cfg"
  cp -p -- "$backup" "$dst"
  systemctl daemon-reload || true
  systemctl restart "$svc" || true
  echo "Обновление не прошло. Прежняя версия восстановлена." >&2
}
trap rollback ERR
(umask 022; set -o noclobber; printf '[Service]\nStateDirectory=expert-demo-bot\nStateDirectoryMode=0700\n' > "$cfg")
mv -f -- "$tmp" "$dst"
systemctl daemon-reload
systemctl restart "$svc"
sleep 3
systemctl is-active --quiet "$svc"
trap - ERR
echo "Служба активна. Проверь в @aaexpert_bot: отправь /start, затем нажми «Открыть витрину» в новом сообщении."

