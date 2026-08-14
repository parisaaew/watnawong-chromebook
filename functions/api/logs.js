/**
 * Cloudflare Pages Function: /api/logs
 * โรงเรียนวัดนาวง - บันทึก ดึงข้อมูล แก้ไข และลบจาก Cloudflare D1 Database โดยตรง
 */

export async function onRequestGet(context) {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Content-Type': 'application/json; charset=utf-8'
    };

    if (!context.env || !context.env.DB) {
        return new Response(JSON.stringify({ 
            error: 'DB_BINDING_MISSING',
            message: 'ยังไม่ได้ผูกฐานข้อมูล D1 ใน Cloudflare Pages Settings -> Functions -> D1 Database Bindings (ชื่อ variable: DB)' 
        }), { status: 500, headers: corsHeaders });
    }

    try {
        const { results } = await context.env.DB.prepare(
            "SELECT id, date, period, teacher_name AS teacherName, subject_group AS subjectGroup, grade_level AS gradeLevel, device_number AS deviceNumber, activity_type AS activityType, activity_detail AS activityDetail, learning_outcome AS learningOutcome, image, created_at AS createdAt FROM chromebook_logs ORDER BY date DESC, created_at DESC"
        ).all();

        return new Response(JSON.stringify(results || []), { headers: corsHeaders });
    } catch (error) {
        return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: corsHeaders });
    }
}

export async function onRequestPost(context) {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Content-Type': 'application/json; charset=utf-8'
    };

    if (!context.env || !context.env.DB) {
        return new Response(JSON.stringify({ 
            error: 'DB_BINDING_MISSING',
            message: 'ยังไม่ได้ผูกฐานข้อมูล D1 ใน Cloudflare Pages Settings -> Functions -> D1 Database Bindings (ชื่อ variable: DB)' 
        }), { status: 500, headers: corsHeaders });
    }

    try {
        const body = await context.request.json();
        const { id, date, period, teacherName, subjectGroup, gradeLevel, deviceNumber, activityType, activityDetail, learningOutcome, image, createdAt } = body;

        await context.env.DB.prepare(
            `INSERT INTO chromebook_logs (id, date, period, teacher_name, subject_group, grade_level, device_number, activity_type, activity_detail, learning_outcome, image, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
            id, date, period, teacherName, subjectGroup, gradeLevel, deviceNumber, activityType, activityDetail || activityType, learningOutcome, image || null, createdAt || new Date().toISOString()
        ).run();

        return new Response(JSON.stringify({ success: true, id }), { status: 201, headers: corsHeaders });
    } catch (error) {
        return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: corsHeaders });
    }
}

export async function onRequestPut(context) {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Content-Type': 'application/json; charset=utf-8'
    };

    if (!context.env || !context.env.DB) {
        return new Response(JSON.stringify({ 
            error: 'DB_BINDING_MISSING',
            message: 'ยังไม่ได้ผูกฐานข้อมูล D1 ใน Cloudflare Pages Settings -> Functions' 
        }), { status: 500, headers: corsHeaders });
    }

    try {
        const body = await context.request.json();
        const { id, date, period, teacherName, subjectGroup, gradeLevel, deviceNumber, activityType, activityDetail, learningOutcome, image } = body;

        await context.env.DB.prepare(
            `UPDATE chromebook_logs 
             SET date = ?, period = ?, teacher_name = ?, subject_group = ?, grade_level = ?, device_number = ?, activity_type = ?, activity_detail = ?, learning_outcome = ?, image = ?
             WHERE id = ?`
        ).bind(
            date, period, teacherName, subjectGroup, gradeLevel, deviceNumber, activityType, activityDetail || activityType, learningOutcome, image || null, id
        ).run();

        return new Response(JSON.stringify({ success: true, id }), { status: 200, headers: corsHeaders });
    } catch (error) {
        return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: corsHeaders });
    }
}

export async function onRequestDelete(context) {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Content-Type': 'application/json; charset=utf-8'
    };

    if (!context.env || !context.env.DB) {
        return new Response(JSON.stringify({ error: 'DB_BINDING_MISSING' }), { status: 500, headers: corsHeaders });
    }

    try {
        const url = new URL(context.request.url);
        const id = url.searchParams.get('id');

        if (id) {
            await context.env.DB.prepare("DELETE FROM chromebook_logs WHERE id = ?").bind(id).run();
        }

        return new Response(JSON.stringify({ success: true, id }), { headers: corsHeaders });
    } catch (error) {
        return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: corsHeaders });
    }
}

export async function onRequestOptions() {
    return new Response(null, {
        headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type'
        }
    });
}
