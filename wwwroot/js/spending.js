(function () {
    const CATEGORY_COLOURS = {
        Groceries: "#38BDF8",
        Utilities: "#F59E0B",
        Shopping: "#A78BFA",
        Dining: "#FB7185",
        Transport: "#34D399",
        Income: "#10B981",
        General: "#94A3B8"
    };

    const FALLBACK_TRANSACTIONS = (() => {
        const daysAgo = (d) => {
            const dt = new Date();
            dt.setDate(dt.getDate() - d);
            return dt.toISOString().slice(0, 10);
        };
        return [
            { id: 1,  merchant: "Tesco Extra",           category: "Groceries", amount: -54.20,  date: daysAgo(1)  },
            { id: 2,  merchant: "Costa Coffee",          category: "Dining",    amount: -4.65,   date: daysAgo(2)  },
            { id: 3,  merchant: "Arriva Bus Pass",       category: "Transport", amount: -18.50,  date: daysAgo(3)  },
            { id: 4,  merchant: "Monthly Salary",        category: "Income",    amount: 2450.00, date: daysAgo(4)  },
            { id: 5,  merchant: "Octopus Energy",        category: "Utilities", amount: -112.40, date: daysAgo(5)  },
            { id: 6,  merchant: "Argos",                 category: "Shopping",  amount: -49.99,  date: daysAgo(6)  },
            { id: 7,  merchant: "Sainsbury's Local",     category: "Groceries", amount: -31.85,  date: daysAgo(9)  },
            { id: 8,  merchant: "Pizza Express",         category: "Dining",    amount: -38.40,  date: daysAgo(12) },
            { id: 9,  merchant: "Severn Trent Water",    category: "Utilities", amount: -42.00,  date: daysAgo(15) },
            { id: 10, merchant: "Amazon UK",             category: "Shopping",  amount: -27.50,  date: daysAgo(19) },
            { id: 11, merchant: "West Midlands Railway", category: "Transport", amount: -14.80,  date: daysAgo(23) },
            { id: 12, merchant: "Aldi",                  category: "Groceries", amount: -46.10,  date: daysAgo(26) },
            { id: 13, merchant: "Cashback Reward",       category: "Income",    amount: 15.00,   date: daysAgo(34) },
            { id: 14, merchant: "Boots Pharmacy",        category: "Shopping",  amount: -19.25,  date: daysAgo(38) }
        ];
    })();

    const state = {
        allTransactions: [],
        type: "all",
        category: "all",
        days: "all",
        search: "",
        loaded: false
    };

    const spentTotalEl = document.getElementById("analyticsSpentTotal");
    const incomeTotalEl = document.getElementById("analyticsIncomeTotal");
    const netTotalEl = document.getElementById("analyticsNetTotal");
    const donutSvg = document.getElementById("spendingDonutSvg");
    const donutValueEl = document.getElementById("donutCenterValue");
    const donutLabelEl = document.getElementById("donutCenterLabel");
    const legendEl = document.getElementById("spendingLegend");
    const searchInput = document.getElementById("txSearchInput");
    const categorySelect = document.getElementById("txCategoryFilter");
    const daysSelect = document.getElementById("txDaysFilter");
    const typePills = Array.from(document.querySelectorAll(".filter-pill[data-type]"));
    const resetFiltersBtn = document.getElementById("resetFiltersBtn");
    const countLabelEl = document.getElementById("txFilterCount");
    const filteredListEl = document.getElementById("filteredTransactionsList");

    if (!donutSvg || !filteredListEl) return;

    function formatGbp(value) {
        const abs = Math.abs(Number(value) || 0).toLocaleString("en-GB", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
        return `\u00A3${abs}`;
    }

    function formatSignedGbp(value) {
        const num = Number(value) || 0;
        const prefix = num > 0 ? "+" : num < 0 ? "-" : "";
        return `${prefix}${formatGbp(num)}`;
    }

    function formatUkDate(isoDate) {
        if (!isoDate) return "";
        const parsed = new Date(`${isoDate}T00:00:00`);
        if (Number.isNaN(parsed.getTime())) return isoDate;
        return parsed.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    function getCategoryColour(category) {
        return CATEGORY_COLOURS[category] || CATEGORY_COLOURS.General;
    }

    function populateCategoryDropdown(transactions) {
        if (!categorySelect) return;
        const current = state.category;
        const categories = Array.from(new Set(transactions.map((t) => t.category || "General"))).sort();
        categorySelect.innerHTML = `<option value="all">All categories</option>`;
        for (const cat of categories) {
            const opt = document.createElement("option");
            opt.value = cat;
            opt.textContent = cat;
            categorySelect.appendChild(opt);
        }
        categorySelect.value = categories.includes(current) ? current : "all";
    }

    function getFilteredTransactions() {
        const now = new Date();
        now.setHours(0, 0, 0, 0);
        const searchTerm = state.search.trim().toLowerCase();

        return state.allTransactions
            .filter((tx) => {
                if (state.days !== "all") {
                    const limitDays = Number(state.days);
                    const txDate = new Date(`${tx.date}T00:00:00`);
                    const diffDays = (now - txDate) / (1000 * 60 * 60 * 24);
                    if (Number.isNaN(diffDays) || diffDays > limitDays) return false;
                }
                if (state.type === "spending" && tx.amount >= 0) return false;
                if (state.type === "income" && tx.amount <= 0) return false;
                if (state.category !== "all" && (tx.category || "General") !== state.category) return false;
                if (searchTerm) {
                    const hay = `${tx.merchant || ""} ${tx.category || ""}`.toLowerCase();
                    if (!hay.includes(searchTerm)) return false;
                }
                return true;
            })
            .sort((a, b) => (b.date || "").localeCompare(a.date || "") || (a.id - b.id));
    }

    function buildBreakdown(transactions) {
        const totals = new Map();
        let totalSpent = 0;

        for (const tx of transactions) {
            if (tx.amount >= 0) continue;
            const cat = tx.category || "General";
            const amt = Math.abs(tx.amount);
            totalSpent += amt;
            const existing = totals.get(cat) || { category: cat, total: 0, count: 0 };
            existing.total += amt;
            existing.count += 1;
            totals.set(cat, existing);
        }

        const items = Array.from(totals.values())
            .sort((a, b) => b.total - a.total)
            .map((item) => ({
                ...item,
                percentage: totalSpent > 0 ? Math.round((item.total / totalSpent) * 1000) / 10 : 0
            }));

        return { totalSpent, items };
    }

    function renderDonut(breakdown, totalSpent) {
        const radius = 78;
        const circumference = 2 * Math.PI * radius;

        let slicesSvg = `<circle class="donut-track" cx="110" cy="110" r="${radius}" />`;

        if (totalSpent > 0 && breakdown.length > 0) {
            let offset = 0;
            const gap = breakdown.length > 1 ? 2.5 : 0;

            for (const item of breakdown) {
                const segLength = Math.max((item.total / totalSpent) * circumference - gap, 1.5);
                const colour = getCategoryColour(item.category);
                const isSelected = state.category === item.category;
                const dimmed = state.category !== "all" && !isSelected;

                slicesSvg += `
                    <circle
                        class="donut-slice${isSelected ? " selected" : ""}${dimmed ? " dimmed" : ""}"
                        cx="110"
                        cy="110"
                        r="${radius}"
                        stroke="${colour}"
                        stroke-dasharray="${segLength.toFixed(2)} ${(circumference - segLength).toFixed(2)}"
                        stroke-dashoffset="${(-offset).toFixed(2)}"
                        data-category="${item.category}"
                        role="button"
                        tabindex="0"
                        aria-label="${item.category}: ${formatGbp(item.total)} (${item.percentage}%)"
                    />`;
                offset += (item.total / totalSpent) * circumference;
            }
        }

        donutSvg.innerHTML = `<g transform="rotate(-90 110 110)">${slicesSvg}</g>`;

        if (donutValueEl && donutLabelEl) {
            if (totalSpent <= 0) {
                donutValueEl.textContent = "\u00A30.00";
                donutLabelEl.textContent = "No spending";
            } else if (state.category !== "all" && breakdown.length === 1) {
                donutValueEl.textContent = formatGbp(breakdown[0].total);
                donutLabelEl.textContent = breakdown[0].category;
            } else {
                donutValueEl.textContent = formatGbp(totalSpent);
                donutLabelEl.textContent = "Total spent";
            }
        }

        donutSvg.querySelectorAll(".donut-slice").forEach((slice) => {
            const toggleSlice = () => {
                const cat = slice.getAttribute("data-category");
                if (!cat) return;
                state.category = state.category === cat ? "all" : cat;
                if (categorySelect) categorySelect.value = state.category;
                renderAll();
            };
            slice.addEventListener("click", toggleSlice);
            slice.addEventListener("keydown", (e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggleSlice();
                }
            });
        });
    }

    function renderLegend(breakdown) {
        if (!legendEl) return;
        if (!breakdown.length) {
            legendEl.innerHTML = `<div class="analytics-empty-note">No outgoing spending in this filter view.</div>`;
            return;
        }

        legendEl.innerHTML = "";
        for (const item of breakdown) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `legend-row${state.category === item.category ? " active" : ""}`;
            btn.innerHTML = `
                <span class="legend-left">
                    <span class="legend-dot" style="background:${getCategoryColour(item.category)}"></span>
                    <span class="legend-meta">
                        <span class="legend-name">${item.category}</span>
                        <span class="legend-sub">${item.count} ${item.count === 1 ? "item" : "items"} \u00B7 ${item.percentage.toFixed(1)}%</span>
                    </span>
                </span>
                <span class="legend-amount">${formatGbp(item.total)}</span>
            `;
            btn.addEventListener("click", () => {
                state.category = state.category === item.category ? "all" : item.category;
                if (categorySelect) categorySelect.value = state.category;
                renderAll();
            });
            legendEl.appendChild(btn);
        }
    }

    function renderTransactions(transactions) {
        const hasActiveFilter =
            state.type !== "all" ||
            state.category !== "all" ||
            state.days !== "all" ||
            state.search.trim().length > 0;

        if (resetFiltersBtn) {
            resetFiltersBtn.classList.toggle("hidden", !hasActiveFilter);
        }

        if (countLabelEl) {
            countLabelEl.textContent = `Showing ${transactions.length} of ${state.allTransactions.length} transactions`;
        }

        if (!transactions.length) {
            filteredListEl.innerHTML = `<li class="tx-empty">No transactions match your current filters.</li>`;
            return;
        }

        filteredListEl.innerHTML = "";
        for (const tx of transactions) {
            const li = document.createElement("li");
            li.className = "analytics-tx-item";
            const isIncome = tx.amount > 0;
            const cat = tx.category || "General";
            const colour = getCategoryColour(cat);

            li.innerHTML = `
                <div class="analytics-tx-left">
                    <span class="analytics-tx-merchant">${tx.merchant || "Transaction"}</span>
                    <span class="analytics-tx-meta">
                        <span class="category-chip">
                            <span class="legend-dot" style="background:${colour}"></span>
                            ${cat}
                        </span>
                        <span class="analytics-tx-date">${formatUkDate(tx.date)}</span>
                    </span>
                </div>
                <span class="analytics-tx-amount ${isIncome ? "tx-income" : "tx-expense"}">${formatSignedGbp(tx.amount)}</span>
            `;
            filteredListEl.appendChild(li);
        }
    }

    function renderAll() {
        const filtered = getFilteredTransactions();
        const totalSpent = filtered.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
        const totalIncome = filtered.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
        const netFlow = totalIncome - totalSpent;

        if (spentTotalEl) spentTotalEl.textContent = formatGbp(totalSpent);
        if (incomeTotalEl) incomeTotalEl.textContent = formatGbp(totalIncome);
        if (netTotalEl) {
            netTotalEl.textContent = formatSignedGbp(netFlow);
            netTotalEl.classList.toggle("kpi-negative", netFlow < 0);
            netTotalEl.classList.toggle("kpi-positive", netFlow >= 0);
        }

        const { items: breakdown } = buildBreakdown(filtered);
        renderDonut(breakdown, totalSpent);
        renderLegend(breakdown);
        renderTransactions(filtered);
    }

    async function loadTransactions(force = false) {
        if (state.loaded && !force) {
            renderAll();
            return;
        }

        try {
            const res = await fetch("/api/transactions", { cache: "no-store" });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            const list = Array.isArray(data.transactions) ? data.transactions : [];
            state.allTransactions = list.map((t) => ({
                id: t.id ?? t.Id ?? 0,
                merchant: t.merchant ?? t.Merchant ?? "Transaction",
                category: t.category ?? t.Category ?? "General",
                amount: Number(t.amount ?? t.Amount ?? 0),
                date: t.date ?? t.Date ?? ""
            }));
        } catch {
            state.allTransactions = FALLBACK_TRANSACTIONS;
        }

        state.loaded = true;
        populateCategoryDropdown(state.allTransactions);
        renderAll();
    }

    typePills.forEach((pill) => {
        pill.addEventListener("click", () => {
            state.type = pill.getAttribute("data-type") || "all";
            typePills.forEach((p) => p.classList.toggle("active", p === pill));
            renderAll();
        });
    });

    searchInput?.addEventListener("input", () => {
        state.search = searchInput.value;
        renderAll();
    });

    categorySelect?.addEventListener("change", () => {
        state.category = categorySelect.value;
        renderAll();
    });

    daysSelect?.addEventListener("change", () => {
        state.days = daysSelect.value;
        renderAll();
    });

    resetFiltersBtn?.addEventListener("click", () => {
        state.type = "all";
        state.category = "all";
        state.days = "all";
        state.search = "";
        if (searchInput) searchInput.value = "";
        if (categorySelect) categorySelect.value = "all";
        if (daysSelect) daysSelect.value = "all";
        typePills.forEach((p) => p.classList.toggle("active", p.getAttribute("data-type") === "all"));
        renderAll();
    });

    window.refreshAnalytics = () => loadTransactions(false);
    loadTransactions(false);
})();
