/**
 * Cloudflare Worker API Backend for Cloudflare D1 Database
 * โรงเรียนวัดนาวง - ระบบบันทึกการใช้งาน Chromebook
 */

export default {
    async fetch(request, env) {
        // Handle CORS Preflight Options
        const corsHeaders = {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
            'Content-Type': 'application/json; charset=utf-8'
        };

        if (request.method === 'OPTIONS') {
            return new Response(null, { headers: corsHeaders });
        }

        const url = new URL(request.url);
        const path = url.pathname;

        try {
            // GET /api/logs -> Fetch all logs
            if (request.method === 'GET' && path === '/api/logs') {
                const { results } = await env.DB.prepare(
                    "SELECT id, date, period, teacher_name AS teacherName, subject_group AS subjectGroup, grade_level AS gradeLevel, device_number AS deviceNumber, activity_type AS activityType, activity_detail AS activityDetail, learning_outcome AS learningOutcome, image, created_at AS createdAt FROM chromebook_logs ORDER BY date DESC, created_at DESC"
                ).all();

                return new Response(JSON.stringify(results), { headers: corsHeaders });
            }

            // POST /api/logs -> Create new log
            if (request.method === 'POST' && path === '/api/logs') {
                const body = await request.json();
                const { id, date, period, teacherName, subjectGroup, gradeLevel, deviceNumber, activityType, activityDetail, learningOutcome, image, createdAt } = body;

                if (!id || !teacherName || !activityDetail) {
                    return new Response(JSON.stringify({ error: 'Missing required fields' }), { status: 400, headers: corsHeaders });
                }

                await env.DB.prepare(
                    `INSERT INTO chromebook_logs (id, date, period, teacher_name, subject_group, grade_level, device_number, activity_type, activity_detail, learning_outcome, image, created_at)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
                ).bind(
                    id, date, period, teacherName, subjectGroup, gradeLevel, deviceNumber, activityType, activityDetail, learningOutcome, image || null, createdAt || new Date().toISOString()
                ).run();

                return new Response(JSON.stringify({ success: true, id }), { status: 201, headers: corsHeaders });
            }

            // DELETE /api/logs/:id -> Delete log
            if (request.method === 'DELETE' && path.startsWith('/api/logs/')) {
                const logId = path.replace('/api/logs/', '');
                await env.DB.prepare("DELETE FROM chromebook_logs WHERE id = ?").bind(logId).run();

                return new Response(JSON.stringify({ success: true, id: logId }), { headers: corsHeaders });
            }

            return new Response(JSON.stringify({ error: 'Endpoint Not Found' }), { status: 404, headers: corsHeaders });

        } catch (error) {
            return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: corsHeaders });
        }
    }
};
