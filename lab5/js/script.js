class LoginData {
    constructor(login, email, password, weapon, agree) {
        this.login = login;
        this.email = email;
        this.password = password;
        this.weapon = weapon;
        this.agree = agree;
        this.createdAt = new Date();
    }
}

const form = document.getElementById("login-form");
const status = document.getElementById("form-status");
const fields = ["login", "email", "password", "weapon", "agree"]
    .map(name => form.elements.namedItem(name));
const submitButton = form.querySelector("button[type='submit']");
const initialHints = fields.map(field => document.getElementById(`${field.id}-hint`).textContent);

function showStatus(text, isError = false) {
    status.textContent = text;
    status.classList.toggle("form__status_error", isError);
}

// Каждое поле проверяется отдельно, а подсказка меняется при вводе.
function validateField(field) {
    let error = "";
    switch (field.name) {
        case "login":
            if (!field.value.trim()) error = "Введи логин.";
            break;
        case "email":
            if (!field.value.trim()) error = "Введи email.";
            else if (!field.checkValidity()) error = "Email введён неверно.";
            break;
        case "password":
            if (field.value.length < 6) error = "Пароль должен содержать не меньше 6 символов.";
            break;
        case "weapon":
            if (!Array.from(field.options).some(option => option.value === field.value)) {
                error = "Выбери любимое оружие.";
            }
            break;
        case "agree":
            if (!field.checked) error = "Нужно согласие на обработку данных.";
            break;
    }
    const hint = document.getElementById(`${field.id}-hint`);
    hint.textContent = error || "Данные корректны.";
    hint.classList.toggle("form__hint_error", Boolean(error));
    hint.classList.toggle("form__hint_valid", !error);
    field.setAttribute("aria-invalid", String(Boolean(error)));
    return !error;
}

fields.forEach(field => {
    const eventName = field.type === "checkbox" || field.tagName === "SELECT" ? "change" : "input";
    field.addEventListener(eventName, () => {
        validateField(field);
        showStatus("");
    });
});

form.addEventListener("submit", async event => {
    event.preventDefault();
    if (submitButton.disabled) return;

    // Проверяем все поля, в том числе те, которые пользователь не трогал.
    const results = fields.map(validateField);
    if (results.includes(false)) {
        showStatus("Исправь ошибки в форме.", true);
        fields[results.indexOf(false)].focus();
        return;
    }

    const data = new LoginData(
        form.elements.login.value.trim(), form.elements.email.value.trim(),
        form.elements.password.value, form.elements.weapon.value, form.elements.agree.checked
    );
    submitButton.disabled = true;
    fields.forEach(field => { field.disabled = true; });
    showStatus("Отправка данных...");

    try {
        const response = await fetch("http://127.0.0.1:8000/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
            signal: AbortSignal.timeout(10000)
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const result = await response.json();
        if (result.success !== true) throw new Error("Некорректный ответ сервера");

        showStatus("Данные успешно отправлены на сервер.");
        form.reset();
        fields.forEach((field, index) => {
            const hint = document.getElementById(`${field.id}-hint`);
            hint.textContent = initialHints[index];
            hint.classList.remove("form__hint_error", "form__hint_valid");
            field.removeAttribute("aria-invalid");
        });
    } catch (error) {
        showStatus(`Не удалось отправить данные: ${error.message}. Проверь запуск сервера.`, true);
    } finally {
        submitButton.disabled = false;
        fields.forEach(field => { field.disabled = false; });
    }
});
