package com.lxmusic.mobile.qr;

// [FORK-QRSCAN] 竖屏扫码页
// com.journeyapps.barcodescanner.CaptureActivity 在库自带的 AndroidManifest 里
// 声明为 android:screenOrientation="sensorLandscape"，直接使用会强制横屏；
// 这里用子类在应用清单中把方向固定为 portrait。

import com.journeyapps.barcodescanner.CaptureActivity;

public class QrCaptureActivity extends CaptureActivity {
}
