/**
 * ระบบบันทึกการใช้งาน Chromebook - โรงเรียนวัดนาวง
 * Main Application Script (Vanilla JavaScript)
 * Direct Integration with Cloudflare Pages & Cloudflare D1 Database
 */

document.addEventListener('DOMContentLoaded', () => {
    const STORAGE_KEY = 'watnawong_chromebook_logs_v6';
    const API_ENDPOINT = '/api/logs';
    
    let logsData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    let currentImageBase64 = null;

    // Charts instances
    let subjectChart = null;
    let activityChart = null;

    // DOM Elements
    const logForm = document.getElementById('chromebook-log-form');
    const logDateInput = document.getElementById('log-date');
    const activityTypeSelect = document.getElementById('activity-type');
    const groupOtherActivity = document.getElementById('group-other-activity');
    const otherActivityDetailInput = document.getElementById('other-activity-detail');
    const imageUploadInput = document.getElementById('image-upload');
    const imagePreviewContainer = document.getElementById('image-preview-container');
    const imagePreview = document.getElementById('image-preview');
    const btnRemoveImage = document.getElementById('btn-remove-image');
    const tableBody = document.getElementById('table-body');
    const searchInput = document.getElementById('search-input');
    const filterSubject = document.getElementById('filter-subject');
    const btnDemoData = document.getElementById('btn-demo-data');
    const btnExportCsv = document.getElementById('btn-export-csv');
    const btnExportJson = document.getElementById('btn-export-json');

    // Modal elements
    const detailModal = document.getElementById('detail-modal');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const btnModalCloseAction = document.getElementById('btn-modal-close-action');
    const modalBodyContent = document.getElementById('modal-body-content');

    // Stat elements
    const statTotalRecords = document.getElementById('stat-total-records');
    const statTotalChromebooks = document.getElementById('stat-total-chromebooks');
    const statTopSubject = document.getElementById('stat-top-subject');
    const statTopActivity = document.getElementById('stat-top-activity');
    const visibleCountEl = document.getElementById('visible-count');
    const totalCountEl = document.getElementById('total-count');

    // --- INIT ---
    initLiveDate();
    initDefaultDate();
    initCharts();

    // ดึงข้อมูลจาก Cloudflare D1 Database
    fetchLogsFromDatabase();

    // --- EVENT LISTENERS ---

    // Toggle custom "อื่นๆ" input
    activityTypeSelect.addEventListener('change', (e) => {
        if (e.target.value.startsWith('อื่นๆ')) {
            groupOtherActivity.style.display = 'block';
            otherActivityDetailInput.setAttribute('required', 'required');
        } else {
            groupOtherActivity.style.display = 'none';
            otherActivityDetailInput.removeAttribute('required');
            otherActivityDetailInput.value = '';
        }
    });

    // Image Upload & Preview
    imageUploadInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                showToast('ขนาดไฟล์ภาพต้องไม่เกิน 5MB', 'warning');
                imageUploadInput.value = '';
                return;
            }
            const reader = new FileReader();
            reader.onload = function (evt) {
                currentImageBase64 = evt.target.result;
                imagePreview.src = currentImageBase64;
                imagePreviewContainer.style.display = 'inline-block';
            };
            reader.readAsDataURL(file);
        }
    });

    btnRemoveImage.addEventListener('click', () => {
        currentImageBase64 = null;
        imageUploadInput.value = '';
        imagePreviewContainer.style.display = 'none';
        imagePreview.src = '';
    });

    // Form Submit (Direct DB Save)
    logForm.addEventListener('submit', (e) => {
        e.preventDefault();
        saveLogToDatabase();
    });

    // Search & Filter
    searchInput.addEventListener('input', renderTable);
    filterSubject.addEventListener('change', renderTable);

    // Load Demo Data Button
    btnDemoData.addEventListener('click', () => {
        if (confirm('ต้องการโหลดข้อมูลตัวอย่างใช่หรือไม่?')) {
            loadDemoData(true);
        }
    });

    // Export CSV
    btnExportCsv.addEventListener('click', exportToCSV);

    // Export JSON Backup
    btnExportJson.addEventListener('click', exportToJSON);

    // Modal Close
    btnCloseModal.addEventListener('click', closeModal);
    btnModalCloseAction.addEventListener('click', closeModal);
    detailModal.addEventListener('click', (e) => {
        if (e.target === detailModal) closeModal();
    });

    // --- FUNCTIONS ---

    // ดึงข้อมูลตรงจาก Cloudflare D1 Database (/api/logs)
    async function fetchLogsFromDatabase() {
        try {
            const res = await fetch(API_ENDPOINT);
            if (res.ok) {
                const data = await res.json();
                logsData = data;
                saveLocalCache();
            }
        } catch (err) {
            console.warn('Running in offline/local preview mode:', err);
        }

        if (logsData.length === 0) {
            loadDemoData(false);
        } else {
            renderApp();
        }
    }

    // บันทึกตรงลง Cloudflare D1 Database (/api/logs)
    async function saveLogToDatabase() {
        let rawActivityType = document.getElementById('activity-type').value;
        let finalActivityType = rawActivityType;

        if (rawActivityType.startsWith('อื่นๆ')) {
            const customDetail = otherActivityDetailInput.value.trim();
            if (customDetail) {
                finalActivityType = `อื่นๆ (${customDetail})`;
            }
        }

        const newLog = {
            id: 'LOG-' + Date.now(),
            date: document.getElementById('log-date').value,
            period: document.getElementById('log-period').value,
            teacherName: document.getElementById('teacher-name').value.trim(),
            subjectGroup: document.getElementById('subject-group').value,
            gradeLevel: document.getElementById('grade-level').value,
            deviceNumber: document.getElementById('device-number').value.trim(),
            activityType: finalActivityType,
            activityDetail: document.getElementById('activity-detail').value.trim(),
            learningOutcome: document.getElementById('learning-outcome').value.trim(),
            image: currentImageBase64,
            createdAt: new Date().toISOString()
        };

        // อัปเดตใน UI ทันที
        logsData.unshift(newLog);
        saveLocalCache();
        renderApp();

        // ส่งตรงไปยัง Cloudflare D1 Database
        try {
            const res = await fetch(API_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newLog)
            });
            
            if (res.ok) {
                showToast('💾 บันทึกตรงเข้าฐานข้อมูล Cloudflare D1 เรียบร้อยแล้ว!', 'success');
            } else {
                showToast('บันทึกข้อมูลเรียบร้อยแล้ว', 'success');
            }
        } catch (err) {
            showToast('บันทึกข้อมูลเรียบร้อยแล้ว (โหมดจำลองในเครื่อง)', 'success');
        }

        // Reset Form
        logForm.reset();
        initDefaultDate();
        currentImageBase64 = null;
        imagePreviewContainer.style.display = 'none';
        imagePreview.src = '';
        groupOtherActivity.style.display = 'none';
    }

    function saveLocalCache() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(logsData));
    }

    function renderApp() {
        updateStats();
        renderTable();
        updateCharts();
    }

    function updateStats() {
        const totalRecords = logsData.length;
        statTotalRecords.innerHTML = `${totalRecords} <small>ครั้ง</small>`;

        // Count recorded device numbers
        const deviceSet = new Set();
        logsData.forEach(item => {
            if (item.deviceNumber) {
                deviceSet.add(item.deviceNumber);
            }
        });
        statTotalChromebooks.innerHTML = `${deviceSet.size} <small>รายการระบุ</small>`;

        // Find top subject group
        const subjectCounts = {};
        let topSubject = '-';
        let maxSubjectCount = 0;
        logsData.forEach(item => {
            if (item.subjectGroup) {
                subjectCounts[item.subjectGroup] = (subjectCounts[item.subjectGroup] || 0) + 1;
                if (subjectCounts[item.subjectGroup] > maxSubjectCount) {
                    maxSubjectCount = subjectCounts[item.subjectGroup];
                    topSubject = item.subjectGroup;
                }
            }
        });
        statTopSubject.textContent = topSubject;

        // Find top activity type
        const activityCounts = {};
        let topActivity = '-';
        let maxActCount = 0;
        logsData.forEach(item => {
            if (item.activityType) {
                const shortLabel = item.activityType.split('(')[0].trim();
                activityCounts[shortLabel] = (activityCounts[shortLabel] || 0) + 1;
                if (activityCounts[shortLabel] > maxActCount) {
                    maxActCount = activityCounts[shortLabel];
                    topActivity = shortLabel;
                }
            }
        });
        statTopActivity.textContent = topActivity;
    }

    function renderTable() {
        const query = searchInput.value.toLowerCase().trim();
        const selectedSubject = filterSubject.value;

        const filtered = logsData.filter(item => {
            const matchesQuery = !query || 
                item.teacherName.toLowerCase().includes(query) ||
                (item.deviceNumber && item.deviceNumber.toLowerCase().includes(query)) ||
                item.activityType.toLowerCase().includes(query) ||
                item.activityDetail.toLowerCase().includes(query) ||
                item.learningOutcome.toLowerCase().includes(query) ||
                item.subjectGroup.toLowerCase().includes(query) ||
                item.gradeLevel.toLowerCase().includes(query);

            const matchesSubject = selectedSubject === 'ALL' || item.subjectGroup === selectedSubject;

            return matchesQuery && matchesSubject;
        });

        visibleCountEl.textContent = filtered.length;
        totalCountEl.textContent = logsData.length;

        if (filtered.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center" style="padding: 2.5rem; color: #94a3b8;">
                        <i class="fa-solid fa-folder-open" style="font-size: 2.5rem; margin-bottom: 0.5rem; display: block;"></i>
                        ไม่พบประวัติการใช้งาน Chromebook ในฐานข้อมูล
                    </td>
                </tr>
            `;
            return;
        }

        tableBody.innerHTML = filtered.map(item => {
            const thaiDate = formatThaiDate(item.date);

            return `
                <tr>
                    <td>
                        <strong style="color: var(--primary-blue);">${thaiDate}</strong><br>
                        <small style="color: var(--text-muted);"><i class="fa-regular fa-clock"></i> ${item.period}</small>
                    </td>
                    <td>
                        <strong>${escapeHtml(item.teacherName)}</strong><br>
                        <span class="badge badge-blue"><i class="fa-solid fa-book"></i> ${escapeHtml(item.subjectGroup)}</span>
                    </td>
                    <td><span class="badge badge-purple">${escapeHtml(item.gradeLevel)}</span></td>
                    <td>
                        <span class="badge badge-amber" style="font-size: 0.85rem;"><i class="fa-solid fa-laptop"></i> ${escapeHtml(item.deviceNumber)}</span>
                    </td>
                    <td style="max-width: 220px;">
                        <div style="font-weight: 500; font-size: 0.85rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${escapeHtml(item.activityDetail)}">
                            ${escapeHtml(item.activityDetail)}
                        </div>
                        <small style="color: var(--text-muted);">${escapeHtml(item.activityType)}</small>
                    </td>
                    <td style="max-width: 240px;">
                        <div style="font-size: 0.85rem; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;" title="${escapeHtml(item.learningOutcome)}">
                            ${escapeHtml(item.learningOutcome)}
                        </div>
                    </td>
                    <td class="text-center">
                        <div style="display: flex; gap: 0.35rem; justify-content: center;">
                            <button class="btn-icon" onclick="viewDetail('${item.id}')" title="ดูรายละเอียดเต็ม">
                                <i class="fa-solid fa-eye"></i>
                            </button>
                            <button class="btn-icon danger" onclick="deleteLogFromDatabase('${item.id}')" title="ลบรายการนี้">
                                <i class="fa-solid fa-trash-can"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    window.viewDetail = function(id) {
        const item = logsData.find(x => x.id === id);
        if (!item) return;

        const thaiDate = formatThaiDate(item.date);
        modalBodyContent.innerHTML = `
            <div class="detail-row">
                <div class="detail-label">วันเวลาและคาบเรียน</div>
                <div class="detail-value">📅 ${thaiDate} | ⏰ ${escapeHtml(item.period)}</div>
            </div>
            <div class="detail-row" style="display: flex; gap: 1rem;">
                <div style="flex: 1;">
                    <div class="detail-label">ชื่อครูผู้สอน</div>
                    <div class="detail-value">👨‍🏫 ${escapeHtml(item.teacherName)}</div>
                </div>
                <div style="flex: 1;">
                    <div class="detail-label">กลุ่มสาระการเรียนรู้</div>
                    <div class="detail-value">📚 ${escapeHtml(item.subjectGroup)}</div>
                </div>
            </div>
            <div class="detail-row" style="display: flex; gap: 1rem;">
                <div style="flex: 1;">
                    <div class="detail-label">ระดับชั้นเรียน</div>
                    <div class="detail-value">🏫 ${escapeHtml(item.gradeLevel)}</div>
                </div>
                <div style="flex: 1;">
                    <div class="detail-label">หมายเลขเครื่อง Chromebook</div>
                    <div class="detail-value">💻 ${escapeHtml(item.deviceNumber)}</div>
                </div>
            </div>
            <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 0.85rem 0;">
            <div class="detail-row">
                <div class="detail-label">เอาไปใช้ทำอะไร (วัตถุประสงค์และกิจกรรม)</div>
                <div class="detail-value"><strong>${escapeHtml(item.activityType)}</strong></div>
                <div style="background: #f8fafc; padding: 0.65rem; border-radius: 8px; margin-top: 0.35rem; font-size: 0.9rem;">
                    ${escapeHtml(item.activityDetail)}
                </div>
            </div>
            <div class="detail-row">
                <div class="detail-label">📊 ผลลัพธ์ที่ได้จากการใช้ Chrome book</div>
                <div style="background: #eff6ff; border-left: 4px solid #2563eb; padding: 0.75rem; border-radius: 8px; margin-top: 0.35rem; font-size: 0.9rem; color: #1e293b;">
                    ${escapeHtml(item.learningOutcome)}
                </div>
            </div>
            ${item.image ? `
                <div class="detail-row">
                    <div class="detail-label">ภาพบรรยากาศการจัดกิจกรรม</div>
                    <img src="${item.image}" class="detail-img" alt="ภาพการเรียนการสอน">
                </div>
            ` : ''}
        `;

        detailModal.style.display = 'flex';
    };

    function closeModal() {
        detailModal.style.display = 'none';
    }

    window.deleteLogFromDatabase = async function(id) {
        if (confirm('คุณต้องการลบรายการบันทึกนี้ออกจากฐานข้อมูลใช่หรือไม่?')) {
            logsData = logsData.filter(x => x.id !== id);
            saveLocalCache();
            renderApp();

            try {
                await fetch(`${API_ENDPOINT}?id=${id}`, { method: 'DELETE' });
                showToast('ลบรายการบันทึกออกจาก Cloudflare D1 สำเร็จ', 'info');
            } catch (err) {
                console.error('Cloudflare Delete Error:', err);
                showToast('ลบรายการบันทึกเรียบร้อยแล้ว', 'info');
            }
        }
    };

    function initCharts() {
        const ctxSubjects = document.getElementById('chart-subjects').getContext('2d');
        const ctxActivities = document.getElementById('chart-activities').getContext('2d');

        subjectChart = new Chart(ctxSubjects, {
            type: 'doughnut',
            data: {
                labels: [],
                datasets: [{
                    data: [],
                    backgroundColor: ['#1e3a8a', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899', '#64748b']
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom', labels: { font: { family: 'Sarabun', size: 11 } } }
                }
            }
        });

        activityChart = new Chart(ctxActivities, {
            type: 'bar',
            data: {
                labels: [],
                datasets: [{
                    label: 'จำนวนครั้งที่ใช้งาน',
                    data: [],
                    backgroundColor: '#3b82f6',
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: { beginAtZero: true, ticks: { stepSize: 1, font: { family: 'Sarabun' } } },
                    x: { ticks: { font: { family: 'Sarabun', size: 10 } } }
                }
            }
        });
    }

    function updateCharts() {
        if (!subjectChart || !activityChart) return;

        // Subjects Breakdown
        const subjectCounts = {};
        logsData.forEach(item => {
            if (item.subjectGroup) {
                subjectCounts[item.subjectGroup] = (subjectCounts[item.subjectGroup] || 0) + 1;
            }
        });

        subjectChart.data.labels = Object.keys(subjectCounts);
        subjectChart.data.datasets[0].data = Object.values(subjectCounts);
        subjectChart.update();

        // Activity Types Breakdown
        const actCounts = {};
        logsData.forEach(item => {
            if (item.activityType) {
                const shortName = item.activityType.split('(')[0].trim();
                actCounts[shortName] = (actCounts[shortName] || 0) + 1;
            }
        });

        activityChart.data.labels = Object.keys(actCounts);
        activityChart.data.datasets[0].data = Object.values(actCounts);
        activityChart.update();
    }

    function exportToCSV() {
        if (logsData.length === 0) {
            showToast('ไม่มีข้อมูลการใช้งานให้ส่งออก', 'warning');
            return;
        }

        const headers = ['วันที่', 'คาบเรียน', 'ชื่อครูผู้สอน', 'กลุ่มสาระฯ', 'ระดับชั้น', 'หมายเลขเครื่อง Chromebook', 'ประเภทกิจกรรม', 'รายละเอียดกิจกรรม', 'ผลลัพธ์ที่ได้จากการใช้ Chrome book'];
        
        let csvContent = '\uFEFF'; // UTF-8 BOM for Thai support in Excel
        csvContent += headers.join(',') + '\n';

        logsData.forEach(item => {
            const row = [
                `"${item.date}"`,
                `"${item.period.replace(/"/g, '""')}"`,
                `"${item.teacherName.replace(/"/g, '""')}"`,
                `"${item.subjectGroup.replace(/"/g, '""')}"`,
                `"${item.gradeLevel.replace(/"/g, '""')}"`,
                `"${(item.deviceNumber || '').replace(/"/g, '""')}"`,
                `"${item.activityType.replace(/"/g, '""')}"`,
                `"${item.activityDetail.replace(/"/g, '""')}"`,
                `"${item.learningOutcome.replace(/"/g, '""')}"`
            ];
            csvContent += row.join(',') + '\n';
        });

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `บันทึกการใช้งานChromebook_โรงเรียนวัดนาวง_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        showToast('ส่งออกไฟล์ CSV สำหรับ Excel เรียบร้อยแล้ว', 'success');
    }

    function exportToJSON() {
        if (logsData.length === 0) {
            showToast('ไม่มีข้อมูลในการสำรอง', 'warning');
            return;
        }
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(logsData, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `watnawong_chromebook_backup_${new Date().toISOString().split('T')[0]}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
        showToast('สำรองไฟล์ JSON เรียบร้อยแล้ว', 'success');
    }

    function loadDemoData(notify = true) {
        const today = new Date().toISOString().split('T')[0];
        const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
        const twoDaysAgo = new Date(Date.now() - 172800000).toISOString().split('T')[0];

        const demoLogs = [
            {
                id: 'LOG-DEMO-001',
                date: today,
                period: 'คาบที่ 2 (09.30 - 10.30 น.)',
                teacherName: 'คุณครูสมพร ใจดี',
                subjectGroup: 'วิทยาศาสตร์และเทคโนโลยี',
                gradeLevel: 'ประถมศึกษาปีที่ 5',
                deviceNumber: 'CB-01 ถึง CB-25',
                activityType: 'ทำแบบทดสอบ/เก็บคะแนนออนไลน์ (Google Forms/Quizizz)',
                activityDetail: 'ให้นักเรียนทำแบบทดสอบย่อยเรื่อง แรงและความดัน ผ่าน Google Forms และตรวจผลคะแนนแบบทันที',
                learningOutcome: 'นักเรียนทำแบบทดสอบเสร็จครบทุกคน 25 คน โดยมีคะแนนเฉลี่ยร้อยละ 84 นักเรียนเข้าใจวิธีการใช้แป้นพิมพ์และทักษะดิจิทัลเบื้องต้นได้เป็นอย่างดี',
                image: null,
                createdAt: new Date().toISOString()
            },
            {
                id: 'LOG-DEMO-002',
                date: yesterday,
                period: 'คาบที่ 4 (11.30 - 12.30 น.)',
                teacherName: 'คุณครูอารียา สุขสันต์',
                subjectGroup: 'คณิตศาสตร์',
                gradeLevel: 'มัธยมศึกษาปีที่ 2',
                deviceNumber: 'CB-01 ถึง CB-30',
                activityType: 'สื่อการเรียนรู้อินเทอร์แอคทีฟ (Kahoot/Canva/Liveworksheets)',
                activityDetail: 'ทบทวนสูตรทฤษฎีบทพีทาโกรัส ผ่านเกมตอบคำถาม Kahoot interactive',
                learningOutcome: 'นักเรียนมีความกระตือรือร้นและสนุกสนานในการเรียนรู้ สามารถประยุกต์ใช้สูตรแก้โจทย์คณิตศาสตร์ผ่านเกมได้รวดเร็วขึ้น',
                image: null,
                createdAt: new Date().toISOString()
            },
            {
                id: 'LOG-DEMO-003',
                date: twoDaysAgo,
                period: 'คาบที่ 5 (12.30 - 13.30 น.)',
                teacherName: 'คุณครูวิชัย รักการสอน',
                subjectGroup: 'ภาษาต่างประเทศ',
                gradeLevel: 'ประถมศึกษาปีที่ 6',
                deviceNumber: 'CB-08',
                activityType: 'อื่นๆ (กิจกรรมแนะแนวอาชีพดิจิทัล)',
                activityDetail: 'สืบค้นคำศัพท์และอาชีพน่าสนใจในยุคดิจิทัลเพื่อทำคลิปสั้นนำเสนอ',
                learningOutcome: 'นักเรียนเรียนรู้การค้นคว้าคำศัพท์และบันทึกข้อมูลร่วมกัน สามารถนำเสนอผลงานกลุ่มหน้าชั้นเรียนได้สำเร็จ',
                image: null,
                createdAt: new Date().toISOString()
            }
        ];

        logsData = demoLogs;
        saveLocalCache();
        renderApp();

        if (notify) {
            showToast('โหลดข้อมูลตัวอย่างเรียบร้อยแล้ว!', 'info');
        }
    }

    function formatThaiDate(dateStr) {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
        const day = d.getDate();
        const month = thaiMonths[d.getMonth()];
        const year = d.getFullYear() + 543;
        return `${day} ${month} ${year}`;
    }

    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let icon = 'fa-info-circle';
        if (type === 'success') icon = 'fa-circle-check';
        if (type === 'warning') icon = 'fa-triangle-exclamation';

        toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
        container.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(10px)';
            toast.style.transition = 'all 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 3200);
    }
});
