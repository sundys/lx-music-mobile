package com.lxmusic.mobile.qr;

// [FORK-QRSCAN] 自定义源扫码导入用的原生模块（仅 Android）
// 依赖 com.journeyapps:zxing-android-embedded，扫码界面由库自带的 CaptureActivity 提供

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;

import com.facebook.react.bridge.ActivityEventListener;
import com.facebook.react.bridge.BaseActivityEventListener;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.google.zxing.client.android.Intents;

public class QrScanModule extends ReactContextBaseJavaModule {
  private static final int REQUEST_CODE = 0x51A9;

  private final ReactApplicationContext reactContext;
  private Promise scanPromise;

  private final ActivityEventListener activityEventListener = new BaseActivityEventListener() {
    @Override
    public void onActivityResult(Activity activity, int requestCode, int resultCode, Intent data) {
      if (requestCode != REQUEST_CODE) return;

      Promise promise = scanPromise;
      scanPromise = null;
      if (promise == null) return;

      if (resultCode == Activity.RESULT_OK && data != null) {
        promise.resolve(data.getStringExtra(Intents.Scan.RESULT));
      } else {
        // 用户取消扫码，resolve null 让 JS 侧安静退出
        promise.resolve(null);
      }
    }
  };

  QrScanModule(ReactApplicationContext reactContext) {
    super(reactContext);
    this.reactContext = reactContext;
    reactContext.addActivityEventListener(activityEventListener);
  }

  @Override
  public String getName() {
    return "QrScanModule";
  }

  @ReactMethod
  public void scan(String prompt, Promise promise) {
    if (scanPromise != null) {
      promise.reject("busy", "Another scan is already running");
      return;
    }

    Activity activity = getCurrentActivity();
    if (activity == null) {
      promise.reject("no_activity", "No current activity");
      return;
    }

    // [FORK-QRSCAN] 使用固定竖屏的子类，避免库默认的 sensorLandscape
    Intent intent = new Intent(activity, QrCaptureActivity.class);
    // 库只在 action 匹配时才会读取 PROMPT_MESSAGE / SCAN_MODE 等参数
    intent.setAction(Intents.Scan.ACTION);
    // 只扫描二维码
    intent.putExtra(Intents.Scan.MODE, Intents.Scan.QR_CODE_MODE);
    // 扫码页顶部提示文字
    intent.putExtra(Intents.Scan.PROMPT_MESSAGE, prompt == null ? "" : prompt);
    intent.putExtra(Intents.Scan.BEEP_ENABLED, false);
    // 锁定屏幕方向，避免扫码过程中 Activity 重建
    intent.putExtra(Intents.Scan.ORIENTATION_LOCKED, true);

    scanPromise = promise;
    try {
      activity.startActivityForResult(intent, REQUEST_CODE);
    } catch (ActivityNotFoundException e) {
      scanPromise = null;
      promise.reject("no_scanner", e);
    } catch (Exception e) {
      scanPromise = null;
      promise.reject("start_failed", e);
    }
  }

  @Override
  public void invalidate() {
    reactContext.removeActivityEventListener(activityEventListener);
    Promise promise = scanPromise;
    scanPromise = null;
    if (promise != null) promise.resolve(null);
    super.invalidate();
  }
}
