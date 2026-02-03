const STORAGE_KEYS = {
  students: "akoma_students",
  activeStudent: "akoma_active_student_id",
};

const state = {
  pillars: [],
  lessonsByPillar: {},
  lessonsById: {},
  activeStudent: null,
  currentPillarId: null,
};

const elements = {
  networkStatus: document.getElementById("networkStatus"),
  syncBtn: document.getElementById("syncBtn"),
  studentName: document.getElementById("studentName"),
  studentSchool: document.getElementById("studentSchool"),
  saveProfile: document.getElementById("saveProfile"),
  activeStudentHint: document.getElementById("activeStudentHint"),
  pillarsGrid: document.getElementById("pillarsGrid"),
  viewHome: document.getElementById("view-home"),
  viewPillar: document.getElementById("view-pillar"),
  viewLesson: document.getElementById("view-lesson"),
  backToHome: document.getElementById("backToHome"),
  backToPillar: document.getElementById("backToPillar"),
  pillarTitle: document.getElementById("pillarTitle"),
  pillarProgressText: document.getElementById("pillarProgressText"),
  pillarProgressFill: document.getElementById("pillarProgressFill"),
  lessonsList: document.getElementById("lessonsList"),
  lessonTitle: document.getElementById("lessonTitle"),
  lessonText: document.getElementById("lessonText"),
  lessonVideo: document.getElementById("lessonVideo"),
  quizSection: document.getElementById("quizSection"),
  markCompleted: document.getElementById("markCompleted"),
  completionStatus: document.getElementById("completionStatus"),
};

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js");
  }
}

function updateNetworkStatus() {
  const isOnline = navigator.onLine;
  elements.networkStatus.textContent = isOnline ? "Online" : "Offline";
  elements.networkStatus.classList.toggle("online", isOnline);
}

function loadStudents() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.students)) || [];
  } catch (error) {
    return [];
  }
}

function saveStudents(students) {
  localStorage.setItem(STORAGE_KEYS.students, JSON.stringify(students));
}

function setActiveStudentId(studentId) {
  localStorage.setItem(STORAGE_KEYS.activeStudent, studentId);
}

function getActiveStudentId() {
  return localStorage.getItem(STORAGE_KEYS.activeStudent);
}

function getActiveStudent() {
  const students = loadStudents();
  const activeId = getActiveStudentId();
  return students.find((student) => student.id === activeId) || null;
}

function updateStudentActivity(student) {
  student.lastActive = new Date().toISOString();
}

function upsertStudent(name, school) {
  const normalized = `${name}`.trim();
  const normalizedSchool = `${school}`.trim();
  const lookupKey = `${normalized.toLowerCase()}|${normalizedSchool.toLowerCase()}`;
  const students = loadStudents();
  let student = students.find((item) => item.lookupKey === lookupKey);

  if (!student) {
    student = {
      id: `student-${Date.now()}`,
      name: normalized,
      school: normalizedSchool,
      lookupKey,
      createdAt: new Date().toISOString(),
      lastActive: new Date().toISOString(),
      completedLessons: {},
      quizScores: {},
    };
    students.push(student);
  } else {
    student.name = normalized;
    student.school = normalizedSchool;
    updateStudentActivity(student);
  }

  saveStudents(students);
  setActiveStudentId(student.id);
  return student;
}

function persistActiveStudent(student) {
  const students = loadStudents();
  const index = students.findIndex((item) => item.id === student.id);
  if (index >= 0) {
    students[index] = student;
    saveStudents(students);
  }
}

function ensureActiveStudent() {
  const student = getActiveStudent();
  state.activeStudent = student;
  if (student) {
    elements.studentName.value = student.name;
    elements.studentSchool.value = student.school;
    elements.activeStudentHint.textContent = `Using: ${student.name} (${student.school})`;
  } else {
    elements.activeStudentHint.textContent =
      "Add your name and school to track progress.";
  }
}

function getPillarProgress(pillarId) {
  const lessons = state.lessonsByPillar[pillarId] || [];
  const total = lessons.length;
  const student = state.activeStudent;
  if (!student) {
    return { completed: 0, total, percent: 0 };
  }
  const completed = lessons.filter(
    (lesson) => student.completedLessons && student.completedLessons[lesson.id]
  ).length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { completed, total, percent };
}

function markLessonCompleted(lessonId) {
  if (!state.activeStudent) {
    alert("Please save your student profile first.");
    return;
  }
  const student = { ...state.activeStudent };
  student.completedLessons = student.completedLessons || {};
  student.completedLessons[lessonId] = true;
  updateStudentActivity(student);
  persistActiveStudent(student);
  state.activeStudent = student;
}

function saveQuizScore(lessonId, score) {
  if (!state.activeStudent) {
    return;
  }
  const student = { ...state.activeStudent };
  student.quizScores = student.quizScores || {};
  student.quizScores[lessonId] = score;
  updateStudentActivity(student);
  persistActiveStudent(student);
  state.activeStudent = student;
}

function renderHome() {
  elements.viewHome.classList.remove("hidden");
  elements.viewPillar.classList.add("hidden");
  elements.viewLesson.classList.add("hidden");
  elements.pillarsGrid.innerHTML = "";

  state.pillars.forEach((pillar) => {
    const progress = getPillarProgress(pillar.id);
    const card = document.createElement("button");
    card.className = "pillar-card";
    card.type = "button";
    card.style.setProperty("--pillar-color", pillar.color);
    card.addEventListener("click", () => {
      location.hash = `#/pillar/${pillar.id}`;
    });

    const icon = document.createElement("div");
    icon.className = "pillar-icon";
    icon.style.background = pillar.color;
    icon.textContent = pillar.short;

    const title = document.createElement("div");
    title.className = "pillar-title";
    title.textContent = pillar.name;

    const progressText = document.createElement("div");
    progressText.className = "progress-text";
    progressText.textContent = `You completed ${progress.completed} of ${progress.total} lessons`;

    const progressBar = document.createElement("div");
    progressBar.className = "progress-bar";

    const progressFill = document.createElement("div");
    progressFill.className = "progress-fill";
    progressFill.style.background = pillar.color;
    progressFill.style.width = `${progress.percent}%`;

    progressBar.appendChild(progressFill);

    if (progress.completed === progress.total && progress.total > 0) {
      const badge = document.createElement("div");
      badge.className = "badge";
      badge.textContent = "Completed";
      card.appendChild(badge);
    }

    card.appendChild(icon);
    card.appendChild(title);
    card.appendChild(progressText);
    card.appendChild(progressBar);

    elements.pillarsGrid.appendChild(card);
  });
}

function renderPillar(pillarId) {
  const pillar = state.pillars.find((item) => item.id === pillarId);
  if (!pillar) {
    renderHome();
    return;
  }
  state.currentPillarId = pillarId;
  const progress = getPillarProgress(pillarId);
  elements.viewHome.classList.add("hidden");
  elements.viewPillar.classList.remove("hidden");
  elements.viewLesson.classList.add("hidden");
  elements.pillarTitle.textContent = pillar.name;
  elements.pillarProgressText.textContent = `You completed ${progress.completed} of ${progress.total} lessons`;
  elements.pillarProgressFill.style.width = `${progress.percent}%`;
  elements.pillarProgressFill.style.background = pillar.color;

  elements.lessonsList.innerHTML = "";
  const lessons = state.lessonsByPillar[pillarId] || [];

  lessons.forEach((lesson) => {
    const item = document.createElement("div");
    item.className = "lesson-item";

    const meta = document.createElement("div");
    meta.className = "lesson-meta";

    const title = document.createElement("div");
    title.className = "lesson-title";
    title.textContent = lesson.title;

    const status = document.createElement("div");
    status.className = "lesson-status";

    const isDone =
      state.activeStudent &&
      state.activeStudent.completedLessons &&
      state.activeStudent.completedLessons[lesson.id];

    status.textContent = isDone ? "Completed" : "Not completed";

    meta.appendChild(title);
    meta.appendChild(status);

    const button = document.createElement("button");
    button.className = "btn";
    button.type = "button";
    button.textContent = isDone ? "Review lesson" : "Start lesson";
    button.addEventListener("click", () => {
      location.hash = `#/lesson/${lesson.id}`;
    });

    item.appendChild(meta);
    item.appendChild(button);
    elements.lessonsList.appendChild(item);
  });
}

function renderLesson(lessonId) {
  const lesson = state.lessonsById[lessonId];
  if (!lesson) {
    renderHome();
    return;
  }

  elements.viewHome.classList.add("hidden");
  elements.viewPillar.classList.add("hidden");
  elements.viewLesson.classList.remove("hidden");

  elements.lessonTitle.textContent = lesson.title;
  elements.lessonText.textContent = lesson.text;

  if (lesson.video && lesson.video.title) {
    elements.lessonVideo.classList.remove("hidden");
    elements.lessonVideo.innerHTML = `
      <strong>Video placeholder:</strong> ${lesson.video.title}
      <div class="hint">Duration: ${lesson.video.duration || "short"}</div>
    `;
  } else {
    elements.lessonVideo.classList.add("hidden");
    elements.lessonVideo.innerHTML = "";
  }

  renderQuiz(lesson);

  const isDone =
    state.activeStudent &&
    state.activeStudent.completedLessons &&
    state.activeStudent.completedLessons[lesson.id];
  elements.completionStatus.textContent = isDone ? "Lesson completed" : "";
  elements.markCompleted.disabled = isDone;
  elements.markCompleted.textContent = isDone ? "Completed" : "Mark as completed";
  elements.markCompleted.onclick = () => {
    markLessonCompleted(lesson.id);
    elements.completionStatus.textContent = "Lesson completed";
    elements.markCompleted.disabled = true;
    elements.markCompleted.textContent = "Completed";
  };
}

function renderQuiz(lesson) {
  elements.quizSection.innerHTML = "";
  const title = document.createElement("h3");
  title.textContent = "Quick Quiz";
  elements.quizSection.appendChild(title);

  const form = document.createElement("form");
  form.className = "quiz-form";

  lesson.quiz.forEach((question, index) => {
    const fieldset = document.createElement("fieldset");
    const legend = document.createElement("legend");
    legend.textContent = `Q${index + 1}. ${question.question}`;
    fieldset.appendChild(legend);

    question.options.forEach((option, optionIndex) => {
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = "radio";
      input.name = `question-${index}`;
      input.value = optionIndex;
      label.appendChild(input);
      label.append(` ${option}`);
      fieldset.appendChild(label);
    });

    form.appendChild(fieldset);
  });

  const result = document.createElement("div");
  result.className = "hint";

  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn";
  button.textContent = "Check answers";
  button.addEventListener("click", () => {
    const score = gradeQuiz(form, lesson.quiz);
    result.textContent = `You scored ${score.correct} out of ${score.total}.`;
    const percent = Math.round((score.correct / score.total) * 100);
    saveQuizScore(lesson.id, percent);
  });

  form.appendChild(button);
  form.appendChild(result);
  elements.quizSection.appendChild(form);
}

function gradeQuiz(form, quiz) {
  let correct = 0;
  quiz.forEach((question, index) => {
    const selected = form.querySelector(
      `input[name="question-${index}"]:checked`
    );
    if (selected && Number(selected.value) === question.answer) {
      correct += 1;
    }
  });
  return { correct, total: quiz.length };
}

function handleRoute() {
  ensureActiveStudent();
  const hash = location.hash || "#/";
  if (hash.startsWith("#/pillar/")) {
    const pillarId = hash.replace("#/pillar/", "");
    renderPillar(pillarId);
  } else if (hash.startsWith("#/lesson/")) {
    const lessonId = hash.replace("#/lesson/", "");
    renderLesson(lessonId);
  } else {
    renderHome();
  }
}

async function loadData() {
  const pillarsResponse = await fetch("./data/pillars.json");
  state.pillars = await pillarsResponse.json();

  const lessonData = await Promise.all(
    state.pillars.map((pillar) =>
      fetch(`./data/lessons/${pillar.id}.json`).then((res) => res.json())
    )
  );

  lessonData.forEach((data) => {
    state.lessonsByPillar[data.pillarId] = data.lessons;
    data.lessons.forEach((lesson) => {
      state.lessonsById[lesson.id] = {
        ...lesson,
        pillarId: data.pillarId,
        pillarName: data.pillarName,
      };
    });
  });
}

function setupEventListeners() {
  elements.saveProfile.addEventListener("click", () => {
    const name = elements.studentName.value.trim();
    const school = elements.studentSchool.value.trim();
    if (!name || !school) {
      alert("Please enter both your name and school.");
      return;
    }
    state.activeStudent = upsertStudent(name, school);
    ensureActiveStudent();
    renderHome();
  });

  elements.backToHome.addEventListener("click", () => {
    location.hash = "#/";
  });

  elements.backToPillar.addEventListener("click", () => {
    if (state.currentPillarId) {
      location.hash = `#/pillar/${state.currentPillarId}`;
    } else {
      location.hash = "#/";
    }
  });

  elements.syncBtn.addEventListener("click", () => {
    alert(
      "Sync is not enabled in this pilot. Your progress stays on this device."
    );
  });
}

async function init() {
  registerServiceWorker();
  updateNetworkStatus();
  window.addEventListener("online", updateNetworkStatus);
  window.addEventListener("offline", updateNetworkStatus);
  setupEventListeners();
  await loadData();
  ensureActiveStudent();
  renderHome();
  handleRoute();
  window.addEventListener("hashchange", handleRoute);
}

init();
