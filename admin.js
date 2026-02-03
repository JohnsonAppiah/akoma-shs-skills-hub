const STORAGE_KEYS = {
  students: "akoma_students",
};

const elements = {
  studentsTableBody: document.querySelector("#studentsTable tbody"),
  exportCsv: document.getElementById("exportCsv"),
  studentsSummary: document.getElementById("studentsSummary"),
};

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js");
  }
}

function loadStudents() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.students)) || [];
  } catch (error) {
    return [];
  }
}

function formatDate(dateString) {
  if (!dateString) {
    return "-";
  }
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }
  return date.toLocaleDateString();
}

function escapeCsv(value) {
  const stringValue = `${value ?? ""}`;
  if (stringValue.includes(",") || stringValue.includes("\"")) {
    return `"${stringValue.replace(/\"/g, "\"\"")}"`;
  }
  return stringValue;
}

async function loadLessonCount() {
  const pillarsResponse = await fetch("./data/pillars.json");
  const pillars = await pillarsResponse.json();
  const lessonData = await Promise.all(
    pillars.map((pillar) =>
      fetch(`./data/lessons/${pillar.id}.json`).then((res) => res.json())
    )
  );
  let totalLessons = 0;
  lessonData.forEach((data) => {
    totalLessons += data.lessons.length;
  });
  return totalLessons;
}

function renderTable(students, totalLessons) {
  elements.studentsTableBody.innerHTML = "";
  if (students.length === 0) {
    elements.studentsSummary.textContent = "No students have saved progress yet.";
    return;
  }

  elements.studentsSummary.textContent = `${students.length} student(s) stored on this device.`;

  students.forEach((student) => {
    const completedCount = Object.keys(student.completedLessons || {}).length;
    const percent = totalLessons === 0 ? 0 : Math.round((completedCount / totalLessons) * 100);
    const row = document.createElement("tr");

    row.innerHTML = `
      <td>${student.name}</td>
      <td>${student.school}</td>
      <td>${completedCount}</td>
      <td>${totalLessons}</td>
      <td>${percent}%</td>
      <td>${formatDate(student.lastActive)}</td>
    `;

    elements.studentsTableBody.appendChild(row);
  });
}

function exportCsv(students, totalLessons) {
  const rows = [
    [
      "Student",
      "School",
      "Completed Lessons",
      "Total Lessons",
      "Completion %",
      "Last Active",
    ],
  ];

  students.forEach((student) => {
    const completedCount = Object.keys(student.completedLessons || {}).length;
    const percent = totalLessons === 0 ? 0 : Math.round((completedCount / totalLessons) * 100);
    rows.push([
      student.name,
      student.school,
      completedCount,
      totalLessons,
      `${percent}%`,
      formatDate(student.lastActive),
    ]);
  });

  const csvContent = rows
    .map((row) => row.map(escapeCsv).join(","))
    .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "akoma-student-progress.csv";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

async function init() {
  registerServiceWorker();
  const students = loadStudents();
  const totalLessons = await loadLessonCount();
  renderTable(students, totalLessons);
  elements.exportCsv.addEventListener("click", () => {
    const latestStudents = loadStudents();
    exportCsv(latestStudents, totalLessons);
  });
}

init();
