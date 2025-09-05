
# GitHub Pages LMS (Static, No-Backend)

A lightweight **LMS you can host on GitHub Pages**. It supports:
- Courses & lessons written in **Markdown**.
- **Quizzes** with instant feedback.
- **Progress tracking** via `localStorage`.
- **Completion certificate** (PDF) generated in-browser with jsPDF.
- Links to **GitHub Discussions** and **Issue Templates** for assignments.

> No server, no database — perfect for simple training portals, microlearning, workshops, onboarding, and compliance modules.

## 🚀 Quick Start

1. **Upload this folder** to a new public GitHub repository (e.g. `github-lms`).
2. Go to **Settings → Pages**, choose **Deploy from a branch**, then select **main / root**.
3. Replace `YOUR-USERNAME/YOUR-REPO` in `assets/app.js` with your repo path (see the `REPO_URL` variable).
4. Visit your Pages URL (e.g. `https://YOUR-USERNAME.github.io/github-lms/`).

## ✏️ Adding a Course

- Add metadata in `data/courses.json`.
- Add lessons in `lessons/<course-id>/*.md`.
- Add or edit questions in `data/quizzes.json`.
- Thumbnails live in `assets/img/` (optional).

## 🧩 How It Works

- **Index** (`index.html`) lists courses from `data/courses.json`.
- **Course page** (`course.html`) loads the selected course by `?id=<course-id>`.
- **Lessons** render Markdown via `marked.js` (client-side).
- **Quizzes** render dynamically; results saved to the browser's `localStorage`.
- **Certificate** appears once all lessons viewed and the pass mark reached (default 70%).

## 💬 Discussions & Assignments (Optional)

- Enable **Discussions** in your repo settings and the "Ask a question" button will take learners there.
- For assignments, we include a GitHub **Issue template** (`.github/ISSUE_TEMPLATE/assignment.yml`). Learners can open a pre-filled submission.

## ⚠️ Notes / Limits

- GitHub Pages is static — **no logins**. Progress is **per device** via `localStorage`.
- If you need authentication or multi-user reporting, consider a hosted LMS or add a backend later.

## 📄 License

MIT — use, remix, and adapt.
