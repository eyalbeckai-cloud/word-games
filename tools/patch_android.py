"""Customizes the freshly generated Capacitor Android project of one app.
Usage: python3 tools/patch_android.py apps/<app> <versionCode>"""
import os, re, shutil, sys, glob
app, vcode = sys.argv[1], int(sys.argv[2])
A = os.path.join(app, 'android/app')
res = os.path.join(A, 'src/main/res')
# 1. icons + splash: drop Capacitor's defaults, copy ours
for f in glob.glob(res + '/drawable*/splash.png') + [res + '/drawable-v24/ic_launcher_foreground.xml', res + '/drawable/ic_launcher_background.xml']:
    if os.path.exists(f): os.remove(f)
shutil.copytree(os.path.join(app, 'res'), res, dirs_exist_ok=True)
# 2. AdMob application ID
admob = open(os.path.join(app, 'admob-app-id.txt')).read().strip()
sx = os.path.join(res, 'values/strings.xml'); s = open(sx, encoding='utf-8').read()
if 'admob_app_id' not in s: s = s.replace('</resources>', f'    <string name="admob_app_id">{admob}</string>\n</resources>')
open(sx, 'w', encoding='utf-8').write(s)
mf = os.path.join(A, 'src/main/AndroidManifest.xml'); m = open(mf, encoding='utf-8').read()
if 'gms.ads.APPLICATION_ID' not in m:
    m = m.replace('</application>', '        <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="@string/admob_app_id" />\n    </application>', 1)
open(mf, 'w', encoding='utf-8').write(m)
# 3. splash background on Android 12+
st = os.path.join(res, 'values/styles.xml'); t = open(st, encoding='utf-8').read()
t = t.replace('<item name="android:background">@drawable/splash</item>',
              '<item name="android:background">@drawable/splash</item>\n        <item name="windowSplashScreenBackground">@color/ic_launcher_background</item>\n        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>\n        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>', 1)
open(st, 'w', encoding='utf-8').write(t)
# 4. version
bg = os.path.join(A, 'build.gradle'); g = open(bg, encoding='utf-8').read()
g = re.sub(r'versionCode \d+', f'versionCode {vcode}', g, count=1)
g = re.sub(r'versionName "[^"]*"', f'versionName "1.0.{vcode}"', g, count=1)
open(bg, 'w', encoding='utf-8').write(g)
print('patched', app, 'versionCode', vcode, 'admob', admob)
