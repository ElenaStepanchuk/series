# Деплой на GitHub Pages

Конфіг уже є в `.github/workflows/deploy.yml`. Кожен pull request і кожен пуш у `main` проходять тести, лінтер і збірку. Пуш у `main` ще й публікує сайт на GitHub Pages.

## Ключ TMDB: прочитай перед деплоєм

Сайт статичний. Ключ `VITE_TMDB_API_KEY` потрапляє в публічний JavaScript, і його бачить кожен відвідувач.

- Без ключа сайт працює, але без трейлерів. Опис українською перекладає браузер.
- Якщо додаєш ключ, заведи окремий для цього сайту.
- Ключ не клади в репозиторій. `.env` і `.env.*` вже в `.gitignore`.

## Кроки

1. Переглянь зміни й закоміть їх.
2. Злий гілку `feature4` у `main` (через pull request на GitHub).
3. Відкрий репозиторій на GitHub → Settings → Pages.
4. У полі Source вибери «GitHub Actions».
5. Якщо потрібен трейлер: Settings → Secrets and variables → Actions → New repository secret.
6. Назви секрет `VITE_TMDB_API_KEY` і встав свій ключ TMDB.
7. Запуш `main` на GitHub. Якщо злила pull request, це вже зроблено.
8. Відкрий вкладку Actions і дочекайся зелених завдань `check` і `deploy`.
9. Адреса сайту: `https://<користувач>.github.io/<репозиторій>/`. Вона також у завданні `deploy`.

Пізніші деплої: будь-який пуш або злиття в `main`. Можна запустити вручну: Actions → CI and Pages → Run workflow.

## Якщо щось не працює

- Завдання `deploy` не стартує: перевір крок 4 (Source = GitHub Actions).
- Сайт порожній: відкрий консоль браузера й перевір, що шляхи `./assets/...` завантажуються. Збірка робиться з `--base=./`.
- `check` падає: запусти локально `npm test`, `npm run lint`, `npm run build` по одній.
