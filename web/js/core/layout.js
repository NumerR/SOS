// Каркас интерфейса: верхняя шапка-«остров» и футер — один компонент вместо
// копий разметки на каждой странице (остаток T3.1, ADR-0013).
//
// Зачем это здесь, а не в серверных шаблонах: страницы раздаёт либо Go-сервер
// (вариант A), либо GitHub Pages (вариант B), и partial-шаблон был бы правкой
// только половины раздачи. CSS при этом остаётся единственный: файл не меняет
// ни одного класса, ни одной вложенности вне каркаса.
//
// Раскладка: сверху горизонтальная навигация (бренд, ссылки страницы и
// инструменты справа), под ней колонка содержимого. При прокрутке шапка
// «сжимается» в компактную пилюлю-остров: класс .is-stuck ставит этот файл,
// геометрию и переходы описывает style.css (ADR-0039 сохранён: sticky,
// --header-h, гистерезис порогов).
//
// Страница задаёт себе несколько вещей атрибутами на <body>:
//   data-layout       — вариант навигации (ключ в PAGES ниже),
//   data-brand-sub    — подпись рядом с названием,
//   data-footer-note  — левая строка футера (если футер на странице есть),
//   data-footer-stack — правая строка футера (на главной отличается).
//
// Идентификаторы (#logoutBtn, #adminLink, #loginLink, #authLinks, #userAvatar,
// #userName, #userRole, #themeToggle) те же, что были в HTML: скрипты страниц
// и jsdom-сьюты к ним обращаются, и переименование стало бы поломкой
// интерфейса, а не рефакторингом.
(function (global) {
    "use strict";

    const SVG_ATTRS = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';

    const ICONS = {
        brand: '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
        calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
        shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
        home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
        pin: '<path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
        back: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
        logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
        menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    };

    // Значения по умолчанию — те же тексты, что стоят на главной.
    const DEFAULT_SUB = "Student OS · Go · SQLite";
    const DEFAULT_TITLE = "SOS";
    const DEFAULT_FOOTER_NOTE = "Design · Bronze / Graphite / Ivory";
    const DEFAULT_FOOTER_STACK = "Go · SQLite · Vanilla JS";

    // Варианты навигации. items — ссылки шапки; user — блок профиля справа;
    // logout — кнопка выхода рядом с переключателем темы. current — адрес
    // страницы, который помечается как «здесь».
    //
    // Поле id — не только атрибут разметки: scripts/check-frontend.mjs читает
    // именно его, чтобы сверить getElementById-мишени страниц с тем, что
    // объявляет компонент (обычный HTML-литерал тут был бы виден лучше, но
    // разметка-то генерируется).
    const PAGES = {
        index: {
            title: "Главная",
            current: "./",
            items: [
                { href: "./", label: "Главная" },
                { href: "schedule", label: "Расписание" },
                { href: "map", label: "Карта" },
                { href: "login", label: "Войти", id: "loginLink" },
                { href: "dashboard", label: "Кабинет", id: "indexDashboardLink", hidden: true },
            ],
        },
        login: {
            title: "Вход",
            current: "login",
            items: [
                { href: "./", label: "Главная" },
                { href: "schedule", label: "Расписание" },
                { href: "register", label: "Регистрация" },
            ],
        },
        register: {
            title: "Регистрация",
            current: "register",
            items: [
                { href: "./", label: "Главная" },
                { href: "schedule", label: "Расписание" },
                { href: "login", label: "Войти" },
            ],
        },
        schedule: {
            title: "Расписание",
            current: "schedule",
            items: [
                { href: "dashboard", label: "Кабинет" },
                { href: "schedule", label: "Расписание" },
                { href: "map", label: "Карта" },
                { href: "profile", label: "Профиль" },
                { href: "login", label: "Войти", id: "loginLink" },
            ],
        },
        dashboard: {
            title: "Кабинет",
            current: "dashboard",
            user: true,
            logout: true,
            items: [
                { href: "dashboard", label: "Кабинет" },
                { href: "schedule", label: "Расписание" },
                { href: "map", label: "Карта" },
                { href: "profile", label: "Профиль" },
                { href: "admin", label: "Админ", id: "adminLink", hidden: true },
            ],
        },
        map: {
            title: "Карта",
            current: "map",
            user: true,
            logout: true,
            items: [
                { href: "dashboard", label: "Кабинет" },
                { href: "schedule", label: "Расписание" },
                { href: "map", label: "Карта" },
                { href: "profile", label: "Профиль" },
            ],
        },
        profile: {
            title: "Профиль",
            current: "profile",
            user: true,
            logout: true,
            items: [
                { href: "dashboard", label: "Кабинет" },
                { href: "schedule", label: "Расписание" },
                { href: "map", label: "Карта" },
                { href: "profile", label: "Профиль" },
            ],
        },
        admin: {
            title: "Администрирование",
            current: "admin",
            user: true,
            logout: true,
            items: [
                { href: "dashboard", label: "Кабинет" },
                { href: "schedule", label: "Расписание" },
                { href: "map", label: "Карта" },
                { href: "profile", label: "Профиль" },
                { href: "admin", label: "Админ" },
            ],
        },
    };

    const SWATCHES = ["bronze", "graphite", "ivory", "sand", "surface"]
        .map((name) => `<span class="swatch ${name}"></span>`)
        .join("");

    // Свой local escape, а не GS.escapeHtml: файл подключается раньше common.js
    // и не имеет права зависеть от него — каркас нужен даже если API-слой ниже
    // упадёт. Значения берутся из атрибутов нашего же HTML, но атрибут —
    // произвольная строка, и экранировать её всё равно надо.
    function escapeText(value) {
        return String(value)
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll('"', "&quot;")
            .replaceAll("'", "&#039;");
    }

    function icon(name) {
        return `<svg ${SVG_ATTRS} aria-hidden="true">${ICONS[name]}</svg>`;
    }

    // Пункт шапки. Текущая страница помечается классом is-active (синяя
    // подложка + акцентный цвет текста, пара --accent/--teal-tint в
    // CONTRAST_PAIRS).
    function link(item, current) {
        const classes = ["header-link"];
        if (item.hidden) classes.push("hidden");
        if (item.href && item.href === current) classes.push("is-active");
        const id = item.id ? ` id="${item.id}"` : "";
        const mark = item.icon ? icon(item.icon) : "";
        // Ссылки ведут на страницы, а не в API, поэтому путь относительный:
        // под каталогом GitHub Pages "/login" указал бы не туда (ADR-0011).
        return `<a${id} href="${escapeText(item.href)}" class="${classes.join(" ")}"${classes.includes("is-active") ? ' aria-current="page"' : ""}>${mark}<span>${escapeText(item.label)}</span></a>`;
    }

    function navItems(items, current) {
        return items.map((item) => link(item, current)).join("\n");
    }

    function userBox() {
        return `<div class="header-user">
            <span class="avatar" id="userAvatar" aria-hidden="true">?</span>
            <span class="user-meta">
                <span class="user-name" id="userName">Загрузка…</span>
                <span class="user-role" id="userRole">—</span>
            </span>
        </div>`;
    }

    // Переключатель темы. Два значка в одной кнопке: какой показать, решает CSS
    // по data-theme на <html>, поэтому при загрузке страницы кнопка сразу
    // выглядит верно, не дожидаясь JS. aria-pressed и подпись обновляет
    // core/theme.js — он же ловит нажатие.
    function themeButton() {
        return `<button id="themeToggle" class="btn btn-icon theme-toggle" type="button"
            aria-label="Включить тёмную тему" aria-pressed="false" title="Включить тёмную тему">
            <svg class="icon-sun" ${SVG_ATTRS} aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
            <svg class="icon-moon" ${SVG_ATTRS} aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
        </button>`;
    }

    // Выход: значок с доступным именем. Подпись живёт в aria-label, потому что
    // в шапке кнопка стоит рядом с чипом пользователя и текстом заняла бы
    // вторую строку у того же имени.
    function logoutButton() {
        return `<button id="logoutBtn" class="btn btn-icon header-logout" type="button"
            aria-label="Выйти" title="Выйти">${icon("logout")}</button>`;
    }

    // ---------- шапка ----------

    function brandBlock(sub) {
        return `<a href="./" class="brand">
            <span class="brand-mark" aria-hidden="true">
                <svg ${SVG_ATTRS}>${ICONS.brand}</svg>
            </span>
            <span class="brand-text">
                <span class="brand-title">SOS</span>
                <span class="brand-sub">${escapeText(sub)}</span>
            </span>
        </a>`;
    }

    function headerInner(spec, sub) {
        const navId = spec.id || "headerNav";
        const nav = `<nav${spec.id ? ` id="${spec.id}"` : ` id="headerNav"`} class="header-nav" aria-label="Навигация страницы">
                ${navItems(spec.items || [], spec.current || "")}
            </nav>`;

        return `<div class="header-inner">
            <div class="header-bar">
                ${brandBlock(sub)}
                ${nav}
                <div class="header-tools">
                    ${themeButton()}
                    ${spec.user ? userBox() : ""}
                    ${spec.logout ? logoutButton() : ""}
                    <button id="navToggle" class="btn btn-icon nav-toggle" type="button"
                        aria-label="Открыть меню" aria-expanded="false" aria-controls="${navId}">
                        ${icon("menu")}
                    </button>
                </div>
            </div>
        </div>`;
    }

    function footerInner(note, stack) {
        return `<div class="container footer-row">
            <span class="footer-meta">${escapeText(note)}</span>
            <div class="swatches" aria-hidden="true">
                ${SWATCHES}
            </div>
            <span class="footer-meta">${escapeText(stack)}</span>
        </div>`;
    }

    // ---------- сжатие шапки при прокрутке (ADR-0039) ----------
    //
    // Порогов два, а не один: с одним (y > 24) на границе шапка раскрывалась и
    // складывалась обратно — само сжатие освобождает высоту документа,
    // содержимое поднимается, прокрутка оказывается ниже порога, и цикл
    // замыкается под колесом, которое человек просто крутит. Разрыв между 24 и
    // 12 больше шага любого тэкпада, поэтому расшатать его нечем.
    const STUCK_ON = 24;
    const STUCK_OFF = 12;
    const STUCK_CLASS = "is-stuck";

    // Фактическая высота расправленной шапки пишется в --header-h, из неё CSS
    // считает scroll-padding-block-start — иначе якорный переход (skip-link ведёт
    // в #main) приземляет первую строку содержимого за прилипшей шапкой.
    // Снимается она только с расправленной шапки и только когда переход
    // закончился (.3s в style.css + запас): замер посреди анимации давал
    // застывшие промежуточные значения.
    const MEASURE_AFTER = 360;

    function attachScrollCollapse(header) {
        const view = header.ownerDocument.defaultView;
        // Повторный render() (тесты, hot reload) не обязан вешать второй
        // слушатель на одну и ту же шапку.
        if (!view || header.dataset.collapsed) return;
        header.dataset.collapsed = "1";

        const root = header.ownerDocument.documentElement;
        let queued = false;
        let timer = 0;
        let lastHeight = -1;

        // В сжатом состоянии высота не пишется вовсе: в переменной остаётся
        // расправленная, а завышенная отдача якоря безопасна (остаётся запас),
        // заниженная — накрывает содержимое.
        const publishHeight = () => {
            if (header.classList.contains(STUCK_CLASS)) return;
            const height = header.offsetHeight;
            // Нулевой высоты в настоящем браузере не бывает; в jsdom раскладки
            // нет, и эта проверка оставляет в CSS запасное значение.
            if (height > 0 && height !== lastHeight) {
                lastHeight = height;
                root.style.setProperty("--header-h", `${height}px`);
            }
        };

        const schedulePublish = () => {
            view.clearTimeout(timer);
            timer = view.setTimeout(publishHeight, MEASURE_AFTER);
        };

        const sync = () => {
            queued = false;
            const y = view.scrollY || 0;
            const wasStuck = header.classList.contains(STUCK_CLASS);
            const stuck = wasStuck ? y > STUCK_OFF : y > STUCK_ON;
            // Обычный кадр прокрутки порога не пересёк — раскладку трогаем ровно
            // на границе, а не на каждом кадре.
            if (stuck === wasStuck) return;
            header.classList.toggle(STUCK_CLASS, stuck);
            if (!stuck) schedulePublish();
        };

        // passive + rAF: слушатель не мешает прокрутке и не вызывает раскладку на
        // каждое событие колеса.
        const onScroll = () => {
            if (queued) return;
            queued = true;
            view.requestAnimationFrame(sync);
        };

        view.addEventListener("scroll", onScroll, { passive: true });
        view.addEventListener("resize", schedulePublish);
        publishHeight();

        // ResizeObserver — потому что шапка доезжает до своей высоты позже, чем
        // мы её замеряем. Наблюдатель за самой шапкой ловит любой её рост — и
        // перенос строк, и подгрузившийся шрифт.
        if (typeof view.ResizeObserver === "function") {
            new view.ResizeObserver(schedulePublish).observe(header);
        }
    }

    // ---------- меню на узком экране ----------
    //
    // Ссылки шапки прячутся в выпадающий список (CSS под медиазапросом).
    // aria-expanded держит в курсе скринридер, Escape закрывает список.
    function attachNavToggle(header) {
        const toggle = document.getElementById("navToggle");
        if (!toggle || toggle.dataset.bound) return;
        toggle.dataset.bound = "1";

        const setOpen = (open) => {
            header.classList.toggle("nav-open", open);
            toggle.setAttribute("aria-expanded", open ? "true" : "false");
            toggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
        };

        toggle.addEventListener("click", () => {
            setOpen(!header.classList.contains("nav-open"));
        });

        header.querySelectorAll(".header-nav a").forEach((anchor) => {
            anchor.addEventListener("click", () => setOpen(false));
        });

        document.addEventListener("keydown", (event) => {
            if (event.key !== "Escape") return;
            if (!header.classList.contains("nav-open")) return;
            setOpen(false);
            toggle.focus();
        });

        // Переход на широкий экран закрывает список сам: там он и так виден
        // строкой, а класс .nav-open остался бы висеть в DOM.
        if (global.matchMedia) {
            const wide = global.matchMedia("(min-width: 901px)");
            if (typeof wide.addEventListener === "function") {
                wide.addEventListener("change", (event) => {
                    if (event.matches) setOpen(false);
                });
            }
        }
    }

    function render() {
        const body = document.body;
        if (!body) return { layout: "", header: false, footer: false };

        // Пустой <header>/<footer> в HTML — сигнал, что страницу уже отрисовали,
        // или заглушка, которую заполняем мы. Повторный вызов (тесты, hot
        // reload) не должен удваивать разметку.
        const key = body.dataset.layout || "";
        const spec = PAGES[key];
        const header = document.querySelector("header.site-header");
        const footer = document.querySelector("footer.site-footer");

        if (header && !header.dataset.filled) {
            if (!spec) {
                console.error(`core/layout.js: неизвестный data-layout="${key}" — навигация не отрисуется`);
            }
            header.innerHTML = headerInner(
                spec || { items: [], title: DEFAULT_TITLE },
                body.dataset.brandSub || DEFAULT_SUB,
            );
            header.dataset.filled = "1";
        }

        // Слушатели ставятся и когда шапка уже нарисована: повторный вызов
        // render() обязан вести себя так же, как первый.
        if (header) {
            attachScrollCollapse(header);
            attachNavToggle(header);
        }

        if (footer && !footer.dataset.filled) {
            footer.innerHTML = footerInner(
                body.dataset.footerNote || DEFAULT_FOOTER_NOTE,
                body.dataset.footerStack || DEFAULT_FOOTER_STACK,
            );
            footer.dataset.filled = "1";
        }

        return { layout: key, header: Boolean(header), footer: Boolean(footer) };
    }

    // Рисуем сразу: скрипт подключён в конце <body>, разметка страницы выше него
    // уже распарсена, а скрипты страниц — ниже и получают готовый каркас.
    render();

    global.GS = global.GS || {};
    global.GS.layout = {
        render,
        pages: PAGES,
        icons: ICONS,
    };
})(window);
