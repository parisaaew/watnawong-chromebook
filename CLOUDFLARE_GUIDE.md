# คู่มือการขึ้นระบบด้วย Cloudflare Pages + D1 Database (บันทึกเข้าคลาวด์โดยตรง)

ด้วยวิธีนี้ เว็บไซต์และฐานข้อมูล Cloudflare D1 จะอยู่รวมกันในโครงการเดียว **ครูผู้สอนเข้าใช้งานลิงก์เว็บและบันทึกข้อมูลเข้า Cloudflare D1 ได้ทันทีโดยไม่ต้องตั้งค่าหรือกรอก URL ใดๆ เพิ่มเติม**

---

## 📁 โครงสร้างไฟล์ในระบบ

- [functions/api/logs.js](file:///d:/โรงเรียนวัดนาวง/ระบบงาน/บันทึกการใช้งาน%20chrome%20book%20โรงเรียนวัดนาวง/functions/api/logs.js) - Cloudflare Pages Function (API บันทึกข้อมูลตรงลง D1 Database)
- [schema.sql](file:///d:/โรงเรียนวัดนาวง/ระบบงาน/บันทึกการใช้งาน%20chrome%20book%20โรงเรียนวัดนาวง/schema.sql) - ไฟล์คำสั่ง SQL สร้างตาราง `chromebook_logs`
- [index.html](file:///d:/โรงเรียนวัดนาวง/ระบบงาน/บันทึกการใช้งาน%20chrome%20book%20โรงเรียนวัดนาวง/index.html) - หน้าเว็บแอปพลิเคชันหลัก
- [style.css](file:///d:/โรงเรียนวัดนาวง/ระบบงาน/บันทึกการใช้งาน%20chrome%20book%20โรงเรียนวัดนาวง/style.css) - สไตล์หน้าเว็บ
- [app.js](file:///d:/โรงเรียนวัดนาวง/ระบบงาน/บันทึกการใช้งาน%20chrome%20book%20โรงเรียนวัดนาวง/app.js) - ควบคุมตรรกะการบันทึกเข้า Cloudflare D1

---

## 🚀 ขั้นตอนการขึ้นระบบบน Cloudflare Pages (ทำครั้งเดียวผ่านแดชบอร์ด)

### ขั้นตอนที่ 1: สร้างฐานข้อมูล D1
1. เข้าสู่ระบบ [dash.cloudflare.com](https://dash.cloudflare.com)
2. ไปที่เมนู **Workers & Pages** ➡️ เลือก **D1 Database** ➡️ กด **Create Database**
3. ตั้งชื่อฐานข้อมูล: `watnawong_chromebook_db` แล้วกด **Create**
4. คลิกเข้าไปที่ชื่อฐานข้อมูล `watnawong_chromebook_db` ➡️ เลือกแท็บ **Console**
5. คัดลอกโค้ด SQL จากไฟล์ [schema.sql](file:///d:/โรงเรียนวัดนาวง/ระบบงาน/บันทึกการใช้งาน%20chrome%20book%20โรงเรียนวัดนาวง/schema.sql) ไปวางแล้วกด **Execute**

### ขั้นตอนที่ 2: อัปโหลดและขึ้นเว็บผ่าน Cloudflare Pages
1. ไปที่เมนู **Workers & Pages** ➡️ กดปุ่ม **Create Application** ➡️ เลือกแท็บ **Pages**
2. เลือก **Upload assets** (อัปโหลดไฟล์โฟลเดอร์โครงการนี้) หรือเชื่อมต่อกับ GitHub/GitLab Repository
3. ตั้งชื่อโครงการ เช่น `watnawong-chromebook` แล้วกด **Deploy**

### ขั้นตอนที่ 3: เชื่อมต่อฐานข้อมูล D1 กับเว็บ Cloudflare Pages
1. ในหน้าโครงการ Cloudflare Pages ที่เพิ่งสร้าง ไปที่แท็บ **Settings** ➡️ เลือกหัวข้อ **Functions**
2. เลื่อนลงมาที่ **D1 Database Bindings** ➡️ กดปุ่ม **Add binding**
   - **Variable name**: พิมพ์ `DB` *(ต้องเป็นอักษรตัวใหญ่)*
   - **D1 Database**: เลือก `watnawong_chromebook_db`
   - กด **Save**
3. **เสร็จสมบูรณ์!** ครูผู้สอนสามารถเข้าใช้งานลิงก์เว็บ เช่น `https://watnawong-chromebook.pages.dev` และกดบันทึกข้อมูลเข้า Cloudflare D1 Database โดยตรงทันที!
