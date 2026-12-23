# Telegram Mini App: шахматы и шашки

Готово: шахматы, русские шашки и дурак на двоих, покер до 4 игроков (онлайн, бот, на одном экране), звуки, правила, /health, /start.
Магазин тем за монеты хранится в localStorage.
Профиль и рейтинг: без Supabase хранятся в памяти сервера.

## Supabase
1. Создайте проект на supabase.com.
2. SQL Editor: выполните schema.sql.
3. Render, Environment: SUPABASE_URL (Project URL) и SUPABASE_SERVICE_KEY (secret / service_role). Ключ никому не показывайте.

## Termux
    pkg install git unzip openssh
    termux-setup-storage
    unzip ~/storage/downloads/game-hub.zip && cd game-hub
    ssh-keygen -t ed25519
    cat ~/.ssh/id_ed25519.pub   # добавьте в GitHub: Settings → SSH keys
    git init -b main && git add . && git commit -m init
    git remote add origin git@github.com:ЛОГИН/РЕПОЗИТОРИЙ.git
    git push -u origin main

## Деплой
1. @BotFather: /newbot, сохраните токен и username.
2. Render: New → Blueprint → ваш репозиторий. Укажите BOT_TOKEN и WEBAPP_URL (после шага 3).
3. Vercel: Import, Root Directory = client. Переменные VITE_SOCKET_URL (адрес Render) и VITE_BOT_USERNAME. После изменения переменных сделайте Redeploy.
4. @BotFather: /mybots → Bot Settings → Configure Mini App, укажите адрес Vercel.
5. Чтобы Render не засыпал, настройте пингер на /health каждые 10 минут.

Комнаты хранятся в памяти и пропадают при перезапуске сервера.
