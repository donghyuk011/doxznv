// ===== 프로젝트 데이터 =====
// 프로젝트가 생기면 아래 배열에 추가하세요. 비어 있으면 빈 상태 한 줄이 보입니다.
// {
//   title: "프로젝트 이름",
//   description: "무엇을 했는지 한두 문장으로.",
//   tags: ["Python", "Wireshark"],
//   image: "assets/images/project.png", // 없으면 ""
//   link: "https://...",                 // 데모·글 링크, 없으면 ""
//   github: "https://github.com/...",   // 없으면 ""
// },
const projects = [
  {
    title: "서버 실시간 모니터링 및 장애 발생 시 자동 복구 시스템",
    description: "",
    tags: ["모니터링", "자동 복구"],
    image: "",
    link: "",
    github: "",
  },
];

function renderProjects() {
  const list = document.getElementById("project-list");
  if (!list) return;

  if (projects.length === 0) {
    list.innerHTML = `<p class="projects__empty">ls: projects/: 아직 공개한 프로젝트가 없습니다</p>`;
    return;
  }

  list.innerHTML = projects
    .map((p) => {
      const thumb = p.image
        ? `<img class="project-card__thumb" src="${p.image}" alt="${p.title} 화면" loading="lazy" />`
        : "";
      const links = [
        p.link && `<a href="${p.link}" target="_blank" rel="noopener">자세히 보기</a>`,
        p.github && `<a href="${p.github}" target="_blank" rel="noopener">GitHub</a>`,
      ]
        .filter(Boolean)
        .join("");

      return `
        <article class="project-card">
          ${thumb}
          <div class="project-card__body">
            <h3>${p.title}</h3>
            ${p.description ? `<p class="project-card__desc">${p.description}</p>` : ""}
            <ul class="tags">${p.tags.map((t) => `<li>${t}</li>`).join("")}</ul>
            ${links ? `<div class="project-card__links">${links}</div>` : ""}
          </div>
        </article>`;
    })
    .join("");
}

// ===== 아이디 복사 (디스코드처럼 링크가 없는 계정) =====
function initCopy() {
  document.querySelectorAll(".copy").forEach((btn) => {
    const hint = btn.querySelector(".copy__hint");
    let timer;
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        hint.textContent = "복사됨";
        btn.classList.add("is-copied");
      } catch {
        hint.textContent = "직접 복사해주세요";
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        hint.textContent = "복사";
        btn.classList.remove("is-copied");
      }, 1600);
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("year").textContent = new Date().getFullYear();
  renderProjects();
  initCopy();
});

// About 터미널: 'Last login' 시각을 접속한 시각으로
(() => {
  const el = document.querySelector("[data-last-login]");
  if (!el) return;
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  const day = d.toLocaleString("en-US", { weekday: "short" });
  const mon = d.toLocaleString("en-US", { month: "short" });
  el.textContent = `${day} ${mon} ${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
})();
