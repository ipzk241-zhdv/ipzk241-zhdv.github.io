const COUNT = 20;
let all = [],
    quiz = [],
    current = 0,
    chosen = [],
    startedAt,
    timerId;
const $ = (id) => document.getElementById(id);
function norm(q, section = "", sectionTitle = "") {
    return {
        ...q,

        section: String(q.section ?? q.chapter ?? q.chapter_number ?? section),

        sectionTitle: String(q.sectionTitle ?? q.section_title ?? q.chapterTitle ?? sectionTitle),

        number: String(q.number ?? q.question_number ?? ""),

        text: String(q.text ?? q.question_text ?? q.questionText ?? ""),

        answers: (q.answers ?? q.options ?? q.choices ?? []).map((a) => {
            if (typeof a === "string") {
                return a;
            }

            return String(a.text ?? a.answer ?? a.value ?? "");
        }),

        correct_answer: q.correct_answer == null ? null : Number(q.correct_answer),

        image: q.image ?? q.image_path ?? q.imagePath ?? q.images?.[0] ?? null,
    };
}
function shuffle(a) {
    a = [...a];
    for (let i = a.length - 1; i > 0; i--) {
        let j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}
function load() {
    const dataElement = document.getElementById("questions-data");

    if (!dataElement) {
        throw new Error("Не найден элемент #questions-data");
    }

    const raw = JSON.parse(dataElement.textContent);

    if (Array.isArray(raw) && raw.length > 0 && Array.isArray(raw[0]?.sections)) {
        all = raw.flatMap((source) =>
            source.sections.flatMap((section) => section.questions.map((q) => norm(q, section.number, section.title))),
        );
    } else if (Array.isArray(raw)) {
        all = raw.map(norm);
    } else if (Array.isArray(raw.questions)) {
        all = raw.questions.map(norm);
    } else {
        all = Object.entries(raw).flatMap(([section, questions]) =>
            Array.isArray(questions) ? questions.map((q) => norm(q, section)) : [],
        );
    }

    console.log("Завантажено питань:", all.length);

    if (!all.length) {
        throw new Error("Питань у JSON не знайдено");
    }

    start();
}
function start() {
    quiz = shuffle(all).slice(0, Math.min(COUNT, all.length));
    current = 0;
    chosen = Array(quiz.length).fill(null);
    startedAt = Date.now();
    clearInterval(timerId);
    timerId = setInterval(clock, 1000);
    render();
}
function clock() {
    let n = Math.floor((Date.now() - startedAt) / 1000);
    $("timer").textContent = String(Math.floor(n / 60)).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0");
}
function correct(i) {
    let n = quiz[i].correct_answer;
    return Number.isFinite(n) ? n - 1 : null;
}
function isCorrect(i) {
    return chosen[i] != null && correct(i) != null && chosen[i] === correct(i);
}
function render() {
    let q = quiz[current],
        c = correct(current);
    $("meta").textContent = `Розділ ${q.section} · Питання ${q.number}`;
    $("questionNumber").textContent = `Розділ ${q.section} ${q.sectionTitle} · Питання ${q.number}`;
    $("questionText").textContent = q.text;
    let iw = $("imageWrap"),
        im = $("questionImage");
    if (q.image) {
        im.src = q.image;
        iw.classList.remove("hidden");
        im.onerror = () => iw.classList.add("hidden");
    } else {
        im.removeAttribute("src");
        iw.classList.add("hidden");
    }
    let ae = $("answers");
    ae.innerHTML = "";
    q.answers.forEach((text, i) => {
        let b = document.createElement("button");
        b.className = "answer";
        b.textContent = `${i + 1}) ${text}`;
        if (chosen[current] != null) {
            b.disabled = true;
            if (i === c) b.classList.add("correct");
            if (i === chosen[current] && i !== c) b.classList.add("wrong");
        } else
            b.onclick = () => {
                chosen[current] = i;
                render();
            };
        ae.appendChild(b);
    });
    let f = $("feedback");
    if (chosen[current] == null) {
        f.className = "feedback hidden";
    } else if (c == null) {
        f.className = "feedback";
        f.textContent = "Правильна відповідь не задана у JSON.";
    } else if (chosen[current] === c) {
        f.className = "feedback correct";
        f.textContent = "✓ Правильно";
    } else {
        f.className = "feedback wrong";
        f.textContent = `✗ Неправильно. Правильна відповідь: ${c + 1})`;
    }
    let done = chosen.filter((x) => x != null).length,
        score = chosen.filter((_, i) => isCorrect(i)).length;
    $("progressText").textContent = `Питання ${current + 1} з ${quiz.length}`;
    $("scoreText").textContent = `Правильних: ${score} / ${done}`;
    $("progressBar").style.width = ((current + 1) / quiz.length) * 100 + "%";
    $("prevBtn").disabled = current === 0;
    $("nextBtn").disabled = current === quiz.length - 1;
    nav();
}
function nav() {
    let n = $("questionNav");
    n.innerHTML = "";
    quiz.forEach((_, i) => {
        let b = document.createElement("button");
        b.className = "nav-dot";
        b.textContent = i + 1;
        if (i === current) b.classList.add("current");
        if (chosen[i] != null) b.classList.add(isCorrect(i) ? "correct" : "wrong");
        b.onclick = () => {
            current = i;
            render();
        };
        n.appendChild(b);
    });
}
$("prevBtn").onclick = () => {
    if (current) {
        current--;
        render();
    }
};
$("nextBtn").onclick = () => {
    if (current < quiz.length - 1) {
        current++;
        render();
    }
};
$("restartBtn").onclick = start;
try {
    load();
} catch (e) {
    $("questionText").textContent = "Не вдалося завантажити дані питань.";
    console.error(e);
}
