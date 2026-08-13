# ข้อมูลฐานข้อมูล Cloudflare D1 (โรงเรียนวัดนาวง)

ระบบเชื่อมต่อกับฐานข้อมูล Cloudflare D1 ที่ท่านได้สร้างขึ้นเรียบร้อยแล้ว:

- **ชื่อฐานข้อมูล (Database Name)**: `watnawong_chromebook_db`
- **Database ID**: `c2d345b3-8fbd-4ed7-b583-88076f2eb093`
- **Account ID**: `7f621ca96e672309382a715ea1c8e6f1`
- **ลิงก์หน้าแดชบอร์ด**: [dash.cloudflare.com/.../watnawong_chromebook_db](https://dash.cloudflare.com/7f621ca96e672309382a715ea1c8e6f1/workers/d1/databases/c2d345b3-8fbd-4ed7-b583-88076f2eb093/metrics)

---

## 📌 ขั้นตอนสร้างตารางข้อมูลใน Console (ทำเพียง 1 นาที)

1. คลิกเปิดลิงก์ฐานข้อมูล Cloudflare D1 ของท่าน: [watnawong_chromebook_db](https://dash.cloudflare.com/7f621ca96e672309382a715ea1c8e6f1/workers/d1/databases/c2d345b3-8fbd-4ed7-b583-88076f2eb093/metrics)
2. คลิกเลือกแท็บ **Console** ด้านบน
3. คัดลอกคำสั่ง SQL ด้านล่างนี้ไปวางแล้วกด **Execute**:

```sql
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
```

---

## 🚀 ขั้นตอนผูกฐานข้อมูลกับ Cloudflare Pages

1. ใน Cloudflare Dashboard ไปที่เมนู **Workers & Pages** ➡️ เลือกแท็บ **Pages**
2. อัปโหลดโฟลเดอร์นี้ขึ้นไปตั้งชื่อ `watnawong-chromebook`
3. ไปที่ **Settings** ➡️ **Functions** ➡️ ตรงหัวข้อ **D1 Database Bindings** กด **Add binding**
   - **Variable name**: พิมพ์ `DB`
   - **D1 Database**: เลือก `watnawong_chromebook_db` (`c2d345b3-8fbd-4ed7-b583-88076f2eb093`)
   - กด **Save**
