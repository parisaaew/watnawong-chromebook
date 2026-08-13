-- ==========================================================
-- Cloudflare D1 Database Schema - โรงเรียนวัดนาวง
-- Table: chromebook_logs
-- ==========================================================

CREATE TABLE IF NOT EXISTS chromebook_logs (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    period TEXT NOT NULL,
    teacher_name TEXT NOT NULL,
    subject_group TEXT NOT NULL,
    grade_level TEXT NOT NULL,
    device_number TEXT NOT NULL,
    activity_type TEXT NOT NULL,
    activity_detail TEXT NOT NULL,
    learning_outcome TEXT NOT NULL,
    image TEXT,
    created_at TEXT NOT NULL
);

-- Index for fast queries
CREATE INDEX IF NOT EXISTS idx_logs_date ON chromebook_logs(date);
CREATE INDEX IF NOT EXISTS idx_logs_teacher ON chromebook_logs(teacher_name);
CREATE INDEX IF NOT EXISTS idx_logs_subject ON chromebook_logs(subject_group);
