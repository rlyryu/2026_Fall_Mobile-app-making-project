# 자동 체크: 실제 기기 데이터로 바꾸는 방법

과제 버전은 **Expo Go**에서 돌아가야 해서, 삼성 헬스(Health Connect)와 사용 기록(UsageStatsManager) 대신
**같은 모양의 데이터를 만드는 임시 모듈**을 연결해 두었다. 이 문서는 그 임시 모듈을 실제 모듈로 바꾸는 절차다.
바꾸고 나면 앱은 **개발 빌드에서만** 동작한다(Expo Go 불가).

## 지금 구조

```
src/lib/wake-screen.ts         판정 로직 (순수 함수, 테스트 있음)
src/integrations/
  types.ts                     SleepSource / ScreenSource 인터페이스
  native-shapes.ts             네이티브가 주는 모양 + 변환기 (실제·가짜 공용)
  simulated/                   ← 과제 버전: 가짜 Health Connect, 가짜 화면 이벤트
  run-auto-checks.ts           어제·오늘 평가 후 source='auto'로 저장
  index.ts                     getIntegrations()  ← 여기서 실제/가짜를 고른다
```

가짜 모듈은 실제 모듈과 **같은 호출 모양, 같은 반환 모양**을 따른다.

| 역할 | 가짜 (`simulated/fake-modules.ts`) | 실제 |
|---|---|---|
| 수면 | `readRecords('SleepSession', { timeRangeFilter })` → `{ records: SleepSessionRecord[] }` | `react-native-health-connect`의 같은 함수 |
| 화면 | `queryScreenEvents(begin, end)` → `{ eventType, timeStamp }[]` (15/16/17/18/26/27) | 로컬 모듈 `modules/screen-events` |

변환기(`sleepRecordsToSessions`, `usageEventsToScreenEvents`)와 그 뒤의 판정 로직은 그대로 쓴다.

## 바꾸는 절차

1. **의존성:** `npx expo install expo-dev-client react-native-health-connect expo-build-properties`
2. **app.json**
   ```json
   "plugins": [
     "react-native-health-connect",
     ["expo-build-properties", { "android": { "minSdkVersion": 26 } }]
   ],
   "android": { "permissions": ["android.permission.health.READ_SLEEP"] }
   ```
   compileSdk는 SDK 58 기본값(37)을 그대로 둔다. Android 14+의 권한 안내(rationale) 화면이 prebuild 결과
   `AndroidManifest.xml`에 들어갔는지 확인한다.
3. **로컬 모듈:** `npx create-expo-module@latest --local` → 이름 `screen-events`.
   - `AndroidManifest.xml`: `<uses-permission android:name="android.permission.PACKAGE_USAGE_STATS" tools:ignore="ProtectedPermissions"/>`
   - Kotlin 함수 3개 (스케치):
     ```kotlin
     Function("hasUsageAccess") {
       val ops = context.getSystemService(AppOpsManager::class.java)
       ops.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName) ==
         AppOpsManager.MODE_ALLOWED
     }
     Function("openUsageAccessSettings") {
       context.startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
     }
     AsyncFunction("queryScreenEvents") { begin: Double, end: Double ->
       val usm = context.getSystemService(UsageStatsManager::class.java)
       val events = usm.queryEvents(begin.toLong(), end.toLong()) ?: return@AsyncFunction null // 잠금 해제 전
       val keep = setOf(15, 16, 17, 18, 26, 27)
       val out = mutableListOf<Map<String, Any>>()
       val e = UsageEvents.Event()
       while (events.hasNextEvent()) {
         events.getNextEvent(e)
         if (e.eventType in keep) out.add(mapOf("eventType" to e.eventType, "timeStamp" to e.timeStamp.toDouble()))
       }
       out   // 패키지 이름은 넘기지 않는다. 로그도 남기지 않는다.
     }
     ```
4. **실제 구현 파일:** `src/integrations/native.ts`를 만들어 `simulated/index.ts`와 같은 모양으로 작성한다.
   가짜 모듈 자리에 `react-native-health-connect`와 `requireNativeModule('ScreenEvents')`를 넣는다.
   Health Connect는 `getSdkStatus()` / `initialize()` / `getGrantedPermissions()`로 상태를 판단한다.
5. **선택 지점:** `getIntegrations()`에서 `getUnsupportedReason()`이 null이면 실제 구현을 **`require()`로 늦게**
   불러온다. 파일 맨 위에서 import하면 Expo Go에서 바로 죽는다.
   ```ts
   if (getUnsupportedReason() === null) cached = require('./native').createNativeIntegrations();
   ```
   `getUnsupportedReason()`의 `'not_built'` 반환도 이때 지운다.
6. **빌드:** `npx expo run:android --device` (자동 생성되는 `android/` 폴더는 `.gitignore`에 추가).

## 폰에서 할 설정

1. 화면 잠금(PIN 등) 설정 — Health Connect 요구 사항.
2. 삼성 헬스 → 설정 → Health Connect → 동기화 켜기, 삼성 헬스에 Health Connect 권한 허용.
3. 앱의 "자동 체크 연결" 화면 → 수면 "권한 허용", 사용 기록 "설정 열기" → 이 앱 허용.

## 알려진 제약

- Health Connect는 처음 권한을 준 시점 기준 30일 전까지만 읽을 수 있다(어제·오늘만 쓰므로 문제없음).
- 삼성 헬스 → Health Connect 동기화가 늦을 수 있다. 그동안 결과는 `no_data`이고, 다음 포그라운드 때 다시 평가한다.
- `queryEvents`는 재부팅 후 첫 잠금 해제 전에는 null을 돌려준다. 이벤트는 며칠만 보관된다.
