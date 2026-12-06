const tableBody = document.getElementById("price-table-body");
const catalogStatus = document.getElementById("catalog-status");
const cards = document.querySelectorAll("[data-skin-id]");
const UPDATE_INTERVAL = 5 * 60 * 1000;
const priceFormat = new Intl.NumberFormat("ru-RU");
let loading = false;
let lastUpdate = null;

function renderSkins(skins) {
    const fragment = document.createDocumentFragment();
    skins.forEach(skin => {
        const row = document.createElement("tr");
        row.className = "price-table__row";
        [skin.name, skin.weapon, skin.rarity, priceFormat.format(skin.price)].forEach((value, index) => {
            const cell = document.createElement("td");
            cell.className = "price-table__cell";
            if (index === 2) cell.classList.add("price-table__cell_center");
            if (index === 3) cell.classList.add("price-table__cell_right");
            cell.textContent = value;
            row.append(cell);
        });
        fragment.append(row);
    });
    tableBody.replaceChildren(fragment);

    // Обновляем и цены карточек из ЛР4, чтобы они совпадали с таблицей.
    cards.forEach(card => {
        const skin = skins.find(item => item.id === card.dataset.skinId);
        card.querySelector(".skin-card__price").textContent = skin ? `${priceFormat.format(skin.price)} ₽` : "—";
        if (skin) {
            card.querySelector(".skin-card__name").textContent = skin.name;
            card.querySelector(".skin-card__art").textContent = skin.weapon;
            card.querySelector(".skin-card__meta span").textContent = skin.rarity;
        }
    });
}

function isValidSkin(skin) {
    return skin && [skin.id, skin.name, skin.weapon, skin.rarity].every(value => typeof value === "string")
        && Number.isFinite(skin.price) && skin.price >= 0;
}

async function loadSkins() {
    if (loading) return;
    loading = true;
    catalogStatus.classList.remove("catalog__status_error");
    catalogStatus.textContent = "Загрузка данных...";
    try {
        const response = await fetch("http://127.0.0.1:8000/skins", {
            method: "GET",
            cache: "no-store",
            signal: AbortSignal.timeout(10000)
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const result = await response.json();
        if (!Array.isArray(result.data) || !result.data.every(isValidSkin)) {
            throw new Error("Некорректный формат данных");
        }
        renderSkins(result.data);
        lastUpdate = new Date().toLocaleTimeString("ru-RU");
        catalogStatus.textContent = `Обновлено: ${lastUpdate}. Следующий запрос через 5 минут.`;
    } catch (error) {
        catalogStatus.classList.add("catalog__status_error");
        catalogStatus.textContent = `Ошибка загрузки: ${error.message}. ${lastUpdate ? `Сохранены данные от ${lastUpdate}.` : "Проверь запуск сервера."} Повторный запрос через 5 минут.`;
    } finally {
        loading = false;
    }
}

// Первый запрос при открытии страницы, остальные — раз в 5 минут.
loadSkins();
setInterval(loadSkins, UPDATE_INTERVAL);
