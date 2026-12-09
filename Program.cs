using Microsoft.AspNetCore.Mvc;

WebApplicationBuilder builder = WebApplication.CreateBuilder(args);
string port = Environment.GetEnvironmentVariable("PORT") ?? "8080";
builder.WebHost.UseUrls($"http://0.0.0.0:{port}");

// Enable CORS for frontend integration
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
        policy.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader());
});

WebApplication app = builder.Build();
app.UseCors();
app.UseDefaultFiles();
app.UseStaticFiles(); // Serves web frontend from wwwroot

// Health check endpoint for cloud hosting (e.g., Render)
app.MapGet("/health", () => Results.Ok(new { status = "healthy" }));

static List<Transaction> ApplyRunningBalances(List<Transaction> transactions, decimal settledBalance)
{
    decimal running = settledBalance;
    foreach (Transaction tx in transactions.OrderByDescending(t => t.Date).ThenBy(t => t.Id))
    {
        if (tx.IsPending)
        {
            tx.RunningBalance = null;
            continue;
        }
        tx.RunningBalance = running;
        running -= tx.Amount;
    }
    return transactions;
}

static List<BankAccount> BuildSeedAccounts()
{
    DateOnly today = DateOnly.FromDateTime(DateTime.UtcNow);
    string DaysAgo(int days) => today.AddDays(-days).ToString("yyyy-MM-dd");

    DateOnly prevMonth = today.AddMonths(-1);
    string PrevMonthDay(int day)
    {
        int clamped = Math.Min(day, DateTime.DaysInMonth(prevMonth.Year, prevMonth.Month));
        return new DateOnly(prevMonth.Year, prevMonth.Month, clamped).ToString("yyyy-MM-dd");
    }

    var flexTransactions = new List<Transaction>
    {
        // Pending card transactions
        new() { Id = 101, AccountId = "everyday", Merchant = "VEEZU",                 Category = "Transport", Amount = -7.70m,   Date = DaysAgo(0),  IsPending = true },
        new() { Id = 102, AccountId = "everyday", Merchant = "VEEZU",                 Category = "Transport", Amount = -6.20m,   Date = DaysAgo(0),  IsPending = true },
        new() { Id = 103, AccountId = "everyday", Merchant = "VEEZU",                 Category = "Transport", Amount = -6.10m,   Date = DaysAgo(0),  IsPending = true },
        // Settled transactions
        new() { Id = 1,   AccountId = "everyday", Merchant = "Tesco Extra",           Category = "Groceries", Amount = -54.20m,  Date = DaysAgo(1)  },
        new() { Id = 2,   AccountId = "everyday", Merchant = "Costa Coffee",          Category = "Dining",    Amount = -4.65m,   Date = DaysAgo(2)  },
        new() { Id = 3,   AccountId = "everyday", Merchant = "Arriva Bus Pass",       Category = "Transport", Amount = -18.50m,  Date = DaysAgo(3)  },
        new() { Id = 4,   AccountId = "everyday", Merchant = "Monthly Salary",        Category = "Income",    Amount = 2450.00m, Date = DaysAgo(4)  },
        new() { Id = 5,   AccountId = "everyday", Merchant = "Octopus Energy",        Category = "Utilities", Amount = -112.40m, Date = DaysAgo(5)  },
        new() { Id = 6,   AccountId = "everyday", Merchant = "Argos",                 Category = "Shopping",  Amount = -49.99m,  Date = DaysAgo(6)  },
        new() { Id = 7,   AccountId = "everyday", Merchant = "Sainsbury's Local",     Category = "Groceries", Amount = -31.85m,  Date = DaysAgo(9)  },
        new() { Id = 8,   AccountId = "everyday", Merchant = "Pizza Express",         Category = "Dining",    Amount = -38.40m,  Date = DaysAgo(12) },
        new() { Id = 9,   AccountId = "everyday", Merchant = "Severn Trent Water",    Category = "Utilities", Amount = -42.00m,  Date = DaysAgo(15) },
        new() { Id = 10,  AccountId = "everyday", Merchant = "Amazon UK",             Category = "Shopping",  Amount = -27.50m,  Date = DaysAgo(19) },
        new() { Id = 11,  AccountId = "everyday", Merchant = "West Midlands Railway", Category = "Transport", Amount = -14.80m,  Date = DaysAgo(23) },
        new() { Id = 12,  AccountId = "everyday", Merchant = "Aldi",                  Category = "Groceries", Amount = -46.10m,  Date = DaysAgo(26) },
        new() { Id = 13,  AccountId = "everyday", Merchant = "Cashback Reward",       Category = "Income",    Amount = 15.00m,   Date = DaysAgo(34) },
        new() { Id = 14,  AccountId = "everyday", Merchant = "Boots Pharmacy",        Category = "Shopping",  Amount = -19.25m,  Date = DaysAgo(38) }
    };

    var savingsTransactions = new List<Transaction>
    {
        new() { Id = 201, AccountId = "savings", Merchant = "04-00-75 12345678", Category = "Transfer", Amount = -50.00m,  Date = PrevMonthDay(26) },
        new() { Id = 202, AccountId = "savings", Merchant = "04-00-75 12345678", Category = "Income",   Amount = 500.00m,  Date = PrevMonthDay(22) },
        new() { Id = 203, AccountId = "savings", Merchant = "04-00-75 12345678", Category = "Income",   Amount = 0.70m,    Date = PrevMonthDay(22) },
        new() { Id = 204, AccountId = "savings", Merchant = "04-00-75 12345678", Category = "Income",   Amount = 5.30m,    Date = PrevMonthDay(22) },
        new() { Id = 205, AccountId = "savings", Merchant = "04-00-75 12345678", Category = "Income",   Amount = 0.86m,    Date = PrevMonthDay(22) },
        new() { Id = 206, AccountId = "savings", Merchant = "04-00-75 12345678", Category = "Income",   Amount = 13.45m,   Date = PrevMonthDay(21) },
        new() { Id = 207, AccountId = "savings", Merchant = "04-00-75 12345678", Category = "Income",   Amount = 3000.00m, Date = PrevMonthDay(14) },
        new() { Id = 208, AccountId = "savings", Merchant = "04-00-75 12345678", Category = "Income",   Amount = 3.55m,    Date = PrevMonthDay(14) }
    };

    var everydayAccount = new BankAccount
    {
        Id = "everyday",
        Name = "Everyday Account",
        AccountType = "Everyday",
        Kind = "current",
        SortCode = "04-00-75",
        AccountNumber = "12345678",
        AccountBalance = 1470.80m,
        AvailableBalance = 1450.80m,
        ArrangedOverdraft = "No arranged overdraft limit",
        InterestRate = null,
        Transactions = ApplyRunningBalances(flexTransactions, 1470.80m)
    };

    var savings = new BankAccount
    {
        Id = "savings",
        Name = "Savings Account",
        AccountType = "Flex Instant Saver",
        Kind = "savings",
        SortCode = "07-14-90",
        AccountNumber = "85828125",
        AccountBalance = 3473.86m,
        AvailableBalance = 3473.86m,
        ArrangedOverdraft = null,
        InterestRate = "2.3%",
        Transactions = ApplyRunningBalances(savingsTransactions, 3473.86m)
    };

    return new List<BankAccount> { everydayAccount, savings };
}

// In-memory data store simulation
var customers = new List<CustomerProfile>();
var demoAccounts = BuildSeedAccounts();

// 1. Customer Registration Endpoint
app.MapPost("/api/register",
    ([FromBody] RegisterRequest request) =>
    {
        string customerId = Guid.NewGuid().ToString("N")[..8];
        BankAccount primary = demoAccounts.First();
        var newCustomer = new CustomerProfile
        {
            Id = customerId,
            FullName = string.IsNullOrWhiteSpace(request.FullName) ? "Valued Member" : request.FullName,
            SortCode = primary.SortCode,
            AccountNumber = primary.AccountNumber,
            CurrentBalance = primary.AvailableBalance,
            Transactions = primary.Transactions.ToList()
        };
        customers.Add(newCustomer);
        return Results.Ok(new { message = "Registration successful", customerId = newCustomer.Id });
    });

// 2. Account Profile & Balance Retrieval Endpoint
app.MapGet("/api/account/{id}",
    (string id) =>
    {
        CustomerProfile? customer = customers.FirstOrDefault(c => c.Id == id);
        if (customer is null) return Results.NotFound(new { error = "Customer profile not found." });
        return Results.Ok(customer);
    });

// 3. Accounts List Endpoint
app.MapGet("/api/accounts", () =>
{
    var summaries = demoAccounts.Select(a => new
    {
        a.Id,
        a.Name,
        a.AccountType,
        a.Kind,
        a.SortCode,
        a.AccountNumber,
        a.AccountBalance,
        a.AvailableBalance,
        a.ArrangedOverdraft,
        a.InterestRate
    });
    return Results.Ok(new { accounts = summaries });
});

// 4. Individual Account Detail Endpoint
app.MapGet("/api/accounts/{accountId}", (string accountId) =>
{
    BankAccount? account = demoAccounts.FirstOrDefault(a =>
        a.Id.Equals(accountId, StringComparison.OrdinalIgnoreCase));
    if (account is null)
    {
        return Results.NotFound(new { error = "Account not found." });
    }

    DateOnly today = DateOnly.FromDateTime(DateTime.UtcNow);
    List<Transaction> pending = account.Transactions
        .Where(t => t.IsPending)
        .OrderByDescending(t => t.Date)
        .ThenBy(t => t.Id)
        .ToList();

    List<Transaction> posted = account.Transactions
        .Where(t => !t.IsPending)
        .OrderByDescending(t => t.Date)
        .ThenBy(t => t.Id)
        .ToList();

    bool hasCurrentMonthTransactions = posted.Any(t =>
        DateOnly.TryParse(t.Date, out DateOnly d) && d.Year == today.Year && d.Month == today.Month);

    return Results.Ok(new
    {
        account.Id,
        account.Name,
        account.AccountType,
        account.Kind,
        account.SortCode,
        account.AccountNumber,
        account.AccountBalance,
        account.AvailableBalance,
        account.ArrangedOverdraft,
        account.InterestRate,
        hasCurrentMonthTransactions,
        pendingTransactions = pending,
        postedTransactions = posted
    });
});

// 5. Analytics & Filtered Transactions Endpoint
app.MapGet("/api/transactions",
    (string? accountId, string? type, string? category, string? search, int? days) =>
    {
        IEnumerable<Transaction> source = string.IsNullOrWhiteSpace(accountId)
            ? demoAccounts.First(a => a.Id == "everyday").Transactions.Where(t => !t.IsPending)
            : demoAccounts
                .Where(a => a.Id.Equals(accountId, StringComparison.OrdinalIgnoreCase))
                .SelectMany(a => a.Transactions);

        List<Transaction> allSource = source.ToList();
        IEnumerable<Transaction> query = allSource;

        if (days.HasValue && days.Value > 0)
        {
            DateOnly cutoff = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(-days.Value);
            query = query.Where(t => DateOnly.TryParse(t.Date, out DateOnly txDate) && txDate >= cutoff);
        }

        if (!string.IsNullOrWhiteSpace(type) && !type.Equals("all", StringComparison.OrdinalIgnoreCase))
        {
            if (type.Equals("spending", StringComparison.OrdinalIgnoreCase))
            {
                query = query.Where(t => t.Amount < 0);
            }
            else if (type.Equals("income", StringComparison.OrdinalIgnoreCase))
            {
                query = query.Where(t => t.Amount > 0);
            }
        }

        if (!string.IsNullOrWhiteSpace(category) && !category.Equals("all", StringComparison.OrdinalIgnoreCase))
        {
            query = query.Where(t => t.Category.Equals(category, StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            string term = search.Trim();
            query = query.Where(t =>
                t.Merchant.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                t.Category.Contains(term, StringComparison.OrdinalIgnoreCase));
        }

        List<Transaction> filtered = query
            .OrderByDescending(t => t.Date)
            .ThenBy(t => t.Id)
            .ToList();

        decimal totalSpent = filtered.Where(t => t.Amount < 0).Sum(t => Math.Abs(t.Amount));
        decimal totalIncome = filtered.Where(t => t.Amount > 0).Sum(t => t.Amount);
        decimal netFlow = totalIncome - totalSpent;

        var breakdown = filtered
            .Where(t => t.Amount < 0)
            .GroupBy(t => t.Category)
            .Select(g =>
            {
                decimal catTotal = g.Sum(t => Math.Abs(t.Amount));
                decimal pct = totalSpent > 0 ? Math.Round((catTotal / totalSpent) * 100m, 1) : 0m;
                return new
                {
                    category = g.Key,
                    total = catTotal,
                    count = g.Count(),
                    percentage = pct
                };
            })
            .OrderByDescending(x => x.total)
            .ToList();

        List<string> categories = allSource
            .Select(t => t.Category)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .OrderBy(c => c)
            .ToList();

        return Results.Ok(new
        {
            totalCount = allSource.Count,
            filteredCount = filtered.Count,
            summary = new
            {
                totalSpent,
                totalIncome,
                netFlow
            },
            categories,
            breakdown,
            transactions = filtered
        });
    });

app.Run();

// Data Models & Records
public record RegisterRequest(string FullName);

public class CustomerProfile
{
    public string Id { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string SortCode { get; set; } = string.Empty;
    public string AccountNumber { get; set; } = string.Empty;
    public decimal CurrentBalance { get; set; }
    public List<Transaction> Transactions { get; set; } = new();
}

public class BankAccount
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string AccountType { get; set; } = string.Empty;
    public string Kind { get; set; } = "current";
    public string SortCode { get; set; } = string.Empty;
    public string AccountNumber { get; set; } = string.Empty;
    public decimal AccountBalance { get; set; }
    public decimal AvailableBalance { get; set; }
    public string? ArrangedOverdraft { get; set; }
    public string? InterestRate { get; set; }
    public List<Transaction> Transactions { get; set; } = new();
}

public class Transaction
{
    public int Id { get; set; }
    public string AccountId { get; set; } = "everyday";
    public string Merchant { get; set; } = string.Empty;
    public string Category { get; set; } = "General";
    public decimal Amount { get; set; }
    public string Date { get; set; } = string.Empty;
    public bool IsPending { get; set; }
    public decimal? RunningBalance { get; set; }
}
