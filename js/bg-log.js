// ===== 섹션 배경 터미널 로그 =====
// <div class="bg-log" data-theme="recon"> 마다 독립된 로그가 흐릅니다.
// 섹션마다 명령어 주제와 강조색(--sec, CSS에서 지정)이 다릅니다. 가상의 출력이며 사설 IP만 씁니다.
// 새 줄은 툭 밀리지 않고 부드럽게 올라오고, 화면 밖이거나 '동작 줄이기' 설정이면 멈춥니다.
(() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const LINE_H = 22;

  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const hex = (n) => Array.from({ length: n }, () => "0123456789abcdef"[int(0, 15)]).join("");
  const ip = () => `10.0.${int(0, 3)}.${int(2, 254)}`;
  const time = () => {
    const d = new Date();
    return d.toTimeString().slice(0, 8) + "." + String(d.getMilliseconds()).padStart(3, "0");
  };
  const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);

  // 각 테마: 블록 함수 배열. 블록은 줄 배열을 돌려줌. "[+]"로 시작하는 줄이 섹션색으로 강조됨
  const THEMES = {
    // Hero: 정찰
    recon: [
      () => {
        const host = ip();
        const ports = shuffle([["22", "ssh"], ["80", "http"], ["443", "https"], ["3306", "mysql"],
          ["8080", "http-proxy"], ["53", "domain"], ["6379", "redis"]]).slice(0, int(2, 4));
        return [`$ nmap -sV -T4 ${host}`, `Nmap scan report for ${host}`, "PORT      STATE  SERVICE",
          ...ports.map(([p, s]) => `${(p + "/tcp").padEnd(10)}open   ${s}`),
          `[+] ${ports.length} open ports on ${host}`];
      },
      () => {
        const host = ip();
        const paths = shuffle(["/admin", "/login", "/api/v1/users", "/.git/HEAD", "/backup.zip",
          "/robots.txt", "/uploads", "/server-status", "/.env"]).slice(0, int(3, 5));
        return [`$ ffuf -u http://${host}/FUZZ -w common.txt -mc 200,301,403`,
          ...paths.map((p) => {
            const code = pick([200, 301, 403, 403, 404]);
            const line = `${p.padEnd(18)}[Status: ${code}, Size: ${int(120, 9800)}]`;
            return code === 200 ? `[+] ${line}` : `    ${line}`;
          })];
      },
      () => ["$ sudo tcpdump -i eth0 -nn 'tcp port 80'",
        ...Array.from({ length: int(4, 6) }, () =>
          `${time()} IP ${ip()}.${int(40000, 65000)} > ${ip()}.80: Flags [${pick(["S", "S.", "P.", "F.", "R."])}], length ${int(0, 1448)}`)],
      () => {
        const host = ip();
        return [`$ sqlmap -u "http://${host}/item?id=3" --batch`,
          "[*] testing connection to the target URL",
          "[*] testing 'AND boolean-based blind - WHERE or HAVING clause'",
          `[+] parameter 'id' appears to be injectable (${pick(["MySQL", "SQLite", "PostgreSQL"])})`];
      },
    ],

    // About: 나는 누구인가
    identity: [
      () => ["$ whoami", "dh", "$ id", "uid=1000(dh) gid=1000(dh) groups=1000(dh),27(sudo),1001(teamlog)",
        "[+] member of group: teamlog"],
      () => ["$ hostname && uname -sr", "sunrin-lab", `Linux 6.${int(1, 8)}.${int(0, 40)}-generic`],
      () => ["$ cat ~/.profile | grep -i focus", 'export FOCUS="web,network"', "[+] focus loaded: web, network"],
      () => ["$ last -n 3", ...Array.from({ length: 3 }, () =>
        `dh       pts/${int(0, 3)}        ${ip().padEnd(15)} ${pick(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"])} ${String(int(0, 23)).padStart(2, "0")}:${String(int(0, 59)).padStart(2, "0")}   still logged in`)],
      () => ["$ uptime", ` ${String(int(0, 23)).padStart(2, "0")}:${String(int(0, 59)).padStart(2, "0")}  up ${int(2, 90)} days,  load average: 0.${int(10, 99)}, 0.${int(10, 99)}, 0.${int(10, 99)}`],
    ],

    // Skills: 도구 상자
    tools: [
      () => ["$ which nmap burpsuite wireshark python3",
        "/usr/bin/nmap", "/opt/burpsuite/burpsuite", "/usr/bin/wireshark", "/usr/bin/python3",
        "[+] 4/4 tools found"],
      () => ["$ ip -br addr", "lo               UNKNOWN        127.0.0.1/8",
        `eth0             UP             ${ip()}/24`, `tun0             UP             10.8.${int(0, 9)}.${int(2, 99)}/24`],
      () => {
        const hops = int(3, 5);
        return [`$ traceroute -n ${ip()}`, ...Array.from({ length: hops }, (_, i) =>
          ` ${i + 1}  ${ip()}  ${(Math.random() * 9 + 0.3).toFixed(3)} ms`), `[+] reached in ${hops} hops`];
      },
      () => ["$ pip list | grep -iE 'pwn|requests|scapy'",
        `pwntools          4.${int(9, 13)}.${int(0, 3)}`, `requests          2.${int(28, 32)}.${int(0, 3)}`, `scapy             2.${int(5, 6)}.${int(0, 1)}`],
      () => ['$ echo -n "admin\' OR 1=1-- " | xxd | head -2',
        "00000000: 6164 6d69 6e27 204f 5220 313d 312d 2d20  admin' OR 1=1-- "],
    ],

    // Training: 배운 내용이 모듈처럼 하나씩 설치됨
    install: [
      () => {
        const mods = shuffle(["http_basics", "cookie_session", "sql_injection", "xss", "csrf", "ssrf",
          "file_upload", "path_traversal", "command_injection", "jwt", "idor", "ssti"]).slice(0, int(3, 5));
        return [`$ sudo ./course install web-hacking`,
          "Reading module list... Done",
          ...mods.flatMap((m) => [`  [ .. ] ${m}`, `[+] [ OK ] ${m}`]),
          `${mods.length} modules installed`];
      },
      () => {
        const mods = shuffle(["tcp_ip", "subnetting", "routing", "dns", "arp", "packet_capture", "tls"]).slice(0, int(2, 4));
        return [`$ sudo ./course install networking`,
          ...mods.flatMap((m) => [`  [ .. ] ${m}`, `[+] [ OK ] ${m}`])];
      },
      () => ["$ course status", "track      : web-hacking (advanced)",
        `progress   : ${"#".repeat(20)} 100%`, "[+] status : completed"],
      () => ["$ course verify --all", `checking ${int(12, 24)} modules...`, "[+] all modules verified"],
    ],

    // Projects: 작업 기록
    git: [
      () => ["$ git log --oneline -n 5", ...Array.from({ length: 5 }, () =>
        `${hex(7)} ${pick(["add writeup draft", "fix: request parser", "refactor scanner", "update payload list",
          "chore: clean up notes", "feat: header fuzzer", "docs: README"])}`)],
      () => ["$ git status -s", ` M ${pick(["scanner.py", "notes.md", "exploit.py"])}`,
        `?? ${pick(["writeups/", "payloads.txt", "tmp/"])}`],
      () => [`$ git commit -m "${pick(["wip: recon script", "add notes", "fix typo"])}"`,
        `[main ${hex(7)}] commit`, ` ${int(1, 4)} files changed, ${int(5, 120)} insertions(+)`,
        "[+] committed"],
      () => ["$ ls projects/", "ls: projects/: 아직 공개한 프로젝트가 없습니다"],
    ],

    // Competitions: 문제 풀이
    pwn: [
      () => {
        const port = int(10000, 40000);
        return [`$ nc chall.local ${port}`, "== welcome ==", "> name: AAAA%p.%p.%p",
          `0x${hex(12)}.0x${hex(8)}.(nil)`, "[*] format string leak confirmed"];
      },
      () => ["$ python3 exploit.py REMOTE", "[*] Opening connection: done", `[*] leak: 0x7f${hex(10)}`,
        `[*] libc base: 0x7f${hex(7)}000`, `[+] FLAG{${hex(4)}_n0t_4_r34l_fl4g_${hex(4)}}`],
      () => ['$ curl -s "http://chall.local/view?file=../../flag"', "403 Forbidden",
        '$ curl -s "http://chall.local/view?file=..%2f..%2fflag"', `[+] FLAG{${hex(6)}_tr4v3rs4l}`],
      () => ["$ submit --team 09김동혁", `Challenge: web-${int(1, 9)}`, `[+] Correct! +${pick([100, 200, 300, 500])} pts`],
    ],

    // Contact: 연결
    connect: [
      () => {
        const host = ip();
        return [`$ ping -c 3 ${host}`, ...Array.from({ length: 3 }, (_, i) =>
          `64 bytes from ${host}: icmp_seq=${i + 1} ttl=64 time=${(Math.random() * 3 + 0.2).toFixed(2)} ms`),
          "[+] 3 packets transmitted, 3 received, 0% packet loss"];
      },
      () => ["$ nc -lvnp 4444", "listening on [any] 4444 ...", `[+] connect to [10.0.0.2] from (UNKNOWN) [${ip()}] ${int(40000, 65000)}`],
      () => ["$ dig +short mx example.com", "10 mail.example.com."],
      () => [`$ ssh -T git@github.com`, "[+] Hi donghyuk011! You've successfully authenticated."],
    ],
  };

  function runLog(box) {
    const theme = THEMES[box.dataset.theme] || THEMES.recon;
    const inner = document.createElement("div");
    inner.className = "bg-log__inner";
    box.appendChild(inner);

    let maxLines = 30;
    let queue = [];
    let blockIdx = int(0, theme.length - 1);
    let current = null, text = "", pos = 0;
    let running = false, visible = false, timer = 0;

    const measure = () => { maxLines = Math.ceil(box.clientHeight / LINE_H) + 2; };

    function nextLine() {
      if (queue.length === 0) {
        queue = theme[blockIdx % theme.length]();
        blockIdx++;
        queue.push("");
      }
      return queue.shift();
    }

    function addLine(t, glide) {
      const el = document.createElement("div");
      el.className = "bg-log__line";
      if (t.startsWith("[+]")) el.classList.add("is-hit");
      if (t.startsWith("$")) el.classList.add("is-cmd");
      el.textContent = t || "\u00a0";
      inner.appendChild(el);
      while (inner.children.length > maxLines) inner.firstElementChild.remove();

      // 한 줄만큼 아래에서 시작해 부드럽게 제자리로: 페이지가 툭툭 밀리는 느낌을 없앰
      if (glide && !reduced.matches) {
        inner.style.transition = "none";
        inner.style.transform = `translateY(${LINE_H}px)`;
        void inner.offsetHeight;
        inner.style.transition = "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)";
        inner.style.transform = "translateY(0)";
      }
      return el;
    }

    function tick() {
      if (!running) return;
      if (!current) {
        text = nextLine();
        current = addLine("", true);
        if (text.startsWith("$")) current.classList.add("is-cmd");
        if (text.startsWith("[+]")) current.classList.add("is-hit");
        current.classList.add("is-typing");
        pos = 0;
      }
      const isCmd = text.startsWith("$");
      pos = isCmd ? pos + 1 : text.length;
      current.textContent = text.slice(0, pos) || "\u00a0";

      if (pos >= text.length) {
        current.classList.remove("is-typing");
        current = null;
        timer = setTimeout(tick, isCmd ? int(350, 750) : text ? int(260, 900) : int(120, 300));
      } else {
        timer = setTimeout(tick, 16 + Math.random() * 40);
      }
    }

    function update() {
      const should = visible && !reduced.matches && !document.hidden;
      if (should && !running) { running = true; tick(); }
      else if (!should && running) { running = false; clearTimeout(timer); }
    }

    measure();
    for (let i = 0; i < maxLines - 4; i++) addLine(nextLine(), false);

    // data-mode="static": 타이핑 없이 멈춘 로그로만 둔다
    if (box.dataset.mode === "static") return;

    new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }).observe(box);
    reduced.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    let rt;
    window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(measure, 200); });
  }

  document.querySelectorAll(".bg-log").forEach(runLog);
})();
