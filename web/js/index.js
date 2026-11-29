const VISITOR_NAME_KEY = "sos.visitorName";
const DEFAULT_VISITOR_NAME = "друг";

function cleanVisitorName(value) {
    return String(value || "").trim().replace(/\s+/g, " ").slice(0, 40);
}

document.addEventListener("DOMContentLoaded", async () => {
    const authLinks = document.getElementById("authLinks");
    const greetingName = document.getElementById("greetingName");
    const visitorName = document.getElementById("visitorName");
    const greetBtn = document.getElementById("greetBtn");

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

        if (authLinks && user) {
            // Ссылки относительные — как src у скриптов: под каталогом GitHub
            // Pages абсолютный "/schedule" уходит в корень домена, где страниц нет.
            authLinks.innerHTML = `
                <a href="schedule" class="btn btn-secondary">Расписание</a>
                <a href="dashboard" class="btn">Личный кабинет</a>
                <button id="logoutTop" class="btn btn-secondary">Выйти</button>
            `;

            GS.bindLogout("logoutTop", GS.api.homePath());
        }
    } catch (error) {
        // Пользователь не авторизован — оставляем ссылки на вход и регистрацию.
    }
});
