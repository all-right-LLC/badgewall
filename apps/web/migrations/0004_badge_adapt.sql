-- 圖片徽章只有一種配色時，另一種模式怎麼顯示：none 照原樣、invert-dark 深色模式反轉、invert-light 淺色模式反轉
ALTER TABLE badge ADD COLUMN adapt TEXT NOT NULL DEFAULT 'none' CHECK (adapt IN ('none', 'invert-dark', 'invert-light'));
