-- 站台設定（單列 JSON），由管理員在控制台調整；沒有這列時用程式裡的預設值
CREATE TABLE site_settings (
 id INTEGER PRIMARY KEY CHECK (id = 1),
 data TEXT NOT NULL,
 updated_at INTEGER NOT NULL
);
