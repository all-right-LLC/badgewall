-- 新增 html 類徽章（目錄站給的純文字連結或自帶樣式的 HTML，清理後存放）。
-- SQLite 不能改 CHECK，所以重建 badge 表。
PRAGMA defer_foreign_keys = on;
CREATE TABLE badge_new (
 id TEXT PRIMARY KEY NOT NULL,
 wall_id TEXT NOT NULL REFERENCES wall(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK (kind IN ('image', 'shield', 'html')),
 name TEXT NOT NULL,
 href TEXT,
 img_light TEXT,
 img_dark TEXT,
 width INTEGER,
 height INTEGER,
 rel TEXT,
 shield TEXT,
 html TEXT,
 position INTEGER NOT NULL,
 visible INTEGER NOT NULL DEFAULT 1,
 health TEXT NOT NULL DEFAULT 'unknown' CHECK (health IN ('unknown', 'ok', 'broken')),
 health_detail TEXT,
 checked_at INTEGER,
 notified_at INTEGER,
 created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
INSERT INTO badge_new (id, wall_id, kind, name, href, img_light, img_dark, width, height, rel, shield, position, visible, health, health_detail, checked_at, notified_at, created_at, updated_at)
 SELECT id, wall_id, kind, name, href, img_light, img_dark, width, height, rel, shield, position, visible, health, health_detail, checked_at, notified_at, created_at, updated_at FROM badge;
DROP TABLE badge;
ALTER TABLE badge_new RENAME TO badge;
CREATE INDEX badge_wall ON badge(wall_id, position);
CREATE INDEX badge_checked ON badge(checked_at);
