const balanceEl = document.getElementById("balanceAmount");
const metaEl = document.getElementById("accountMeta");
const listEl = document.getElementById("transactionsList");
const refreshBtn = document.getElementById("refreshBtn");
const registerDemoBtn = document.getElementById("registerDemoBtn");

const monthlyIncomeInput = document.getElementById("monthlyIncomeInput");
const monthlyExpenseInput = document.getElementById("monthlyExpenseInput");
const calculateBtn = document.getElementById("calculateBtn");
const surplusOutput = document.getElementById("surplusOutput");

function formatGbp(amount) {
    return new Intl.NumberFormat("en-GB", {
        style: "currency",
        currency: "GBP"
    }).format(amount ?? 0);
}

function resetCalculator() {
    if (monthlyIncomeInput) monthlyIncomeInput.value = "";
    if (monthlyExpenseInput) monthlyExpenseInput.value = "";
    if (surplusOutput) {
        surplusOutput.textContent = "--";
        surplusOutput.classList.remove("surplus-negative");
    }
}

function renderProfile(profile) {
    if (!profile) return;
    const rawBalance = profile.currentBalance ?? profile.CurrentBalance ?? 0;
    balanceEl.textContent = formatGbp(rawBalance);
    const sortCode = profile.sortCode ?? profile.SortCode ?? "-- -- --";
    const accountNo = profile.accountNumber ?? profile.AccountNumber ?? "--------";
    const name = profile.fullName ?? profile.FullName ?? "Account";
    metaEl.textContent = `${name} · ${sortCode} · ${accountNo}`;

    const tx = profile.transactions ?? profile.Transactions ?? [];
    listEl.innerHTML = "";
    if (!tx.length) {
        listEl.innerHTML = `<li class="tx-empty">No transactions yet.</li>`;
    } else {
        for (const item of tx) {
            const li = document.createElement("li");
            const desc = item.description ?? item.Description ?? "Transaction";
            const amt = formatGbp(item.amount ?? item.Amount);
            li.textContent = `${desc} — ${amt}`;
            listEl.appendChild(li);
        }
    }
}

registerDemoBtn?.addEventListener("click", async () => {
    try {
        const res = await fetch("/api/register", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({fullName: "Bhanu Upadhyayula"})
        });

        if (!res.ok) {
            metaEl.textContent = `Register failed (${res.status})`;
            return;
        }

        const data = await res.json();
        renderProfile(data);
    } catch (err) {
        console.error("Failed to register demo customer:", err);
        metaEl.textContent = "Network error calling registration endpoint";
    }
});

refreshBtn?.addEventListener("click", () => {
    balanceEl.textContent = formatGbp(250);
    metaEl.textContent = "Preview Account · 04-00-75 · 12345678";
    listEl.innerHTML = "<li>Opening Balance — £250.00</li>";
    resetCalculator();
});

calculateBtn?.addEventListener("click", () => {
    const rawIncome = monthlyIncomeInput?.value.trim() ?? "";
    const rawExpenses = monthlyExpenseInput?.value.trim() ?? "";

    if (!rawIncome && !rawExpenses) {
        if (surplusOutput) {
            surplusOutput.textContent = "--";
            surplusOutput.classList.remove("surplus-negative");
        }
        return;
    }

    const income = Number(rawIncome) || 0;
    const expenses = Number(rawExpenses) || 0;
    const surplus = income - expenses;

    if (surplusOutput) {
        surplusOutput.textContent = formatGbp(surplus);
        surplusOutput.classList.toggle("surplus-negative", surplus < 0);
    }
});

resetCalculator();
