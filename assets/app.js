
/**
 * Minimal LMS for GitHub Pages
 * - Edit REPO_URL to your repo to enable Discussions/Issue links
 */
const REPO_URL = "https://github.com/YOUR-USERNAME/YOUR-REPO"; // <-- CHANGE THIS

const LMS = (() => {
  const state = {
    courses: [],
    quizzes: {},
    currentCourse: null,
    currentLesson: null,
  };

  // ---------- Helpers
  const qs = (sel, el=document) => el.querySelector(sel);
  const qsa = (sel, el=document) => [...el.querySelectorAll(sel)];

  function getParam(key) {
    const url = new URL(window.location.href);
    return url.searchParams.get(key);
  }

  function storageKey(courseId) { return `lms_${courseId}_progress`; }
  function storageGet(courseId) {
    try { return JSON.parse(localStorage.getItem(storageKey(courseId)) || "{}"); }
    catch { return {}; }
  }
  function storageSet(courseId, data) {
    localStorage.setItem(storageKey(courseId), JSON.stringify(data));
  }

  function calcProgress(course) {
    const p = storageGet(course.id);
    const viewed = new Set(p.viewedLessons || []);
    const total = course.lessons.length;
    const pct = Math.round((Math.min(viewed.size, total) / total) * 100);
    return { pct, viewedCount: viewed.size, total };
  }

  // ---------- Rendering index
  async function renderIndex() {
    const res = await fetch('data/courses.json');
    const courses = await res.json();
    state.courses = courses;
    const grid = qs('#courseGrid');
    grid.innerHTML = courses.map(c => `
      <a href="course.html?id=${encodeURIComponent(c.id)}" class="block bg-white rounded-2xl shadow hover:shadow-md transition p-5">
        <div class="aspect-[16/9] rounded-xl bg-slate-100 mb-4 flex items-center justify-center text-5xl">📘</div>
        <h3 class="text-lg font-semibold">${c.title}</h3>
        <p class="text-sm text-slate-600 mt-1">${c.summary}</p>
        <div class="mt-3 text-xs text-slate-500">${c.lessons.length} lessons • Pass mark ${c.passMark || 70}%</div>
      </a>
    `).join('');
  }

  // ---------- Rendering a course
  async function renderCourse() {
    const id = getParam('id');
    if (!id) { window.location = 'index.html'; return; }

    const [coursesRes, quizRes] = await Promise.all([
      fetch('data/courses.json'),
      fetch('data/quizzes.json')
    ]);
    const courses = await coursesRes.json();
    const quizzes = await quizRes.json();
    state.courses = courses;
    state.quizzes = quizzes;
    const course = courses.find(c => c.id === id);
    state.currentCourse = course;
    if (!course) { alert('Course not found'); window.location='index.html'; return; }

    // Header links (Discussions + Assignment)
    qs('#askLink').href = REPO_URL + '/discussions';
    qs('#submitLink').href = REPO_URL + '/issues/new?template=assignment.yml';

    // Outline
    qs('#courseTitle').textContent = course.title;
    qs('#courseSummary').textContent = course.summary;

    const list = qs('#lessonList');
    list.innerHTML = course.lessons.map((l, idx) => `
      <li>
        <button data-lesson="${l.id}" class="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 flex items-center gap-2">
          <span class="inline-flex w-6 h-6 items-center justify-center text-xs rounded-full bg-slate-100">${idx+1}</span>
          <span>${l.title}</span>
        </button>
      </li>
    `).join('');

    // Add listeners
    qsa('[data-lesson]').forEach(btn => {
      btn.addEventListener('click', () => loadLesson(btn.getAttribute('data-lesson')));
    });

    // Load first lesson by default
    loadLesson(course.lessons[0].id);
    updateProgressUI();
  }

  async function loadLesson(lessonId) {
    const course = state.currentCourse;
    const lesson = course.lessons.find(l => l.id === lessonId);
    state.currentLesson = lessonId;

    qs('#lessonTitle').textContent = lesson.title;

    // Render Markdown body
    const resp = await fetch(`lessons/${course.id}/${lesson.file}`);
    const md = await resp.text();
    qs('#lessonBody').innerHTML = marked.parse(md);

    // Mark as viewed
    const p = storageGet(course.id);
    p.viewedLessons = Array.from(new Set([...(p.viewedLessons || []), lessonId]));
    storageSet(course.id, p);
    updateProgressUI();

    // Render Quiz
    renderQuiz(course.id, lessonId);
  }

  function renderQuiz(courseId, lessonId) {
    const quiz = (state.quizzes[courseId] && state.quizzes[courseId][lessonId]) || null;
    const box = qs('#quizBox');
    const submitBtn = qs('#submitQuiz');
    const result = qs('#quizResult');
    result.textContent = '';

    if (!quiz) {
      box.innerHTML = '<p class="text-sm text-slate-500">No quiz for this lesson.</p>';
      submitBtn.onclick = () => {};
      return;
    }

    box.innerHTML = quiz.questions.map((q, i) => `
      <div>
        <p class="font-medium">${i+1}. ${q.text}</p>
        <div class="mt-2 space-y-2">
          ${q.choices.map((c, j) => `
            <label class="flex items-center gap-2">
              <input type="radio" name="q${i}" value="${j}">
              <span>${c}</span>
            </label>
          `).join('')}
        </div>
      </div>
    `).join('');

    submitBtn.onclick = () => {
      const answers = quiz.questions.map((q, i) => {
        const checked = qs(`input[name="q${i}"]:checked`);
        return checked ? Number(checked.value) : null;
      });

      if (answers.some(a => a === null)) {
        result.textContent = 'Please answer all questions.';
        return;
      }

      const correct = answers.reduce((acc, a, i) => acc + (a === quiz.answers[i] ? 1 : 0), 0);
      const score = Math.round((correct / quiz.questions.length) * 100);
      result.textContent = `You scored ${score}% (${correct}/${quiz.questions.length}).`;

      // Save best score
      const p = storageGet(courseId);
      p.quizScores = p.quizScores || {};
      p.quizScores[lessonId] = Math.max(p.quizScores[lessonId] || 0, score);
      storageSet(courseId, p);

      updateProgressUI();
    };
  }

  function updateProgressUI() {
    const course = state.currentCourse;
    const passMark = course.passMark || 70;
    const { pct } = calcProgress(course);
    const p = storageGet(course.id);
    const avgQuiz = averageQuizScore(p.quizScores);
    const passed = avgQuiz >= passMark;

    document.querySelector('#progressPct').textContent = pct + '%';
    document.querySelector('#progressBar').style.width = pct + '%';

    const certBox = document.querySelector('#certificateBox');
    if (pct >= 100 && passed) {
      certBox.classList.remove('hidden');
      document.querySelector('#certBtn').onclick = () => generateCertificate(course.title);
    } else {
      certBox.classList.add('hidden');
    }
  }

  function averageQuizScore(scores) {
    if (!scores) return 0;
    const vals = Object.values(scores);
    if (!vals.length) return 0;
    const sum = vals.reduce((a, b) => a + b, 0);
    return Math.round(sum / vals.length);
  }

  async function generateCertificate(courseTitle) {
    // Using jsPDF (UMD)
    const name = document.querySelector('#certName').value.trim();
    if (!name) { alert('Please enter your name.'); return; }
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFillColor(245, 247, 250);
    doc.rect(0, 0, 297, 210, 'F'); // background
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(22);
    doc.text('Certificate of Completion', 148.5, 40, { align: 'center' });
    doc.setFontSize(16);
    doc.text('This certifies that', 148.5, 65, { align: 'center' });
    doc.setFontSize(28);
    doc.text(name, 148.5, 85, { align: 'center' });
    doc.setFontSize(16);
    doc.text('has successfully completed', 148.5, 102, { align: 'center' });
    doc.setFontSize(20);
    doc.text(courseTitle, 148.5, 120, { align: 'center' });
    doc.setFontSize(12);
    const date = new Date().toLocaleDateString();
    doc.text(`Date: ${date}`, 148.5, 140, { align: 'center' });
    doc.setFontSize(10);
    doc.text('Static LMS on GitHub Pages', 148.5, 155, { align: 'center' });
    doc.save(`Certificate - ${courseTitle}.pdf`);
  }

  return { renderIndex, renderCourse };
})();

window.LMS = LMS;
