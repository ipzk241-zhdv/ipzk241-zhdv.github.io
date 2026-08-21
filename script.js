const EXAM_SIZE = 20;

const QUESTIONS_PER_CATEGORY = {
    pdr: 10,
    safety: 4,
    vehicle: 4,
    firstAid: 2,
};

const PDR_SECTIONS = [
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8.1",
    "8.2",
    "9",
    "10",
    "11",
    "12",
    "13",
    "14",
    "15",
    "16.1",
    "16.2",
    "17",
    "18",
    "19",
    "20",
    "21",
    "22",
    "23",
    "24",
    "25",
    "26",
    "27",
    "28",
    "29",
    "30",
    "32",
    "33",
    "34",
    "36",
    "39",
    "44",
];

const SAFETY_SECTIONS = ["35", "38", "46", "47"];

const VEHICLE_SECTIONS = ["31", "45"];

const FIRST_AID_SECTIONS = ["37"];

let all = [];
let quiz = [];
let current = 0;
let chosen = [];
let startedAt;
let timerId;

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

function shuffle(array) {
    const result = [...array];

    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [result[i], result[j]] = [result[j], result[i]];
    }

    return result;
}

function load() {
    const raw = window.QUESTIONS_DATA;

    if (!raw) {
        throw new Error("QUESTIONS_DATA не знайдено. Перевірте data.js.");
    }

    if (Array.isArray(raw) && raw.length > 0 && Array.isArray(raw[0]?.sections)) {
        all = raw.flatMap((source) =>
            source.sections.flatMap((section) => section.questions.map((q) => norm(q, section.number, section.title))),
        );
    } else if (!Array.isArray(raw) && Array.isArray(raw.sections)) {
        all = raw.sections.flatMap((section) => section.questions.map((q) => norm(q, section.number, section.title)));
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
        throw new Error("Питань у data.js не знайдено.");
    }

    start();
}

function getPool(sectionNumbers) {
    const allowed = new Set(sectionNumbers);

    return all.filter((q) => allowed.has(q.section));
}

function pickQuestions(sectionNumbers, count) {
    const pool = getPool(sectionNumbers);

    if (pool.length < count) {
        throw new Error(`Недостатньо питань у категорії. ` + `Потрібно ${count}, доступно ${pool.length}.`);
    }

    return shuffle(pool).slice(0, count);
}

function start() {
    const pdr = pickQuestions(PDR_SECTIONS, QUESTIONS_PER_CATEGORY.pdr);

    const safety = pickQuestions(SAFETY_SECTIONS, QUESTIONS_PER_CATEGORY.safety);

    const vehicle = pickQuestions(VEHICLE_SECTIONS, QUESTIONS_PER_CATEGORY.vehicle);

    const firstAid = pickQuestions(FIRST_AID_SECTIONS, QUESTIONS_PER_CATEGORY.firstAid);

    quiz = shuffle([...pdr, ...safety, ...vehicle, ...firstAid]);

    if (quiz.length !== EXAM_SIZE) {
        throw new Error(`Помилка формування іспиту: ` + `отримано ${quiz.length} питань замість ${EXAM_SIZE}.`);
    }

    current = 0;

    chosen = Array(quiz.length).fill(null);

    startedAt = Date.now();

    clearInterval(timerId);

    timerId = setInterval(clock, 1000);

    render();
}

function clock() {
    const n = Math.floor((Date.now() - startedAt) / 1000);

    $("timer").textContent = String(Math.floor(n / 60)).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0");
}

function correct(i) {
    const n = quiz[i].correct_answer;

    return Number.isFinite(n) ? n - 1 : null;
}

function isCorrect(i) {
    return chosen[i] != null && correct(i) != null && chosen[i] === correct(i);
}

function render() {
    const q = quiz[current];
    const c = correct(current);

    $("meta").textContent = `Розділ ${q.section} · ${q.sectionTitle}`;

    $("questionNumber").textContent = `Питання ${q.number}`;

    $("questionText").textContent = q.text;

    const iw = $("imageWrap");
    const im = $("questionImage");

    if (q.image) {
        im.src = q.image;

        iw.classList.remove("hidden");

        im.onerror = () => iw.classList.add("hidden");
    } else {
        im.removeAttribute("src");

        iw.classList.add("hidden");
    }

    const ae = $("answers");

    ae.innerHTML = "";

    q.answers.forEach((text, i) => {
        const b = document.createElement("button");

        b.className = "answer";

        b.textContent = `${i + 1}) ${text}`;

        if (chosen[current] != null) {
            b.disabled = true;

            if (i === c) {
                b.classList.add("correct");
            }

            if (i === chosen[current] && i !== c) {
                b.classList.add("wrong");
            }
        } else {
            b.onclick = () => {
                chosen[current] = i;
                render();
            };
        }

        ae.appendChild(b);
    });

    const f = $("feedback");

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

    const done = chosen.filter((x) => x != null).length;

    const score = chosen.filter((_, i) => isCorrect(i)).length;

    $("progressText").textContent = `Питання ${current + 1} з ${quiz.length}`;

    $("scoreText").textContent = `Правильних: ${score} / ${done}`;

    $("progressBar").style.width = ((current + 1) / quiz.length) * 100 + "%";

    $("prevBtn").disabled = current === 0;

    $("nextBtn").disabled = current === quiz.length - 1;

    nav();
}

function nav() {
    const n = $("questionNav");

    n.innerHTML = "";

    quiz.forEach((_, i) => {
        const b = document.createElement("button");

        b.className = "nav-dot";

        b.textContent = i + 1;

        if (i === current) {
            b.classList.add("current");
        }

        if (chosen[i] != null) {
            b.classList.add(isCorrect(i) ? "correct" : "wrong");
        }

        b.onclick = () => {
            current = i;
            render();
        };

        n.appendChild(b);
    });
}

$("prevBtn").onclick = () => {
    if (current > 0) {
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
