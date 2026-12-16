# cmux-config

Конфигурация [cmux](https://cmux.dev) и терминальной темы **Golden Hour / Surf Shack** для встроенного Ghostty-рендерера.

## Что внутри

- `cmux/cmux.json` — настройки приложения, вкладки, кнопки панели и шаблоны воркспейсов.
- `cmux/update-limits.py` и `cmux/sidebar.template.js` — генератор кастомного сайдбара с лимитами (`codex`, `agy`) и статусом Git-репозиториев.
- `cmux/open-education.py` — открытие воркспейсов с тегом `education` без дубликатов.
- `cmux/local.example.json` — шаблон локальных настроек (`~/.config/cmux/local.json`), не попадающих в Git.
- `ghostty/config` и `ghostty/shaders/` — цветовая палитра **Golden Hour / Surf Shack** (`#1E1A17` / `#EFE6D8`), шрифт `JetBrainsMono Nerd Font` и опциональный шейдер курсора.

## Установка (1 команда)

### macOS

```bash
git clone https://github.com/fluffystuks/cmux-config.git && cd cmux-config && ./install.sh
```

Скрипт `install.sh`:
1. Сохранит резервные копии текущих файлов (если они уже есть в `~/.config/cmux` и `~/.config/ghostty`).
2. Создаст симлинки из репозитория в `~/.config/cmux/` и `~/.config/ghostty/`.
3. Создаст локальный `~/.config/cmux/local.json` из шаблона (если его ещё нет).
4. Сгенерирует начальный сайдбар `~/.config/cmux/sidebars/limits-workspaces.js`.
5. На macOS установит агент launchd для обновления сайдбара при запуске cmux и каждые 15 минут. Когда cmux закрыт, скрипт завершится без запроса лимитов.
6. Применит настройки, если запущенный cmux доступен через CLI.

Кнопка со стрелкой ↻ в правом верхнем углу карточки «лимиты» запускает этот агент в фоне через приложение «Refresh Limits», которое устанавливает `./install.sh`.

### Windows

Выполните в командной строке (CMD):

```bat
git clone https://github.com/fluffystuks/cmux-config.git && cd cmux-config && install.cmd
```

В существующем клоне достаточно `install.cmd`. Скрипт копирует палитру Golden Hour в пользовательский каталог фрагментов Windows Terminal. После установки откройте Windows Terminal заново и выберите **Golden Hour** в параметрах оформления своего профиля. Права администратора и сборка для установки темы не нужны.

Приложение cmux и его сайдбар доступны на macOS. На Windows этот репозиторий устанавливает цветовую схему для Windows Terminal.

## Локальная настройка (без попадания в Git)

Личные пути и стили проектов вынесены из репозитория:
- Отредактируйте `~/.config/cmux/local.json`, чтобы добавить свои иконки/цвета (`projectStyles`) и дополнительные Git-директории (`extraGitDirs`):

```json
{
  "projectStyles": {
    "my project": ["folder.fill", "#D9A75A"]
  },
  "extraGitDirs": [
    "~/projects/my-project"
  ]
}
```

- Файлы `limits-cache.json`, `local.json` и `sidebars/` добавлены в `.gitignore` и не отслеживаются Git.

## Зависимости

- **cmux** (macOS)
- **Python 3** (для `update-limits.py` и `open-education.py`)
- Опционально: `JetBrainsMono Nerd Font`, `codex`, `agy`
