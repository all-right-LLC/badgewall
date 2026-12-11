-- Better Auth 基礎資料表；時間統一用毫秒。
CREATE TABLE "user" (
 id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL COLLATE NOCASE UNIQUE,
 emailVerified INTEGER NOT NULL DEFAULT 0, image TEXT,
 banned INTEGER NOT NULL DEFAULT 0,
 createdAt INTEGER NOT NULL, updatedAt INTEGER NOT NULL
);
CREATE TABLE session (
 id TEXT PRIMARY KEY NOT NULL, expiresAt INTEGER NOT NULL, token TEXT NOT NULL UNIQUE,
 createdAt INTEGER NOT NULL, updatedAt INTEGER NOT NULL, ipAddress TEXT, userAgent TEXT,
 userId TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE
);
CREATE INDEX session_user ON session(userId);
CREATE TABLE account (
 id TEXT PRIMARY KEY NOT NULL, accountId TEXT NOT NULL, providerId TEXT NOT NULL,
 userId TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
 accessToken TEXT, refreshToken TEXT, idToken TEXT, accessTokenExpiresAt INTEGER,
 refreshTokenExpiresAt INTEGER, scope TEXT, password TEXT,
 createdAt INTEGER NOT NULL, updatedAt INTEGER NOT NULL,
 UNIQUE(providerId, accountId)
);
CREATE INDEX account_user ON account(userId);
CREATE TABLE verification (
 id TEXT PRIMARY KEY NOT NULL, identifier TEXT NOT NULL, value TEXT NOT NULL,
 expiresAt INTEGER NOT NULL, createdAt INTEGER NOT NULL, updatedAt INTEGER NOT NULL
);
CREATE INDEX verification_identifier ON verification(identifier);
CREATE TABLE rateLimit (id TEXT PRIMARY KEY NOT NULL, key TEXT NOT NULL UNIQUE, count INTEGER NOT NULL, lastRequest INTEGER NOT NULL);

-- 牆：id 是公開的嵌入 ID
CREATE TABLE wall (
 id TEXT PRIMARY KEY NOT NULL,
 user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
 name TEXT NOT NULL,
 site_url TEXT,
 settings TEXT NOT NULL DEFAULT '{}',
 hidden INTEGER NOT NULL DEFAULT 0,
 created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE INDEX wall_user ON wall(user_id, created_at);

-- 徽章：image（目錄站給的圖片，直接 hotlink）或 shield（我們產生的 SVG）
CREATE TABLE badge (
 id TEXT PRIMARY KEY NOT NULL,
 wall_id TEXT NOT NULL REFERENCES wall(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK (kind IN ('image', 'shield')),
 name TEXT NOT NULL,
 href TEXT,
 img_light TEXT,
 img_dark TEXT,
 width INTEGER,
 height INTEGER,
 rel TEXT,
 shield TEXT,
 position INTEGER NOT NULL,
 visible INTEGER NOT NULL DEFAULT 1,
 health TEXT NOT NULL DEFAULT 'unknown' CHECK (health IN ('unknown', 'ok', 'broken')),
 health_detail TEXT,
 checked_at INTEGER,
 notified_at INTEGER,
 created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE INDEX badge_wall ON badge(wall_id, position);
CREATE INDEX badge_checked ON badge(checked_at);

-- 每面牆每天的嵌入請求數（UTC 日期）
CREATE TABLE wall_daily (
 wall_id TEXT NOT NULL REFERENCES wall(id) ON DELETE CASCADE,
 day TEXT NOT NULL,
 requests INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY (wall_id, day)
);

-- 公開檢舉
CREATE TABLE report (
 id TEXT PRIMARY KEY NOT NULL,
 wall_id TEXT NOT NULL REFERENCES wall(id) ON DELETE CASCADE,
 reason TEXT NOT NULL,
 contact TEXT,
 created_at INTEGER NOT NULL,
 resolved_at INTEGER
);
CREATE INDEX report_open ON report(resolved_at, created_at);
