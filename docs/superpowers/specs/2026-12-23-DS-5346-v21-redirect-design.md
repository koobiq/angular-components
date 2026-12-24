# DS-5346 — Редирект vNN.koobiq.io на koobiq.io для актуальной версии

## Intent

Ссылки вида `v<major>.koobiq.io` должны работать всегда: пока версия актуальна, домен временно
редиректит на `koobiq.io`; после выхода нового мажора домен начинает отдавать архивные доки этой версии.

## Goals

- `v21.koobiq.io` отвечает `302` на `https://koobiq.io/<тот же путь>`.
- Редирект не требует отдельной сборки доков и деплоится из `docs-stable.yml`.
- При переходе на 22-ю версию процесс из release guide объясняет, как перенести редирект на `v22` и
  отдать `v21` под архивные доки.

## Non-goals

- Не менять `versions.json` и version picker.
- Не деплоить полные доки на `v21.koobiq.io` параллельно с `koobiq.io`.

## Anti-goals

- Постоянный `301`: после выхода 22-й браузер закеширует его и ссылки из Фигмы перестанут вести на
  архивную 21-ю.
- Захватывать статику раньше редиректа: все пути должны уходить на `koobiq.io`.

## Approaches

1. Деплоить полные доки на `vNN` параллельно с `koobiq.io` — дублирует сборку и сайты, поисковики
   видят две копии.
2. Редирект `vNN` → `koobiq.io` на отдельном Firebase Hosting target — выбран; один конфиг, без
   дублирования контента.

## Design

- В `firebase.json` добавляется target `v21` с единственным правилом:
  `^/(?P<path>.*)$` → `https://koobiq.io/:path`, тип `302`.
- В `.firebaserc` target `v21` привязывается к сайту `koobiq-v21`. DNS `v21.koobiq.io` уже указывает
  на `koobiq-v21.web.app`; сайт и домен проверяются в Firebase перед первым деплоем.
- `docs-stable.yml` после деплоя `stable` деплоит `v21` тем же действием Firebase (ручной запуск
  `workflow_dispatch` закрывает первичный деплой и правки редиректа).
- При новом мажоре ветка предыдущей версии забирает `vNN` под полные доки, а `main` переводит
  редирект на новый мажор.
- `tools/firebase-hosting.spec.ts` проверяет редирект для корня, страниц, `.md` и `llms.txt`, а также
  привязку target в `.firebaserc`; `tools/generate-sitemap.spec.ts` — наличие деплоя `v21` в workflow.

## Verification

- `npx vitest run tools/firebase-hosting.spec.ts tools/generate-sitemap.spec.ts`
- `yarn run check-spec-types`, eslint, prettier, cspell по изменённым файлам.
- После деплоя: `curl -sSI https://v21.koobiq.io/en/components/alert/overview` → `302` и
  `Location: https://koobiq.io/en/components/alert/overview`.
