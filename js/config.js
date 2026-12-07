/*
 * Rovers of Solar System — настройки подключения к Supabase (аккаунты, docs/account.md, раздел 7).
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
  supabaseAnonKey: 'sb_publishable_KwZTQ-j2-oc3AmqiS3vHpQ_UCOoWwi5'
};
