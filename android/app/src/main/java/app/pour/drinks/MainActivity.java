package app.pour.drinks;

import android.os.Bundle;
import android.view.Display;
import android.view.WindowManager;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        requestFastestDisplayMode();
    }

    @Override
    public void onResume() {
        super.onResume();
        // Coming back to the app can reset the window to the default 60 Hz.
        requestFastestDisplayMode();
    }

    /**
     * Asks the window for the fastest mode the screen offers, so a 90 or 120 Hz
     * phone does not stay at 60 Hz. Only modes with the current resolution are
     * used, and Android picks the closest one.
     */
    private void requestFastestDisplayMode() {
        Display display = getWindow().getDecorView().getDisplay();
        if (display == null) return;

        Display.Mode current = display.getMode();
        Display.Mode fastest = current;
        for (Display.Mode mode : display.getSupportedModes()) {
            boolean sameSize = mode.getPhysicalWidth() == current.getPhysicalWidth()
                    && mode.getPhysicalHeight() == current.getPhysicalHeight();
            if (sameSize && mode.getRefreshRate() > fastest.getRefreshRate()) {
                fastest = mode;
            }
        }

        WindowManager.LayoutParams attrs = getWindow().getAttributes();
        attrs.preferredDisplayModeId = fastest.getModeId();
        attrs.preferredRefreshRate = fastest.getRefreshRate();
        getWindow().setAttributes(attrs);
    }
}
