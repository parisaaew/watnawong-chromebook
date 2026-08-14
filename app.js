/**
 * ระบบบันทึกการใช้งาน Chromebook - โรงเรียนวัดนาวง
 * Main Application Script (Admin Security & Cloudflare D1 Integration)
 */

document.addEventListener('DOMContentLoaded', () => {
    const STORAGE_KEY = 'watnawong_chromebook_logs_v15';
    const API_ENDPOINT = '/api/logs';
    const ADMIN_PASSWORD = 'admin121314'; // รหัสผ่านผู้ดูแลระบบตามระบุ
    
    let logsData = [];
    let isAdmin = sessionStorage.getItem('watnawong_admin_session') === 'true';
    let currentImageBase64 = null;
    let subjectChart = null;
    let activityChart = null;

    // --- STEP 1: LIVE DATE ---
    try {
        initLiveDate();
    } catch (e) {
        console.warn('initLiveDate error:', e);
    }

    // --- STEP 2: DEFAULT FORM DATE ---
    try {
        initDefaultDate();
    } catch (e) {
        console.warn('initDefaultDate error:', e);
    }

    // --- STEP 3: ATTACH EVENT LISTENERS ---
    try {
        attachEventListeners();
    } catch (e) {
        console.error('attachEventListeners error:', e);
    }

    // --- STEP 4: FETCH DATA DIRECTLY FROM CLOUDFLARE D1 ---
    try {
        fetchLogsFromDatabase();
    } catch (e) {
        console.error('fetchLogsFromDatabase error:', e);
        renderApp();
    }

    // --- STEP 5: CHARTS ---
    try {
        initCharts();
    } catch (e) {
        console.warn('initCharts error:', e);
    }

    // --- FUNCTIONS ---

    function initLiveDate() {
        const dateSpan = document.getElementById('live-date-str');
        if (!dateSpan) return;
        try {
            const now = new Date();
            const days = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
            const months = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
            
            const dayName = days[now.getDay()];
            const dateNum = now.getDate();
            const monthName = months[now.getMonth()];
            const thaiYear = now.getFullYear() + 543;
            
            dateSpan.textContent = `วัน${dayName}ที่ ${dateNum} ${monthName} พ.ศ. ${thaiYear}`;
        } catch (e) {
            dateSpan.textContent = new Date().toLocaleDateString('th-TH');
        }
    }

    function initDefaultDate() {
        const logDateInput = document.getElementById('log-date');
        if (!logDateInput) return;
        const today = new Date().toISOString().split('T')[0];
        logDateInput.value = today;
    }

    function attachEventListeners() {
        const btnSubmit = document.getElementById('btn-submit');
        const logForm = document.getElementById('chromebook-log-form');
        const activityTypeSelect = document.getElementById('activity-type');
        const groupOtherActivity = document.getElementById('group-other-activity');
        const otherActivityDetailInput = document.getElementById('other-activity-detail');
        const imageUploadInput = document.getElementById('image-upload');
        const imagePreviewContainer = document.getElementById('image-preview-container');
        const imagePreview = document.getElementById('image-preview');
        const btnRemoveImage = document.getElementById('btn-remove-image');
        const searchInput = document.getElementById('search-input');
        const filterSubject = document.getElementById('filter-subject');
        const btnExportCsv = document.getElementById('btn-export-csv');

        // Admin Login Elements
        const btnAdminLoginTrigger = document.getElementById('btn-admin-login-trigger');
        const btnAdminLogout = document.getElementById('btn-admin-logout');
        const btnCloseLoginModal = document.getElementById('btn-close-login-modal');
        const btnCancelAdminLogin = document.getElementById('btn-cancel-admin-login');
        const btnSubmitAdminLogin = document.getElementById('btn-submit-admin-login');
        const adminPasswordInput = document.getElementById('admin-password-input');

        // Admin Edit Elements
        const btnCloseEditModal = document.getElementById('btn-close-edit-modal');
        const btnCancelEdit = document.getElementById('btn-cancel-edit');
        const btnSaveEdit = document.getElementById('btn-save-edit');

        if (btnSubmit) btnSubmit.addEventListener('click', validateAndSaveForm);
        if (logForm) logForm.addEventListener('submit', validateAndSaveForm);

        if (activityTypeSelect) {
            activityTypeSelect.addEventListener('change', (e) => {
                if (groupOtherActivity && otherActivityDetailInput) {
                    if (e.target.value.startsWith('อื่นๆ')) {
                        groupOtherActivity.style.display = 'block';
                    } else {
                        groupOtherActivity.style.display = 'none';
                        otherActivityDetailInput.value = '';
                    }
                }
            });
        }

        if (imageUploadInput) {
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
                        if (imagePreview) imagePreview.src = currentImageBase64;
                        if (imagePreviewContainer) imagePreviewContainer.style.display = 'inline-block';
                    };
                    reader.readAsDataURL(file);
                }
            });
        }

        if (btnRemoveImage) {
            btnRemoveImage.addEventListener('click', () => {
                currentImageBase64 = null;
                if (imageUploadInput) imageUploadInput.value = '';
                if (imagePreviewContainer) imagePreviewContainer.style.display = 'none';
                if (imagePreview) imagePreview.src = '';
            });
        }

        if (searchInput) searchInput.addEventListener('input', renderTable);
        if (filterSubject) filterSubject.addEventListener('change', renderTable);
        if (btnExportCsv) btnExportCsv.addEventListener('click', exportToCSV);

        // Modal Close Events
        const btnCloseModal = document.getElementById('btn-close-modal');
        const btnModalCloseAction = document.getElementById('btn-modal-close-action');
        const detailModal = document.getElementById('detail-modal');

        if (btnCloseModal) btnCloseModal.addEventListener('click', () => closeModal('detail-modal'));
        if (btnModalCloseAction) btnModalCloseAction.addEventListener('click', () => closeModal('detail-modal'));
        if (detailModal) {
            detailModal.addEventListener('click', (e) => {
                if (e.target === detailModal) closeModal('detail-modal');
            });
        }

        // --- ADMIN LOGIN EVENTS ---
        if (btnAdminLoginTrigger) {
            btnAdminLoginTrigger.addEventListener('click', () => {
                const modal = document.getElementById('admin-login-modal');
                const passInput = document.getElementById('admin-password-input');
                const errEl = document.getElementById('admin-login-error');
                if (errEl) errEl.style.display = 'none';
                if (passInput) passInput.value = '';
                if (modal) modal.style.display = 'flex';
            });
        }

        if (btnCloseLoginModal) btnCloseLoginModal.addEventListener('click', () => closeModal('admin-login-modal'));
        if (btnCancelAdminLogin) btnCancelAdminLogin.addEventListener('click', () => closeModal('admin-login-modal'));

        if (btnSubmitAdminLogin) {
            btnSubmitAdminLogin.addEventListener('click', handleAdminLogin);
        }
        if (adminPasswordInput) {
            adminPasswordInput.addEventListener('keyup', (e) => {
                if (e.key === 'Enter') handleAdminLogin();
            });
        }

        if (btnAdminLogout) {
            btnAdminLogout.addEventListener('click', () => {
                isAdmin = false;
                sessionStorage.removeItem('watnawong_admin_session');
                showToast('ออกจากระบบผู้ดูแลระบบเรียบร้อยแล้ว', 'info');
                renderApp();
            });
        }

        // --- ADMIN EDIT LOG EVENTS ---
        if (btnCloseEditModal) btnCloseEditModal.addEventListener('click', () => closeModal('admin-edit-modal'));
        if (btnCancelEdit) btnCancelEdit.addEventListener('click', () => closeModal('admin-edit-modal'));
        if (btnSaveEdit) btnSaveEdit.addEventListener('click', handleSaveEdit);
    }

    function handleAdminLogin() {
        const passInput = document.getElementById('admin-password-input');
        const errEl = document.getElementById('admin-login-error');
        const password = passInput ? passInput.value : '';

        if (password === ADMIN_PASSWORD) {
            isAdmin = true;
            sessionStorage.setItem('watnawong_admin_session', 'true');
            closeModal('admin-login-modal');
            showToast('🎉 เข้าสู่ระบบผู้ดูแลระบบ (Admin) สำเร็จแล้ว!', 'success');
            renderApp();
        } else {
            if (errEl) {
                errEl.textContent = '❌ รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง';
                errEl.style.display = 'block';
            }
        }
    }

    async function fetchLogsFromDatabase() {
        try {
            const res = await fetch(API_ENDPOINT);
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data)) {
                    logsData = data;
                    renderApp();
                    return;
                }
            } else {
                const errData = await res.json();
                if (errData.error === 'DB_BINDING_MISSING') {
                    showToast('⚠️ กรุณาผูก D1 Database ใน Cloudflare Pages Settings -> Functions', 'warning');
                }
            }
        } catch (err) {
            console.warn('API fetch error:', err);
        }

        renderApp();
    }

    async function validateAndSaveForm(e) {
        if (e) e.preventDefault();

        const logDateVal = document.getElementById('log-date')?.value;
        const periodVal = document.getElementById('log-period')?.value;
        const teacherNameVal = document.getElementById('teacher-name')?.value.trim();
        const subjectGroupVal = document.getElementById('subject-group')?.value;
        const gradeLevelVal = document.getElementById('grade-level')?.value;
        const deviceNumberVal = document.getElementById('device-number')?.value.trim();
        const activityTypeVal = document.getElementById('activity-type')?.value;
        const otherActivityVal = document.getElementById('other-activity-detail')?.value.trim();
        const learningOutcomeVal = document.getElementById('learning-outcome')?.value.trim();

        // --- VALIDATION CHECKS ---
        if (!logDateVal) {
            showToast('⚠️ กรุณาเลือก "วันที่ใช้งาน"', 'warning');
            document.getElementById('log-date')?.focus();
            return;
        }
        if (!periodVal) {
            showToast('⚠️ กรุณาเลือก "คาบเรียน/ช่วงเวลา"', 'warning');
            document.getElementById('log-period')?.focus();
            return;
        }
        if (!teacherNameVal) {
            showToast('⚠️ กรุณากรอก "ชื่อ-นามสกุล ครูผู้สอน"', 'warning');
            document.getElementById('teacher-name')?.focus();
            return;
        }
        if (!subjectGroupVal) {
            showToast('⚠️ กรุณาเลือก "กลุ่มสาระการเรียนรู้"', 'warning');
            document.getElementById('subject-group')?.focus();
            return;
        }
        if (!gradeLevelVal) {
            showToast('⚠️ กรุณาเลือก "ระดับชั้นเรียน"', 'warning');
            document.getElementById('grade-level')?.focus();
            return;
        }
        if (!deviceNumberVal) {
            showToast('⚠️ กรุณากรอก "หมายเลขเครื่อง Chromebook"', 'warning');
            document.getElementById('device-number')?.focus();
            return;
        }
        if (!activityTypeVal) {
            showToast('⚠️ กรุณาเลือก "ประเภทกิจกรรมหลัก"', 'warning');
            document.getElementById('activity-type')?.focus();
            return;
        }
        if (activityTypeVal.startsWith('อื่นๆ') && !otherActivityVal) {
            showToast('⚠️ กรุณาระบุกิจกรรมอื่นๆ ในช่องข้อความ', 'warning');
            document.getElementById('other-activity-detail')?.focus();
            return;
        }
        if (!learningOutcomeVal) {
            showToast('⚠️ กรุณากรอก "ผลลัพธ์ที่ได้จากการใช้ Chrome book"', 'warning');
            document.getElementById('learning-outcome')?.focus();
            return;
        }

        let finalActivityType = activityTypeVal;
        if (activityTypeVal.startsWith('อื่นๆ') && otherActivityVal) {
            finalActivityType = `อื่นๆ (${otherActivityVal})`;
        }

        const newLog = {
            id: 'LOG-' + Date.now(),
            date: logDateVal,
            period: periodVal,
            teacherName: teacherNameVal,
            subjectGroup: subjectGroupVal,
            gradeLevel: gradeLevelVal,
            deviceNumber: deviceNumberVal,
            activityType: finalActivityType,
            activityDetail: finalActivityType,
            learningOutcome: learningOutcomeVal,
            image: currentImageBase64,
            createdAt: new Date().toISOString()
        };

        showToast('กำลังบันทึกข้อมูลเข้า Cloudflare D1 Database...', 'info');

        try {
            const res = await fetch(API_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newLog)
            });

            if (res.ok) {
                showToast('💾 บันทึกตรงเข้าฐานข้อมูล Cloudflare D1 สำเร็จแล้ว!', 'success');
                fetchLogsFromDatabase();
            } else {
                const errJson = await res.json();
                if (errJson.error === 'DB_BINDING_MISSING') {
                    showToast('⚠️ กรุณาผูก D1 Database ใน Cloudflare Pages Settings -> Functions', 'warning');
                } else {
                    showToast(`เกิดข้อผิดพลาดจากฐานข้อมูล: ${errJson.error}`, 'warning');
                }
            }
        } catch (err) {
            console.error('API Post Error:', err);
            showToast('ไม่สามารถเชื่อมต่อ Cloudflare D1 Database ได้', 'warning');
        }

        const logForm = document.getElementById('chromebook-log-form');
        const imagePreviewContainer = document.getElementById('image-preview-container');
        const imagePreview = document.getElementById('image-preview');
        const groupOtherActivity = document.getElementById('group-other-activity');

        if (logForm) logForm.reset();
        initDefaultDate();
        currentImageBase64 = null;
        if (imagePreviewContainer) imagePreviewContainer.style.display = 'none';
        if (imagePreview) imagePreview.src = '';
        if (groupOtherActivity) groupOtherActivity.style.display = 'none';
    }

    function renderApp() {
        // Toggle Admin UI Badge & Controls
        const btnAdminLoginTrigger = document.getElementById('btn-admin-login-trigger');
        const adminActiveBadge = document.getElementById('admin-active-badge');
        const adminExportBox = document.getElementById('admin-export-box');

        if (isAdmin) {
            if (btnAdminLoginTrigger) btnAdminLoginTrigger.style.display = 'none';
            if (adminActiveBadge) adminActiveBadge.style.display = 'inline-flex';
            if (adminExportBox) adminExportBox.style.display = 'block';
        } else {
            if (btnAdminLoginTrigger) btnAdminLoginTrigger.style.display = 'inline-flex';
            if (adminActiveBadge) adminActiveBadge.style.display = 'none';
            if (adminExportBox) adminExportBox.style.display = 'none';
        }

        updateStats();
        renderTable();
        updateCharts();
    }

    function updateStats() {
        if (!logsData) return;
        const statTotalRecords = document.getElementById('stat-total-records');
        const statTotalChromebooks = document.getElementById('stat-total-chromebooks');
        const statTopSubject = document.getElementById('stat-top-subject');
        const statTopActivity = document.getElementById('stat-top-activity');

        const totalRecords = logsData.length;
        if (statTotalRecords) statTotalRecords.innerHTML = `${totalRecords} <small>ครั้ง</small>`;

        const deviceSet = new Set();
        logsData.forEach(item => {
            if (item.deviceNumber) deviceSet.add(item.deviceNumber);
        });
        if (statTotalChromebooks) statTotalChromebooks.innerHTML = `${deviceSet.size} <small>รายการระบุ</small>`;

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
        if (statTopSubject) statTopSubject.textContent = topSubject;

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
        if (statTopActivity) statTopActivity.textContent = topActivity;
    }

    function renderTable() {
        const tableBody = document.getElementById('table-body');
        const searchInput = document.getElementById('search-input');
        const filterSubject = document.getElementById('filter-subject');
        const visibleCountEl = document.getElementById('visible-count');
        const totalCountEl = document.getElementById('total-count');

        if (!tableBody) return;

        const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
        const selectedSubject = filterSubject ? filterSubject.value : 'ALL';

        const filtered = logsData.filter(item => {
            const matchesQuery = !query || 
                (item.teacherName && item.teacherName.toLowerCase().includes(query)) ||
                (item.deviceNumber && item.deviceNumber.toLowerCase().includes(query)) ||
                (item.activityType && item.activityType.toLowerCase().includes(query)) ||
                (item.learningOutcome && item.learningOutcome.toLowerCase().includes(query)) ||
                (item.subjectGroup && item.subjectGroup.toLowerCase().includes(query)) ||
                (item.gradeLevel && item.gradeLevel.toLowerCase().includes(query));

            const matchesSubject = selectedSubject === 'ALL' || item.subjectGroup === selectedSubject;

            return matchesQuery && matchesSubject;
        });

        if (visibleCountEl) visibleCountEl.textContent = filtered.length;
        if (totalCountEl) totalCountEl.textContent = logsData.length;

        if (filtered.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center" style="padding: 2.5rem; color: #94a3b8;">
                        <i class="fa-solid fa-folder-open" style="font-size: 2.5rem; margin-bottom: 0.5rem; display: block;"></i>
                        ยังไม่มีประวัติการบันทึกข้อมูลการใช้งาน Chromebook (กรอกฟอร์มด้านบนเพื่อบันทึกข้อมูลใหม่)
                    </td>
                </tr>
            `;
            return;
        }

        tableBody.innerHTML = filtered.map(item => {
            const thaiDate = formatThaiDate(item.date);

            // ปุ่มการจัดการตามสิทธิ์ผู้ใช้งาน
            let actionButtonsHTML = `
                <button class="btn-icon" type="button" onclick="viewDetail('${item.id}')" title="ดูรายละเอียดเต็ม">
                    <i class="fa-solid fa-eye"></i>
                </button>
            `;

            if (isAdmin) {
                actionButtonsHTML += `
                    <button class="btn-icon edit" type="button" onclick="openEditModal('${item.id}')" title="แก้ไขรายการนี้">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="btn-icon danger" type="button" onclick="deleteLogFromDatabase('${item.id}')" title="ลบรายการนี้">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                `;
            }

            return `
                <tr>
                    <td>
                        <strong style="color: var(--primary-blue);">${thaiDate}</strong><br>
                        <small style="color: var(--text-muted);"><i class="fa-regular fa-clock"></i> ${escapeHtml(item.period)}</small>
                    </td>
                    <td>
                        <strong>${escapeHtml(item.teacherName)}</strong><br>
                        <span class="badge badge-blue"><i class="fa-solid fa-book"></i> ${escapeHtml(item.subjectGroup)}</span>
                    </td>
                    <td><span class="badge badge-purple">${escapeHtml(item.gradeLevel)}</span></td>
                    <td>
                        <span class="badge badge-amber" style="font-size: 0.85rem;"><i class="fa-solid fa-laptop"></i> ${escapeHtml(item.deviceNumber)}</span>
                    </td>
                    <td style="max-width: 240px;">
                        <div style="font-weight: 500; font-size: 0.85rem;" title="${escapeHtml(item.activityType)}">
                            ${escapeHtml(item.activityType)}
                        </div>
                    </td>
                    <td style="max-width: 240px;">
                        <div style="font-size: 0.85rem; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;" title="${escapeHtml(item.learningOutcome)}">
                            ${escapeHtml(item.learningOutcome)}
                        </div>
                    </td>
                    <td class="text-center">
                        <div style="display: flex; gap: 0.35rem; justify-content: center;">
                            ${actionButtonsHTML}
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    window.viewDetail = function(id) {
        const item = logsData.find(x => x.id === id);
        if (!item) return;

        const modalBodyContent = document.getElementById('modal-body-content');
        const detailModal = document.getElementById('detail-modal');
        if (!modalBodyContent || !detailModal) return;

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
                <div class="detail-label">เอาไปใช้ทำอะไร (ประเภทกิจกรรมหลัก)</div>
                <div class="detail-value"><strong>${escapeHtml(item.activityType)}</strong></div>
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

    window.openEditModal = function(id) {
        if (!isAdmin) {
            showToast('⚠️ สิทธิ์นี้สำหรับผู้ดูแลระบบเท่านั้น', 'warning');
            return;
        }

        const item = logsData.find(x => x.id === id);
        if (!item) return;

        document.getElementById('edit-log-id').value = item.id;
        document.getElementById('edit-log-date').value = item.date;
        document.getElementById('edit-log-period').value = item.period;
        document.getElementById('edit-teacher-name').value = item.teacherName;
        document.getElementById('edit-subject-group').value = item.subjectGroup;
        document.getElementById('edit-grade-level').value = item.gradeLevel;
        document.getElementById('edit-device-number').value = item.deviceNumber;
        document.getElementById('edit-activity-type').value = item.activityType;
        document.getElementById('edit-learning-outcome').value = item.learningOutcome;

        const modal = document.getElementById('admin-edit-modal');
        if (modal) modal.style.display = 'flex';
    };

    async function handleSaveEdit() {
        if (!isAdmin) {
            showToast('⚠️ สิทธิ์นี้สำหรับผู้ดูแลระบบเท่านั้น', 'warning');
            return;
        }

        const id = document.getElementById('edit-log-id')?.value;
        const date = document.getElementById('edit-log-date')?.value;
        const period = document.getElementById('edit-log-period')?.value;
        const teacherName = document.getElementById('edit-teacher-name')?.value.trim();
        const subjectGroup = document.getElementById('edit-subject-group')?.value;
        const gradeLevel = document.getElementById('edit-grade-level')?.value;
        const deviceNumber = document.getElementById('edit-device-number')?.value.trim();
        const activityType = document.getElementById('edit-activity-type')?.value.trim();
        const learningOutcome = document.getElementById('edit-learning-outcome')?.value.trim();

        if (!date || !period || !teacherName || !subjectGroup || !gradeLevel || !deviceNumber || !activityType || !learningOutcome) {
            showToast('⚠️ กรุณากรอกข้อมูลแก้ไขให้ครบทุกช่อง', 'warning');
            return;
        }

        const updatedRecord = {
            id, date, period, teacherName, subjectGroup, gradeLevel, deviceNumber, activityType, activityDetail: activityType, learningOutcome
        };

        showToast('กำลังบันทึกการแก้ไขเข้า Cloudflare D1...', 'info');

        try {
            const res = await fetch(API_ENDPOINT, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatedRecord)
            });

            if (res.ok) {
                closeModal('admin-edit-modal');
                showToast('💾 แก้ไขข้อมูลใน Cloudflare D1 สำเร็จแล้ว!', 'success');
                fetchLogsFromDatabase();
            } else {
                const errJson = await res.json();
                showToast(`เกิดข้อผิดพลาดในการแก้ไข: ${errJson.error}`, 'warning');
            }
        } catch (err) {
            console.error('Update Error:', err);
            showToast('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เพื่อแก้ไขได้', 'warning');
        }
    }

    window.deleteLogFromDatabase = async function(id) {
        if (!isAdmin) {
            showToast('⚠️ สิทธิ์นี้สำหรับผู้ดูแลระบบเท่านั้น', 'warning');
            return;
        }

        if (confirm('คุณต้องการลบรายการบันทึกนี้ออกจากฐานข้อมูลใช่หรือไม่?')) {
            try {
                const res = await fetch(`${API_ENDPOINT}?id=${id}`, { method: 'DELETE' });
                if (res.ok) {
                    showToast('🗑️ ลบรายการบันทึกออกจาก Cloudflare D1 สำเร็จแล้ว', 'info');
                    fetchLogsFromDatabase();
                }
            } catch (err) {
                console.error('Delete error:', err);
            }
        }
    };

    function closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) modal.style.display = 'none';
    }

    function initCharts() {
        try {
            const canvasSubjects = document.getElementById('chart-subjects');
            const canvasActivities = document.getElementById('chart-activities');

            if (canvasSubjects && typeof Chart !== 'undefined') {
                subjectChart = new Chart(canvasSubjects.getContext('2d'), {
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
            }

            if (canvasActivities && typeof Chart !== 'undefined') {
                activityChart = new Chart(canvasActivities.getContext('2d'), {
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
                        plugins: { legend: { display: false } },
                        scales: {
                            y: { beginAtZero: true, ticks: { stepSize: 1, font: { family: 'Sarabun' } } },
                            x: { ticks: { font: { family: 'Sarabun', size: 10 } } }
                        }
                    }
                });
            }
        } catch (e) {
            console.warn('Charts init failed:', e);
        }
    }

    function updateCharts() {
        if (!subjectChart || !activityChart) return;

        const subjectCounts = {};
        logsData.forEach(item => {
            if (item.subjectGroup) {
                subjectCounts[item.subjectGroup] = (subjectCounts[item.subjectGroup] || 0) + 1;
            }
        });

        subjectChart.data.labels = Object.keys(subjectCounts);
        subjectChart.data.datasets[0].data = Object.values(subjectCounts);
        subjectChart.update();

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
        if (!isAdmin) {
            showToast('⚠️ สิทธิ์นี้สำหรับผู้ดูแลระบบเท่านั้น', 'warning');
            return;
        }

        if (!logsData || logsData.length === 0) {
            showToast('ไม่มีข้อมูลการใช้งานให้ส่งออก', 'warning');
            return;
        }

        const headers = ['วันที่', 'คาบเรียน', 'ชื่อครูผู้สอน', 'กลุ่มสาระฯ', 'ระดับชั้น', 'หมายเลขเครื่อง Chromebook', 'ประเภทกิจกรรม', 'ผลลัพธ์ที่ได้จากการใช้ Chrome book'];
        
        let csvContent = '\uFEFF';
        csvContent += headers.join(',') + '\n';

        logsData.forEach(item => {
            const row = [
                `"${item.date}"`,
                `"${(item.period || '').replace(/"/g, '""')}"`,
                `"${(item.teacherName || '').replace(/"/g, '""')}"`,
                `"${(item.subjectGroup || '').replace(/"/g, '""')}"`,
                `"${(item.gradeLevel || '').replace(/"/g, '""')}"`,
                `"${(item.deviceNumber || '').replace(/"/g, '""')}"`,
                `"${(item.activityType || '').replace(/"/g, '""')}"`,
                `"${(item.learningOutcome || '').replace(/"/g, '""')}"`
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
        if (!container) return;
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
