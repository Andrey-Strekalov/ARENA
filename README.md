# ARENA — финальный проект (ЛР 18)

Спортивный портал: клубы, рейтинги, карточка клуба и профиль.

## Демо

Локальная сборка (публичная ссылка не приложена по решению заказчика):

```bash
cd site
npm install
npm run dev
```

## Экраны

- `#home` — главная;
- `#catalog` — каталог с поиском, фильтром и сортировкой;
- `#team-1` — карточка клуба;
- `#profile` — профиль и избранное.

## Технологии

- Vite + TypeScript (strict);
- Fetch API к локальному JSON;
- localStorage для избранного и профиля;
- CSS-анимации, адаптив 1440 / 600 / 390;
- Lighthouse: Performance 98, Accessibility 100, Best Practices 100, SEO 91.

## Проверки

```bash
npm run typecheck
npm run build
```

Публичный деплой не выполнялся: требуется аккаунт Vercel/Netlify.
