const VISITOR_NAME_KEY = "sos.visitorName";
const DEFAULT_VISITOR_NAME = "друг";

function cleanVisitorName(value) {
    return String(value || "").trim().replace(/\s+/g, " ").slice(0, 40);
}

document.addEventListener("DOMContentLoaded", async () => {
    const greetingName = document.getElementById("greetingName");
    const visitorName = document.getElementById("visitorName");
    const greetBtn = document.getElementById("greetBtn");
    const todayLabel = document.getElementById("todayLabel");

    // Подпись над приветствием — сегодняшняя дата. Без JS в ней остаётся
    // нейтральная строка из HTML, поэтому пустой подписи не бывает.
    if (todayLabel) {
        const now = new Date();
        const weekday = now.toLocaleDateString("ru-RU", { weekday: "long" });
        const date = now.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
        todayLabel.textContent = `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${date}`;
    }

    let storedName = "";
    try {
        storedName = cleanVisitorName(localStorage.getItem(VISITOR_NAME_KEY));
    } catch (error) {
        // Приватный режим или запрет хранилища: приветствие всё равно работает.
    }

    const paintGreeting = (value) => {
        if (greetingName) greetingName.textContent = cleanVisitorName(value) || DEFAULT_VISITOR_NAME;
    };

    if (visitorName) visitorName.value = storedName;
    paintGreeting(storedName);

    if (visitorName) {
        visitorName.addEventListener("input", () => paintGreeting(visitorName.value));
        visitorName.addEventListener("keydown", (event) => {
            if (event.key === "Enter" && greetBtn) greetBtn.click();
        });
    }

    if (greetBtn) {
        greetBtn.addEventListener("click", () => {
            const name = cleanVisitorName(visitorName ? visitorName.value : "");
            paintGreeting(name);
            if (!name) return;
            if (visitorName) visitorName.value = name;
            try {
                localStorage.setItem(VISITOR_NAME_KEY, name);
            } catch (error) {
                // Без хранилища имя остаётся в текущем приветствии.
            }
        });
    }

    try {
        // Гостю на лендинге 401 нужен «тихий»: редирект на вход сделал бы
        // первую страницу посещением в никуда.
        const user = await GS.fetchJSON("/api/auth/me", { on401: "throw" });

        if (user) {
            // Вошедшему главная показывает «Кабинет» в шапке и кнопку выхода
            // рядом с переключателем темы. Ссылки навигации уже нарисованы
            // каркасом (core/layout.js), поэтому менять их innerHTML не нужно.
            const dashboardLink = document.getElementById("indexDashboardLink");
            if (dashboardLink) dashboardLink.classList.remove("hidden");

            const tools = document.querySelector(".header-tools");
            if (tools && !document.getElementById("logoutTop")) {
                tools.insertAdjacentHTML(
                    "beforeend",
                    '<button id="logoutTop" class="btn btn-icon header-logout" type="button" aria-label="Выйти" title="Выйти">Выйти</button>',
                );
                GS.bindLogout("logoutTop", GS.api.homePath());
            }
        }
    } catch (error) {
        // Пользователь не авторизован — оставляем ссылки на вход и регистрацию.
    }
});
