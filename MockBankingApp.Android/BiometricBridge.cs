using System;
using Android.OS;
using Android.Webkit;
using AndroidX.Biometric;
using AndroidX.Core.Content;
using AndroidX.Fragment.App;
using Java.Interop;

namespace MockBankingApp.MockBankingApp.Android
{
    internal sealed class BiometricBridge : Java.Lang.Object
    {
        private readonly FragmentActivity _activity;
        private readonly WebView _webView;

        public BiometricBridge(FragmentActivity activity, WebView webView)
        {
            _activity = activity ?? throw new ArgumentNullException(nameof(activity));
            _webView = webView ?? throw new ArgumentNullException(nameof(webView));
        }

        [JavascriptInterface]
        [Export("authenticate")]
        public void Authenticate()
        {
            _activity.RunOnUiThread(() =>
            {
                var manager = BiometricManager.From(_activity);
                int authenticators = BiometricManager.Authenticators.BiometricStrong
                                   | BiometricManager.Authenticators.BiometricWeak
                                   | BiometricManager.Authenticators.DeviceCredential;

                int canAuth = manager.CanAuthenticate(authenticators);
                if (canAuth != BiometricManager.BiometricSuccess)
                {
                    string reason = canAuth switch
                    {
                        BiometricManager.BiometricErrorNoHardware => "No biometric or screen lock hardware found on this device.",
                        BiometricManager.BiometricErrorHwUnavailable => "Biometric hardware is currently unavailable.",
                        BiometricManager.BiometricErrorNoneEnrolled => "No fingerprint, face, or device PIN is enrolled in Android Settings.",
                        _ => "Biometrics are not ready on this device."
                    };
                    NotifyWeb(false, reason);
                    return;
                }

                var executor = ContextCompat.GetMainExecutor(_activity);
                var callback = new AuthCallback(
                    onSuccess: () => NotifyWeb(true, "Verified with device biometrics."),
                    onError: message => NotifyWeb(false, message)
                );

                var prompt = new BiometricPrompt(_activity, executor, callback);
                var info = new BiometricPrompt.PromptInfo.Builder()
                    .SetTitle("Bhanu Bank Sign In")
                    .SetSubtitle("Use Fingerprint, Face ID, or Device PIN")
                    .SetAllowedAuthenticators(authenticators)
                    .Build();

                prompt.Authenticate(info);
            });
        }

        private void NotifyWeb(bool success, string message)
        {
            string escaped = (message ?? string.Empty)
                .Replace("\\", "\\\\")
                .Replace("'", "\\'")
                .Replace("\r", " ")
                .Replace("\n", " ");

            string js = $"window.onNativeBiometricResult && window.onNativeBiometricResult({(success ? "true" : "false")}, '{escaped}');";
            _activity.RunOnUiThread(() => _webView.EvaluateJavascript(js, null));
        }

        private sealed class AuthCallback : BiometricPrompt.AuthenticationCallback
        {
            private readonly Action _onSuccess;
            private readonly Action<string> _onError;

            public AuthCallback(Action onSuccess, Action<string> onError)
            {
                _onSuccess = onSuccess;
                _onError = onError;
            }

            public override void OnAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result)
            {
                base.OnAuthenticationSucceeded(result);
                _onSuccess();
            }

            public override void OnAuthenticationError(int errorCode, Java.Lang.ICharSequence errString)
            {
                base.OnAuthenticationError(errorCode, errString);
                _onError(errString?.ToString() ?? "Biometric sign-in cancelled.");
            }

            public override void OnAuthenticationFailed()
            {
                base.OnAuthenticationFailed();
                _onError("Biometric not recognised. Try again.");
            }
        }
    }
}
