(function () {
    const GBP = "\u00A3";

    const homeView = document.getElementById("homeView");
    const calculatorView = document.getElementById("calculatorView");
    const analyticsView = document.getElementById("analyticsView");
    const accountDetailView = document.getElementById("accountDetailView");
    const accountInfoView = document.getElementById("accountInfoView");
    const appBanner = document.querySelector(".bb-app-banner");
    const topBar = document.querySelector(".bb-top-bar");

    const navHomeTab = document.getElementById("navHomeTab");
    const navCalculatorTab = document.getElementById("navCalculatorTab");
    const navAnalyticsTab = document.getElementById("navAnalyticsTab");

    const bellBtn = document.getElementById("bellBtn");
    const editMenuBtn = document.getElementById("editMenuBtn");
    const editPopupMenu = document.getElementById("editPopupMenu");
    const dummyMenuButtonIds = [
        "dummyAccountHeadersBtn",
        "dummySlimTilesBtn",
        "dummyCustomiseBtn"
    ];

    const everydayCard = document.querySelector('[data-account-id="everyday"]');
    const savingsCard = document.querySelector('[data-account-id="savings"]');
    const everydayBalanceEl = document.getElementById("balanceAmount");
    const savingsBalanceEl = document.getElementById("savingsBalanceAmount");

    const acctBackBtn = document.getElementById("acctBackBtn");
    const acctHeaderTitle = document.getElementById("acctHeaderTitle");
    const acctHeaderSub = document.getElementById("acctHeaderSub");
    const acctCardName = document.getElementById("acctCardName");
    const acctCardBalance = document.getElementById("acctCardBalance");
    const acctCardSubtitle = document.getElementById("acctCardSubtitle");
    const acctMoreInfoBtn = document.getElementById("acctMoreInfoBtn");
    const acctActionsList = document.getElementById("acctActionsList");

    const acctSearchToggleBtn = document.getElementById("acctSearchToggleBtn");
    const acctFilterDrawer = document.getElementById("acctFilterDrawer");
    const acctSearchInput = document.getElementById("acctSearchInput");
    const acctCategorySelect = document.getElementById("acctCategorySelect");
    const acctTypePills = Array.from(document.querySelectorAll(".acct-type-pill"));
    const acctResetFilterBtn = document.getElementById("acctResetFilterBtn");
    const acctTransactionsContainer = document.getElementById("acctTransactionsContainer");

    const acctInfoBackBtn = document.getElementById("acctInfoBackBtn");
    const acctInfoName = document.getElementById("acctInfoName");
    const acctInfoRows = document.getElementById("acctInfoRows");
    const acctInfoExplainTitle = document.getElementById("acctInfoExplainTitle");
    const acctInfoExplainBody = document.getElementById("acctInfoExplainBody");

    const txDetailModal = document.getElementById("txDetailModal");
    const txModalMerchant = document.getElementById("txModalMerchant");
    const txModalAmount = document.getElementById("txModalAmount");
    const txModalRows = document.getElementById("txModalRows");
    const txModalCloseBtn = document.getElementById("txModalCloseBtn");
    const nwToast = document.getElementById("nwToast");

    if (!accountDetailView || !accountInfoView) return;

    const state = {
        accountsCache: new Map(),
        currentAccount: null,
        showOlderTransactions: false,
        filterOpen: false,
        search: "",
        type: "all",
        category: "all",
        toastTimer: null
    };

    function escapeHtml(value) {
        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function formatGbp(val) {
        const num = Math.abs(Number(val) || 0).toLocaleString("en-GB", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
        return `${GBP}${num}`;
    }

    function formatSignedGbp(val) {
        const num = Number(val) || 0;
        if (num > 0) return `+${formatGbp(num)}`;
        if (num < 0) return `-${formatGbp(num)}`;
        return formatGbp(0);
    }

    function formatDayHeader(isoDate) {
        if (!isoDate) return "";
        const d = new Date(`${isoDate}T00:00:00`);
        if (Number.isNaN(d.getTime())) return isoDate;
        const weekday = d.toLocaleDateString("en-GB", { weekday: "long" });
        const day = d.getDate();
        const month = d.toLocaleDateString("en-GB", { month: "short" });
        return `${weekday} ${day} ${month}`;
    }

    function hideToast() {
        if (!nwToast) return;
        nwToast.classList.remove("bb-toast-show");
        nwToast.classList.add("hidden");
        if (state.toastTimer) {
            clearTimeout(state.toastTimer);
            state.toastTimer = null;
        }
    }

    function showToastCard(badge, title, subtitle) {
        if (!nwToast) return;
        nwToast.innerHTML = `
            <span class="bb-toast-accent" aria-hidden="true"></span>
            <span class="bb-toast-icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="9"/>
                    <polyline points="12 7 12 12 15.5 14"/>
                </svg>
            </span>
            <span class="bb-toast-body">
                <span class="bb-toast-badge">${escapeHtml(badge)}</span>
                <strong class="bb-toast-title">${escapeHtml(title)}</strong>
                <span class="bb-toast-sub">${escapeHtml(subtitle)}</span>
            </span>
            <button type="button" class="bb-toast-close" aria-label="Dismiss">&times;</button>
        `;

        nwToast.querySelector(".bb-toast-close")?.addEventListener("click", (e) => {
            e.stopPropagation();
            hideToast();
        });

        nwToast.classList.remove("hidden", "bb-toast-show");
        void nwToast.offsetWidth;
        nwToast.classList.add("bb-toast-show");

        if (state.toastTimer) clearTimeout(state.toastTimer);
        state.toastTimer = setTimeout(hideToast, 3400);
    }

    function showComingSoon(featureName) {
        const label = (featureName || "This feature").replace(/\s+/g, " ").trim();
        showToastCard("COMING SOON", label, "This feature will be available in a future update.");
    }

    function showToast(message) {
        showToastCard("BHANU BANK", "Notice", message);
    }

    window.showComingSoon = showComingSoon;

    function closeHomePopupMenu() {
        editPopupMenu?.classList.add("hidden");
        editMenuBtn?.setAttribute("aria-expanded", "false");
    }

    function setMainChromeVisible(visible) {
        appBanner?.classList.toggle("hidden", !visible);
        topBar?.classList.toggle("hidden", !visible);
    }

    function closeAccountViews() {
        accountDetailView.classList.add("hidden");
        accountInfoView.classList.add("hidden");
        txDetailModal?.classList.add("hidden");
        setMainChromeVisible(true);
    }

    function buildActionIconSvg(kind) {
        if (kind === "transfer") {
            return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M7 16l-4-4 4-4"/><path d="M3 12h14"/><path d="M17 8l4 4-4 4"/><path d="M21 12H7"/></svg>`;
        }
        if (kind === "card") {
            return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>`;
        }
        if (kind === "goal") {
            return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>`;
        }
        return `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="18" cy="12" r="1.8"/></svg>`;
    }

    function openTxModal(tx) {
        if (!txDetailModal || !state.currentAccount) return;
        const isCredit = tx.amount > 0;
        txModalMerchant.textContent = tx.merchant || "Transaction";
        txModalAmount.textContent = formatSignedGbp(tx.amount);
        txModalAmount.className = `tx-modal-amount ${isCredit ? "tx-income" : "tx-expense"}`;

        const rows = [
            ["Account", state.currentAccount.name],
            ["Sort code & account", `${state.currentAccount.sortCode} ${state.currentAccount.accountNumber}`],
            ["Status", tx.isPending ? "Pending" : "Completed"],
            ["Date", formatDayHeader(tx.date)],
            ["Category", tx.category || "General"]
        ];
        if (!tx.isPending && tx.runningBalance !== null && tx.runningBalance !== undefined) {
            rows.push(["Account balance", formatGbp(tx.runningBalance)]);
        }

        txModalRows.innerHTML = rows
            .map(([k, v]) => `<div class="acct-info-row"><span class="acct-info-key">${k}</span><span class="acct-info-val">${v}</span></div>`)
            .join("");

        txDetailModal.classList.remove("hidden");
    }

    function populateFilterCategories(account) {
        if (!acctCategorySelect) return;
        const allTx = [...(account.pendingTransactions || []), ...(account.postedTransactions || [])];
        const cats = Array.from(new Set(allTx.map((t) => t.category || "General"))).sort();
        acctCategorySelect.innerHTML = `<option value="all">All categories</option>`;
        for (const cat of cats) {
            const opt = document.createElement("option");
            opt.value = cat;
            opt.textContent = cat;
            acctCategorySelect.appendChild(opt);
        }
        acctCategorySelect.value = cats.includes(state.category) ? state.category : "all";
    }

    function matchesActiveFilters(tx) {
        if (state.type === "spending" && tx.amount >= 0) return false;
        if (state.type === "income" && tx.amount <= 0) return false;
        if (state.category !== "all" && (tx.category || "General") !== state.category) return false;
        const term = state.search.trim().toLowerCase();
        if (term) {
            const hay = `${tx.merchant || ""} ${tx.category || ""}`.toLowerCase();
            if (!hay.includes(term)) return false;
        }
        return true;
    }

    function hasActiveFilters() {
        return state.search.trim().length > 0 || state.type !== "all" || state.category !== "all";
    }

    function renderAccountTransactions() {
        const account = state.currentAccount;
        if (!account || !acctTransactionsContainer) return;

        const filtering = hasActiveFilters();
        acctResetFilterBtn?.classList.toggle("hidden", !filtering);

        const pendingAll = account.pendingTransactions || [];
        const postedAll = account.postedTransactions || [];

        const pendingFiltered = pendingAll.filter(matchesActiveFilters);
        const postedFiltered = postedAll.filter(matchesActiveFilters);

        acctTransactionsContainer.innerHTML = "";

        if (
            account.kind === "savings" &&
            !account.hasCurrentMonthTransactions &&
            !state.showOlderTransactions &&
            !filtering
        ) {
            const emptyBox = document.createElement("div");
            emptyBox.className = "acct-info-banner";
            emptyBox.innerHTML = `
                <span class="acct-info-banner-icon" aria-hidden="true">i</span>
                <span>No transactions this month.</span>
            `;

            const olderBtn = document.createElement("button");
            olderBtn.type = "button";
            olderBtn.className = "btn-older-tx";
            olderBtn.textContent = "Find older transactions";
            olderBtn.addEventListener("click", () => {
                state.showOlderTransactions = true;
                renderAccountTransactions();
            });

            acctTransactionsContainer.appendChild(emptyBox);
            acctTransactionsContainer.appendChild(olderBtn);
            return;
        }

        if (pendingFiltered.length > 0) {
            const pendingWrap = document.createElement("div");
            pendingWrap.className = "acct-tx-group";

            const pendingHead = document.createElement("div");
            pendingHead.className = "acct-tx-group-head";
            pendingHead.innerHTML = `<span>Pending</span><span></span>`;
            pendingWrap.appendChild(pendingHead);

            for (const tx of pendingFiltered) {
                const row = document.createElement("button");
                row.type = "button";
                row.className = "acct-tx-row";
                const letter = (tx.merchant || "T").trim().charAt(0).toUpperCase();
                row.innerHTML = `
                    <span class="acct-tx-left-pending">
                        <span class="tx-letter-badge" aria-hidden="true">${letter}</span>
                        <span class="acct-tx-merchant">${tx.merchant}</span>
                    </span>
                    <span class="acct-tx-right">
                        <span class="acct-tx-amt ${tx.amount > 0 ? "tx-income" : "tx-expense"}">${formatSignedGbp(tx.amount)}</span>
                        <span class="acct-tx-chev" aria-hidden="true">&rsaquo;</span>
                    </span>
                `;
                row.addEventListener("click", () => openTxModal(tx));
                pendingWrap.appendChild(row);
            }

            acctTransactionsContainer.appendChild(pendingWrap);
        }

        if (postedFiltered.length > 0) {
            const groups = new Map();
            for (const tx of postedFiltered) {
                if (!groups.has(tx.date)) groups.set(tx.date, []);
                groups.get(tx.date).push(tx);
            }

            for (const [dateStr, items] of groups.entries()) {
                const groupWrap = document.createElement("div");
                groupWrap.className = "acct-tx-group";

                const dayBalance = items[0]?.runningBalance;
                const balText =
                    dayBalance !== null && dayBalance !== undefined ? formatGbp(dayBalance) : "";

                const head = document.createElement("div");
                head.className = "acct-tx-group-head";
                head.innerHTML = `
                    <span>${formatDayHeader(dateStr)}</span>
                    <span class="acct-tx-day-balance">${balText}</span>
                `;
                groupWrap.appendChild(head);

                for (const tx of items) {
                    const row = document.createElement("button");
                    row.type = "button";
                    row.className = "acct-tx-row";
                    const showLetter = account.kind === "current";
                    const letter = (tx.merchant || "T").trim().charAt(0).toUpperCase();

                    row.innerHTML = showLetter
                        ? `
                            <span class="acct-tx-left-pending">
                                <span class="tx-letter-badge" aria-hidden="true">${letter}</span>
                                <span class="acct-tx-text-stack">
                                    <span class="acct-tx-merchant">${tx.merchant}</span>
                                    <span class="acct-tx-sub">${tx.category}</span>
                                </span>
                            </span>
                            <span class="acct-tx-right">
                                <span class="acct-tx-amt ${tx.amount > 0 ? "tx-income" : "tx-expense"}">${formatSignedGbp(tx.amount)}</span>
                                <span class="acct-tx-chev" aria-hidden="true">&rsaquo;</span>
                            </span>
                        `
                        : `
                            <span class="acct-tx-text-stack">
                                <span class="acct-tx-merchant">${tx.merchant}</span>
                            </span>
                            <span class="acct-tx-right">
                                <span class="acct-tx-amt ${tx.amount > 0 ? "tx-income" : "tx-expense"}">${formatSignedGbp(tx.amount)}</span>
                                <span class="acct-tx-chev" aria-hidden="true">&rsaquo;</span>
                            </span>
                        `;
                    row.addEventListener("click", () => openTxModal(tx));
                    groupWrap.appendChild(row);
                }

                acctTransactionsContainer.appendChild(groupWrap);
            }
        }

        if (pendingFiltered.length === 0 && postedFiltered.length === 0) {
            const noneBox = document.createElement("div");
            noneBox.className = "acct-info-banner";
            noneBox.innerHTML = `
                <span class="acct-info-banner-icon" aria-hidden="true">i</span>
                <span>No transactions match your search or filter.</span>
            `;
            acctTransactionsContainer.appendChild(noneBox);
            return;
        }

        const endBanner = document.createElement("div");
        endBanner.className = "acct-info-banner acct-end-banner";
        endBanner.innerHTML = `
            <span class="acct-info-banner-icon" aria-hidden="true">i</span>
            <span>That's all your transactions so far.</span>
        `;
        acctTransactionsContainer.appendChild(endBanner);
    }

    function renderAccountDetail(account) {
        state.currentAccount = account;
        state.showOlderTransactions = false;
        state.filterOpen = false;
        state.search = "";
        state.type = "all";
        state.category = "all";

        if (acctSearchInput) acctSearchInput.value = "";
        acctFilterDrawer?.classList.add("hidden");
        acctTypePills.forEach((p) => p.classList.toggle("active", p.getAttribute("data-acct-type") === "all"));

        acctHeaderTitle.textContent = account.name;
        acctHeaderSub.textContent = `${account.sortCode} ${account.accountNumber}`;
        acctCardName.textContent = account.name;
        acctCardBalance.textContent = formatGbp(account.availableBalance);
        acctCardSubtitle.textContent =
            account.kind === "savings"
                ? `Interest rate: ${account.interestRate || "2.3%"}`
                : "Available";

        const actions =
            account.kind === "savings"
                ? [
                      { label: "Move money", icon: "transfer", onClick: () => showComingSoon("Move money") },
                      {
                          label: "Add savings goal",
                          icon: "goal",
                          onClick: () => {
                              closeAccountViews();
                              navCalculatorTab?.click();
                          }
                      },
                      { label: "More options", icon: "more", onClick: () => openAccountInfo() }
                  ]
                : [
                      { label: "Pay or move money", icon: "transfer", onClick: () => showComingSoon("Pay or move money") },
                      { label: "Manage cards", icon: "card", onClick: () => showComingSoon("Manage cards") },
                      { label: "More options", icon: "more", onClick: () => openAccountInfo() }
                  ];

        acctActionsList.innerHTML = "";
        for (const act of actions) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "acct-action-row";
            btn.innerHTML = `
                <span class="acct-action-icon" aria-hidden="true">${buildActionIconSvg(act.icon)}</span>
                <span class="acct-action-label">${act.label}</span>
            `;
            btn.addEventListener("click", act.onClick);
            acctActionsList.appendChild(btn);
        }

        populateFilterCategories(account);
        renderAccountTransactions();

        homeView?.classList.add("hidden");
        calculatorView?.classList.add("hidden");
        analyticsView?.classList.add("hidden");
        accountInfoView.classList.add("hidden");
        setMainChromeVisible(false);
        accountDetailView.classList.remove("hidden");

        navHomeTab?.classList.add("active");
        navCalculatorTab?.classList.remove("active");
        navAnalyticsTab?.classList.remove("active");
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function openAccountInfo() {
        const account = state.currentAccount;
        if (!account) return;

        acctInfoName.textContent = account.name;
        const rows = [
            ["Account number", account.accountNumber],
            ["Sort code", account.sortCode],
            ["Account balance", formatGbp(account.accountBalance)],
            ["Available balance", formatGbp(account.availableBalance)]
        ];

        if (account.kind === "savings") {
            rows.push(["Interest rate", `${account.interestRate || "2.3%"} AER / gross p.a.`]);
        } else {
            rows.push(["Arranged overdraft", account.arrangedOverdraft || "No arranged overdraft limit"]);
        }
        rows.push(["Account type", account.accountType || account.name]);

        acctInfoRows.innerHTML = rows
            .map(([k, v]) => `<div class="acct-info-row"><span class="acct-info-key">${k}</span><span class="acct-info-val">${v}</span></div>`)
            .join("");

        if (account.kind === "savings") {
            acctInfoExplainTitle.textContent = "Interest rate explained";
            acctInfoExplainBody.textContent =
                "Interest is calculated daily on your cleared balance and paid annually. Rates are variable and subject to account terms.";
        } else {
            acctInfoExplainTitle.textContent = "Available balance explained";
            acctInfoExplainBody.textContent =
                "This balance tells you how much money is available to spend now. It shows how much you have left after any pending transactions. It doesn't include an arranged overdraft.";
        }

        accountDetailView.classList.add("hidden");
        accountInfoView.classList.remove("hidden");
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    async function fetchAccountDetail(accountId) {
        if (state.accountsCache.has(accountId)) {
            return state.accountsCache.get(accountId);
        }
        const res = await fetch(`/api/accounts/${encodeURIComponent(accountId)}`, { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        state.accountsCache.set(accountId, data);
        return data;
    }

    async function openAccount(accountId) {
        try {
            const account = await fetchAccountDetail(accountId);
            renderAccountDetail(account);
        } catch {
            showToast("Unable to load account details right now.");
        }
    }

    async function hydrateHomeBalances() {
        try {
            const res = await fetch("/api/accounts", { cache: "no-store" });
            if (!res.ok) return;
            const data = await res.json();
            const list = Array.isArray(data.accounts) ? data.accounts : [];
            for (const acc of list) {
                if (acc.id === "everyday" && everydayBalanceEl && !everydayBalanceEl.textContent.includes("\u2022")) {
                    everydayBalanceEl.textContent = formatGbp(acc.availableBalance);
                }
                if (acc.id === "savings" && savingsBalanceEl && !savingsBalanceEl.textContent.includes("\u2022")) {
                    savingsBalanceEl.textContent = formatGbp(acc.availableBalance);
                }
            }
        } catch {
            // Leave current rendered balances if offline
        }
    }

    function wireAccountCard(cardEl, accountId) {
        if (!cardEl) return;
        cardEl.addEventListener("click", () => openAccount(accountId));
        cardEl.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                openAccount(accountId);
            }
        });
    }

    wireAccountCard(everydayCard, "everyday");
    wireAccountCard(savingsCard, "savings");

    // Wire Bell (Notifications) button to Coming Soon popup
    bellBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        closeHomePopupMenu();
        showComingSoon("Notifications");
    });

    // Wire Pencil menu placeholder items (leaving Hide balances & Lock with Face ID untouched)
    dummyMenuButtonIds.forEach((id) => {
        const btn = document.getElementById(id);
        if (!btn) return;
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            closeHomePopupMenu();
            const label = btn.textContent.replace(/\s+/g, " ").trim() || "Display option";
            showComingSoon(label);
        });
    });

    nwToast?.addEventListener("click", hideToast);

    acctBackBtn?.addEventListener("click", () => {
        closeAccountViews();
        homeView?.classList.remove("hidden");
        window.scrollTo({ top: 0, behavior: "smooth" });
    });

    acctMoreInfoBtn?.addEventListener("click", openAccountInfo);

    acctInfoBackBtn?.addEventListener("click", () => {
        accountInfoView.classList.add("hidden");
        accountDetailView.classList.remove("hidden");
        window.scrollTo({ top: 0, behavior: "smooth" });
    });

    acctSearchToggleBtn?.addEventListener("click", () => {
        state.filterOpen = !state.filterOpen;
        acctFilterDrawer?.classList.toggle("hidden", !state.filterOpen);
        if (state.filterOpen) acctSearchInput?.focus();
    });

    acctSearchInput?.addEventListener("input", () => {
        state.search = acctSearchInput.value;
        renderAccountTransactions();
    });

    acctCategorySelect?.addEventListener("change", () => {
        state.category = acctCategorySelect.value;
        renderAccountTransactions();
    });

    acctTypePills.forEach((pill) => {
        pill.addEventListener("click", () => {
            state.type = pill.getAttribute("data-acct-type") || "all";
            acctTypePills.forEach((p) => p.classList.toggle("active", p === pill));
            renderAccountTransactions();
        });
    });

    acctResetFilterBtn?.addEventListener("click", () => {
        state.search = "";
        state.type = "all";
        state.category = "all";
        if (acctSearchInput) acctSearchInput.value = "";
        if (acctCategorySelect) acctCategorySelect.value = "all";
        acctTypePills.forEach((p) => p.classList.toggle("active", p.getAttribute("data-acct-type") === "all"));
        renderAccountTransactions();
    });

    txModalCloseBtn?.addEventListener("click", () => txDetailModal?.classList.add("hidden"));
    txDetailModal?.addEventListener("click", (e) => {
        if (e.target === txDetailModal) txDetailModal.classList.add("hidden");
    });

    [navHomeTab, navCalculatorTab, navAnalyticsTab].forEach((tab) => {
        tab?.addEventListener("click", closeAccountViews);
    });

    hydrateHomeBalances();
})();
