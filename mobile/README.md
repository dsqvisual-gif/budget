# KOIIIELEK — мобильное приложение (Expo / React Native)

Нативное приложение для iOS и Android в дизайне сайта. Работает с тем же проектом Firebase,
что и сайт https://dsqvisual-gif.github.io/budget/ — один аккаунт и одни данные везде.

## Что уже есть
Вход (почта, без регистрации), обзор, операции, добавление/изменение операций и переводов
(в т.ч. между валютами и с комиссией), рассрочки (график, оплата, «уже плачу»), счета, настройки,
удаление аккаунта, синхронизация с сайтом, светлая и тёмная тема.

## Дальше
Категории, цели, долги, отчёты, вход через Google (нативный), перетаскивание счёта на категорию.

## Проверка
Каждый push в `mobile/` запускает GitHub Actions «Mobile check»: TypeScript, web-сборка,
скриншоты экранов (ветка `mobile-shots`) и тестовый Android APK (артефакт `koiiielek-test-apk`
на странице запуска в Actions).

## Публикация в Google Play и App Store (EAS)
1. Создайте бесплатный аккаунт на https://expo.dev.
2. На компьютере: `npm i -g eas-cli`, затем в папке `mobile`: `eas login`, `eas init`.
3. Android: `eas build -p android --profile production` → файл .aab для Google Play
   (аккаунт разработчика Google Play — разовый платёж $25).
4. iOS: `eas build -p ios --profile production`, затем `eas submit -p ios`
   (нужен Apple Developer Program — $99 в год). Mac не нужен, сборка идёт в облаке Expo.
