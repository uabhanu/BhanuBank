using Android.App;
using Android.Runtime;

namespace MockBankingApp.MockBankingApp.Android;

#if DEBUG
[Application(UsesCleartextTraffic = true)]
#else
[Application(UsesCleartextTraffic = false)]
#endif
public sealed class MainApplication : Application
{
    public MainApplication(nint handle, JniHandleOwnership transfer)
        : base(handle, transfer)
    {
    }
}
