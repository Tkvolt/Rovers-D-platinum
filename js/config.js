/*
 * Rovers of Solar System — настройки: Supabase (аккаунты, docs/account.md, раздел 7) и ключ NASA для «Фото дня».
 *
 * Вставьте сюда значения из Supabase → Project Settings → API:
 *   supabaseUrl     — Project URL, вида https://<проект>.supabase.co
 *   supabaseAnonKey — публичный ключ anon (publishable). Его можно хранить в коде сайта:
 *                     данные защищают правила Row Level Security в базе (supabase/schema.sql).
 *
 * НИКОГДА не вставляйте сюда ключ service_role (secret) и не добавляйте его в репозиторий.
 *
 * Пока стоят заглушки, вход на сайте отключён («Вход ещё не настроен»), всё работает в localStorage.
 */
window.ROS_CONFIG = {
  supabaseUrl: 'https://jojwdgihhpellxowqisb.supabase.co',
  supabaseAnonKey: 'sb_publishable_KwZTQ-j2-oc3AmqiS3vHpQ_UCOoWwi5',
  // Ключ NASA API. Сейчас не используется: «Фото дня» (js/apod.js) с 20.12.2026 берёт открытую ленту без ключа. Бесплатно: https://api.nasa.gov → Sign up.
  // Он публичный, его можно хранить в коде. Пока пусто — работает общий DEMO_KEY с маленьким лимитом.
  nasaApiKey: 'RbCTnWfgKn7B8TtMpN8Htd6FmtJMfMdJgwdDq6BJ',
  // Статистика посещений Cloudflare Web Analytics (docs/PUBLISH.md, «Публичный запуск»). Токен публичный:
  // 32 знака из строки data-cf-beacon. Пока пусто — счётчик не подключается.
  analyticsToken: ''
};
