# WildPet

![새싹이, 코디, 치즈, 모카의 평상시와 열혈 모드](./artwork/WildPet-frames.gif)

노트북 앞에 앉은 도트 고양이 네 마리 중 한 마리를 골라 데스크톱에 띄울 수 있습니다. 기본적으로 CPU와 메모리 사용률 중 높은 값에 맞춰 타이핑이 빨라집니다. 선택한 기준의 보정된 사용률이 75% 이상이면 눈매가 날카로워지고 등 뒤에서 불꽃이 피어오릅니다.

## 설치

[소개 및 설치 가이드](https://wildpet.seungjuh.com/) · [v0.1.1 릴리스](https://github.com/wildprogrammer1000/WildPet/releases/tag/v0.1.1)

- Windows: [x64](https://github.com/wildprogrammer1000/WildPet/releases/download/v0.1.1/WildPet-windows-x64.exe) · [ARM64](https://github.com/wildprogrammer1000/WildPet/releases/download/v0.1.1/WildPet-windows-arm64.exe) · [x86](https://github.com/wildprogrammer1000/WildPet/releases/download/v0.1.1/WildPet-windows-x86.exe)
- macOS: [Apple Silicon](https://github.com/wildprogrammer1000/WildPet/releases/download/v0.1.1/WildPet-macos-arm64.dmg) · [Intel](https://github.com/wildprogrammer1000/WildPet/releases/download/v0.1.1/WildPet-macos-x86_64.dmg)

Apple Silicon과 Intel용 Mac 앱 모두 Developer ID 서명과 Apple 공증을 마쳤습니다. Windows 설치 프로그램은 게시자 서명이 없어 보안 경고가 나타날 수 있습니다. [체크섬](https://github.com/wildprogrammer1000/WildPet/releases/download/v0.1.1/SHA256SUMS.txt)을 확인하세요.

## 사용법

- 고양이를 드래그해 옮기고, 마우스를 올려 CPU와 RAM 사용률을 확인합니다.
- 고양이를 우클릭하거나 메뉴 막대의 발바닥 아이콘을 눌러 **캐릭터 변경**에서 새싹이(기본), 코디, 치즈, 모카를 선택합니다. 마지막 선택은 재실행해도 유지됩니다.
- **펫 크기**에서 50~200%를 25% 단위로 선택합니다. 기본값은 100%이며 크기는 선택 즉시 저장됩니다.
- **반응 기준**에서 CPU와 메모리 중 높은 값(기본), CPU, 메모리 중 하나를 선택합니다.
- **최고 속도**에서 초당 8타(기존), 12타(기본), 16타를 선택합니다. 다음 측정부터 적용되며 두 설정 모두 재실행 후에도 유지됩니다.
- 같은 메뉴에서 **좌우 반전**을 켜면 노트북이 왼쪽으로 이동합니다. 다시 누르면 원래 방향으로 돌아오며, 선택한 방향은 재실행해도 유지됩니다.
- 우클릭 또는 메뉴 막대의 발바닥 아이콘으로 펫 표시, 위치 초기화, 로그인 시 자동 실행, 종료를 선택합니다. 자동 실행은 기본적으로 꺼져 있습니다.
- **WildPet 재실행**을 누르면 현재 위치를 저장하고 앱을 종료한 뒤 자동으로 다시 시작합니다. **WildPet 종료**는 위치를 저장하고 종료만 합니다. 이전 모니터가 없으면 주 화면 오른쪽 아래로 돌아옵니다.

## 개발

Node.js 22.18 이상, Rust stable 및 [Tauri 2 필수 환경](https://v2.tauri.app/start/prerequisites/)이 필요합니다.

```sh
npm ci
npm run tauri dev
```

- `npm run dev` — 브라우저 미리보기. 상단 그림으로 캐릭터를 바꾸고 슬라이더로 부하를 테스트합니다. 선택은 데스크톱 앱과 별도로 저장됩니다.
- `npm test` — 타수, 보간 및 도트 영역 테스트.
- `cargo test --manifest-path src-tauri/Cargo.toml` — 실제 시스템 수치 테스트.
- `npm run build` — TypeScript 검사와 Vite 빌드.
- `npm run tauri build -- --bundles app` — macOS 로컬 앱 빌드. 결과물은 [WildPet.app](./src-tauri/target/release/bundle/macos/WildPet.app)입니다.

## 동작

[Rust](./src-tauri/src/monitor.rs)에서 sysinfo로 약 1초마다 CPU와 물리 메모리 사용률을 읽습니다. 외부 서버로 전송하지 않습니다. 펫은 이전 보정값과 새 측정값의 차이를 상승 시 50%, 하락 시 25%씩 반영합니다. 처음 측정하거나 반응 기준을 바꾸면 새 측정값을 바로 사용합니다. [타자 속도](./src/motion.ts)는 선택한 사용률을 완만하게 보정한 비율(0~1)을 사용해 초당 0.8 + (최고 속도 − 0.8) × 비율² 타로 정합니다.

[캐릭터 목록](./src/characters.json)을 데스크톱 메뉴와 브라우저가 공유합니다. [프레임 재생기](./src/film.ts)는 선택한 고양이의 평상시·열혈 시트에서 각각 48장의 160×140 프레임을 읽습니다. 기본 표시 크기는 224×196이며 캐릭터를 바꿔도 타이핑 박자와 좌우 방향을 유지합니다.

macOS 투명 창을 위해 Tauri의 macOSPrivateApi를 사용합니다. Mac App Store 제출용 빌드가 아닙니다.

## 시안 기반 프레임 애니메이션

[프레임 미리보기](./artwork/WildPet-frames.html)는 네 마리의 일반·열혈 동작을 비교하는 독립 실행 HTML입니다. 브라우저에서는 CPU와 메모리의 모의 사용률, 반응 기준, 최고 속도를 조절할 수 있습니다. [기존 도트 미리보기](./artwork/WildPet-preview.html)도 같은 속도 규칙을 사용합니다. 미리보기 설정은 데스크톱 앱에 영향을 주지 않습니다.

- Node.js 22.18 이상과 FFmpeg(FFV1, libx264)가 있으면 `npm run film`으로 다시 생성할 수 있습니다.
- [원본 시안](./artwork/frames/concepts.png)에서 분리한 캐릭터를 부위별로 움직여 투명 배경의 무손실 MKV 8개(각 2초, 24fps)를 만듭니다. 영상을 디코딩해 색상과 투명도가 일치하는지 확인한 후 160×140 프레임을 8열 6행 PNG로 추출합니다.
- 미리보기와 [MP4](./artwork/WildPet-frames.mp4), [GIF](./artwork/WildPet-frames.gif)는 이 PNG에서 프레임을 읽습니다. 선택한 사용률 75%에서 시트를 전환하며, 좌우 앞발의 타이핑 순서는 유지합니다.

## 배포 파일과 소개 페이지

- Windows: [Actions](./.github/workflows/windows.yml)는 버전 태그 또는 수동 실행 시 MSVC 타깃 3종의 NSIS 설치 파일을 만듭니다. 앱의 PE 아키텍처를 검사한 뒤 아티팩트로 저장합니다.
- Apple Silicon 빌드 머신: 위 macOS 앱 빌드 후 `rustup target add x86_64-apple-darwin`, `npm run tauri build -- --target x86_64-apple-darwin --bundles app` 순서로 두 타깃을 빌드합니다. `./scripts/package-mac.sh`는 로컬 테스트용 임시 서명 전용입니다.
- [소개 페이지](./web/): 루트에서 `npm run web:dev`로 개발하고 `npm run web:build`와 `npm run web:preview`로 배포본을 확인합니다. 앱의 캐릭터 시트와 타이핑 로직을 공유하며, 미리보기는 모의 부하를 사용합니다. [Galmuri](./web/public/LICENSE.txt)는 SIL OFL 1.1로 제공됩니다.
- 설치 파일과 SHA256SUMS.txt를 GitHub Releases에 게시하고 링크를 확인한 뒤, [Nginx](./deploy/wildpet.conf)가 제공하는 경로에 `web/dist/`의 내용만 배포합니다. 별도 앱 서버가 필요 없습니다.

### macOS 직접 배포용 서명 및 공증

Xcode에서 Apple 개발자 계정에 로그인하고 Apple Development 인증서와 해당 팀의 클라우드 Developer ID 서명 권한을 준비합니다. 인증서가 여러 개라면 `APPLE_DEVELOPMENT_IDENTITY`로 사용할 개발 인증서를 지정합니다. Python 3과 Xcode CLI가 필요합니다.

```sh
./scripts/notarize-mac.sh submit arm64
./scripts/notarize-mac.sh submit x86_64
# Apple 처리 완료 후 실행합니다. processing 상태라면 해당 export만 나중에 재시도합니다.
./scripts/notarize-mac.sh export arm64
./scripts/notarize-mac.sh export x86_64
```

Xcode가 앱에 Developer ID 서명을 적용하고 공증 티켓을 첨부합니다. 스크립트가 앱의 서명, 티켓, Gatekeeper 승인과 아키텍처를 확인한 뒤 `dist-release/notary/<arch>/`에 배포용 DMG를 생성합니다. 공증 대상은 DMG 안의 앱입니다. 다음 버전을 제출하기 전에는 이전 작업 디렉터리를 별도로 보관하세요.
