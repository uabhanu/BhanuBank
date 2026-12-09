using Android.App;
using Android.Content.PM;
using Android.Content.Res;
using Android.Graphics;
using Android.Graphics.Drawables;
using Android.OS;
using Android.Views;
using Android.Webkit;
using Android.Widget;
using AndroidX.Core.View;
using AndroidX.Fragment.App;
using Color = Android.Graphics.Color;
using Configuration = Android.Content.Res.Configuration;
using Orientation = Android.Widget.Orientation;
using WebView = Android.Webkit.WebView;

namespace MockBankingApp.MockBankingApp.Android;

[Activity(
    Label = "Bhanu Bank",
    MainLauncher = true,
    Theme = "@style/BhanuBankSplashTheme",
    ConfigurationChanges = ConfigChanges.UiMode | ConfigChanges.Orientation | ConfigChanges.ScreenSize | ConfigChanges.KeyboardHidden)]
public class MainActivity : FragmentActivity
{
    private WebView? _webView;
    private LinearLayout? _offlineView;
    private FrameLayout? _splashView;
    private TextView? _splashBrandText;
    private TextView? _offlineBadge;
    private TextView? _offlineTitle;
    private TextView? _offlineMessage;
    private string _targetUrl = string.Empty;
    private bool _hasLoadError;
    private bool _splashDismissed;
    private long _splashShownAtMs;

    protected override void OnCreate(Bundle? savedInstanceState)
    {
        base.OnCreate(savedInstanceState);

        _targetUrl = BackendConfig.GetBaseUrl();

        var rootLayout = new FrameLayout(this)
        {
            LayoutParameters = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MatchParent,
                ViewGroup.LayoutParams.MatchParent)
        };

        _webView = new WebView(this)
        {
            LayoutParameters = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MatchParent,
                ViewGroup.LayoutParams.MatchParent)
        };
        _webView.Settings.JavaScriptEnabled = true;
        _webView.Settings.DomStorageEnabled = true;
        _webView.AddJavascriptInterface(new BiometricBridge(this, _webView), "BhanuBiometrics");
        _webView.SetWebViewClient(new ResilientWebViewClient(this));

        _offlineView = BuildOfflineOverlay();
        _offlineView.Visibility = ViewStates.Gone;

        _splashView = BuildSplashOverlay();
        _splashShownAtMs = SystemClock.UptimeMillis();
        _splashDismissed = false;

        rootLayout.AddView(_webView);
        rootLayout.AddView(_offlineView);
        rootLayout.AddView(_splashView);

        SetContentView(rootLayout);
        ApplyNativeTheme(IsSystemDarkMode());

        _hasLoadError = false;
        _webView.LoadUrl(_targetUrl);
    }

    public override void OnConfigurationChanged(Configuration newConfig)
    {
        base.OnConfigurationChanged(newConfig);
        bool isDark = IsSystemDarkMode(newConfig);
        ApplyNativeTheme(isDark);
        SyncWebTheme(isDark);
    }

    private bool IsSystemDarkMode(Configuration? config = null)
    {
        var current = config ?? Resources?.Configuration;
        if (current is null) return true;
        return (current.UiMode & UiMode.NightMask) == UiMode.NightYes;
    }

    private void ApplyNativeTheme(bool isDark)
    {
        Color bgColor = Color.ParseColor(isDark ? "#020617" : "#F8FAFC");
        Color webBgColor = Color.ParseColor(isDark ? "#020617" : "#F1F5F9");
        Color navBarColor = Color.ParseColor(isDark ? "#0F172A" : "#FFFFFF");
        Color primaryText = isDark ? Color.White : Color.ParseColor("#0F172A");
        Color mutedText = Color.ParseColor(isDark ? "#CBD5E1" : "#475569");
        Color badgeAccent = Color.ParseColor(isDark ? "#10B981" : "#059669");

        _webView?.SetBackgroundColor(webBgColor);
        _splashView?.SetBackgroundColor(bgColor);
        _splashBrandText?.SetTextColor(primaryText);

        _offlineView?.SetBackgroundColor(bgColor);
        _offlineBadge?.SetTextColor(badgeAccent);
        _offlineTitle?.SetTextColor(primaryText);
        _offlineMessage?.SetTextColor(mutedText);

        if (Window is not null)
        {
            Window.SetStatusBarColor(bgColor);
            Window.SetNavigationBarColor(navBarColor);

            var insetsController = WindowCompat.GetInsetsController(Window, Window.DecorView);
            if (insetsController is not null)
            {
                insetsController.AppearanceLightStatusBars = !isDark;
                insetsController.AppearanceLightNavigationBars = !isDark;
            }
        }
    }

    private void SyncWebTheme(bool isDark)
    {
        string theme = isDark ? "dark" : "light";
        _webView?.EvaluateJavascript($"if (window.applySystemTheme) window.applySystemTheme('{theme}');", null);
    }

    private FrameLayout BuildSplashOverlay()
    {
        var overlay = new FrameLayout(this)
        {
            LayoutParameters = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MatchParent,
                ViewGroup.LayoutParams.MatchParent)
        };

        var lockup = new LinearLayout(this)
        {
            Orientation = Orientation.Horizontal,
            LayoutParameters = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.WrapContent,
                ViewGroup.LayoutParams.WrapContent,
                GravityFlags.Center)
        };
        lockup.SetGravity(GravityFlags.CenterVertical);

        var logoView = new ImageView(this)
        {
            LayoutParameters = new LinearLayout.LayoutParams(DpToPx(44), DpToPx(44))
            {
                RightMargin = DpToPx(12)
            }
        };
        logoView.SetImageResource(global::MockBankingApp.Android.Resource.Drawable.bb_icon);

        _splashBrandText = new TextView(this)
        {
            Text = "Bhanu Bank",
            TextSize = 26f
        };
        _splashBrandText.SetTypeface(Typeface.DefaultBold, TypefaceStyle.Bold);

        lockup.AddView(logoView);
        lockup.AddView(_splashBrandText);
        overlay.AddView(lockup);

        return overlay;
    }

    private void DismissSplash(bool immediate)
    {
        if (_splashDismissed || _splashView is null) return;
        _splashDismissed = true;

        if (immediate)
        {
            _splashView.Visibility = ViewStates.Gone;
            return;
        }

        const long minDisplayMs = 800;
        long elapsed = SystemClock.UptimeMillis() - _splashShownAtMs;
        long delay = elapsed < minDisplayMs ? minDisplayMs - elapsed : 0;

        _splashView.PostDelayed(() =>
        {
            if (_splashView is null) return;
            _splashView.Animate()?
                .Alpha(0f)
                .SetDuration(250)
                .WithEndAction(new Java.Lang.Runnable(() =>
                {
                    if (_splashView is not null)
                    {
                        _splashView.Visibility = ViewStates.Gone;
                    }
                }))
                .Start();
        }, delay);
    }

    private LinearLayout BuildOfflineOverlay()
    {
        int pad = DpToPx(28);
        var container = new LinearLayout(this)
        {
            Orientation = Orientation.Vertical,
            LayoutParameters = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MatchParent,
                ViewGroup.LayoutParams.MatchParent)
        };
        container.SetGravity(GravityFlags.Center);
        container.SetPadding(pad, pad, pad, pad);

        var logoView = new ImageView(this)
        {
            LayoutParameters = new LinearLayout.LayoutParams(DpToPx(72), DpToPx(72))
            {
                Gravity = GravityFlags.Center,
                BottomMargin = DpToPx(12)
            }
        };
        logoView.SetImageResource(global::MockBankingApp.Android.Resource.Drawable.bb_icon);
        container.AddView(logoView);

        _offlineBadge = new TextView(this)
        {
            Text = "BHANU BANK",
            TextSize = 14f,
            Gravity = GravityFlags.Center
        };
        _offlineBadge.SetTypeface(Typeface.DefaultBold, TypefaceStyle.Bold);
        _offlineBadge.SetPadding(0, 0, 0, DpToPx(12));

        _offlineTitle = new TextView(this)
        {
            Text = "Unable to connect right now",
            TextSize = 22f,
            Gravity = GravityFlags.Center
        };
        _offlineTitle.SetTypeface(Typeface.DefaultBold, TypefaceStyle.Bold);
        _offlineTitle.SetPadding(0, 0, 0, DpToPx(10));

        _offlineMessage = new TextView(this)
        {
            Text = "Check your internet connection or wait a moment if the cloud server is waking up, then tap Retry.",
            TextSize = 15f,
            Gravity = GravityFlags.Center
        };
        _offlineMessage.SetPadding(0, 0, 0, DpToPx(24));

        var retryButton = new Button(this)
        {
            Text = "Retry",
            TextSize = 16f
        };
        retryButton.SetTextColor(Color.White);
        retryButton.SetTypeface(Typeface.DefaultBold, TypefaceStyle.Bold);
        retryButton.SetPadding(DpToPx(32), DpToPx(12), DpToPx(32), DpToPx(12));

        var buttonBg = new GradientDrawable();
        buttonBg.SetColor(Color.ParseColor("#10B981"));
        buttonBg.SetCornerRadius(DpToPx(10));
        retryButton.Background = buttonBg;

        retryButton.Click += (_, _) =>
        {
            if (_webView is null || _offlineView is null) return;
            _hasLoadError = false;
            _offlineView.Visibility = ViewStates.Gone;
            _webView.Visibility = ViewStates.Visible;
            string? currentUrl = _webView.Url;
            if (!string.IsNullOrWhiteSpace(currentUrl) && !currentUrl.StartsWith("about:", StringComparison.OrdinalIgnoreCase))
            {
                _webView.Reload();
            }
            else
            {
                _webView.LoadUrl(_targetUrl);
            }
        };

        container.AddView(_offlineBadge);
        container.AddView(_offlineTitle);
        container.AddView(_offlineMessage);
        container.AddView(retryButton);

        return container;
    }

    private void ShowOfflineUi(string? detail = null)
    {
        _hasLoadError = true;
        DismissSplash(immediate: true);
        if (_offlineMessage is not null && !string.IsNullOrWhiteSpace(detail))
        {
            _offlineMessage.Text = $"We couldn't reach Bhanu Bank ({detail}). Tap Retry to try again.";
        }
        if (_offlineView is not null)
        {
            _offlineView.Visibility = ViewStates.Visible;
        }
        if (_webView is not null)
        {
            _webView.Visibility = ViewStates.Gone;
        }
    }

    private void ShowWebUi()
    {
        if (_hasLoadError) return;
        SyncWebTheme(IsSystemDarkMode());
        if (_offlineView is not null)
        {
            _offlineView.Visibility = ViewStates.Gone;
        }
        if (_webView is not null)
        {
            _webView.Visibility = ViewStates.Visible;
        }
        DismissSplash(immediate: false);
    }

    private int DpToPx(int dp) => (int)(dp * (Resources?.DisplayMetrics?.Density ?? 1f) + 0.5f);

    public override void OnBackPressed()
    {
        if (_webView is not null && _webView.CanGoBack() && _offlineView?.Visibility != ViewStates.Visible)
        {
            _webView.GoBack();
            return;
        }
        base.OnBackPressed();
    }

    protected override void OnDestroy()
    {
        _webView?.Destroy();
        _webView = null;
        base.OnDestroy();
    }

    private sealed class ResilientWebViewClient : WebViewClient
    {
        private readonly MainActivity _owner;

        public ResilientWebViewClient(MainActivity owner) => _owner = owner;

        public override void OnPageFinished(WebView? view, string? url)
        {
            base.OnPageFinished(view, url);
            _owner.ShowWebUi();
        }

        public override void OnReceivedError(WebView? view, IWebResourceRequest? request, WebResourceError? error)
        {
            base.OnReceivedError(view, request, error);
            if (request?.IsForMainFrame == true)
            {
                _owner.ShowOfflineUi(error?.Description?.ToString());
            }
        }

        public override void OnReceivedHttpError(WebView? view, IWebResourceRequest? request, WebResourceResponse? errorResponse)
        {
            base.OnReceivedHttpError(view, request, errorResponse);
            if (request?.IsForMainFrame == true && errorResponse is not null && errorResponse.StatusCode >= 500)
            {
                _owner.ShowOfflineUi($"HTTP {errorResponse.StatusCode}");
            }
        }
    }
}
