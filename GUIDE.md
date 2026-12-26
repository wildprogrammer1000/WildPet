# WildPet 사용 및 배포 가이드

[프로젝트 소개](README.md) · [브라우저 체험](https://wildpet.seungjuh.com/)

## 설치와 사용

[설치 가이드](https://wildpet.seungjuh.com/#guide) · [운영체제별 설치 파일과 SHA-256 체크섬](https://github.com/wildprogrammer1000/WildPet/releases/tag/v0.1.1)

- **macOS** · Apple Silicon과 Intel용 앱 모두 Developer ID 서명과 Apple 공증을 마쳤습니다.
- **Windows** · x64, ARM64, x86용 설치 파일을 제공합니다. 게시자 서명이 없어 보안 경고가 나타날 수 있습니다.

### 펫 이동과 설정

펫을 드래그해 이동하고, 우클릭하거나 시스템 트레이 또는 메뉴 막대 아이콘을 눌러 설정합니다.

| 설정 | 선택지 |
| --- | --- |
| 캐릭터 | 새싹이(기본), 코디, 치즈, 모카 |
| 반응 기준 | CPU와 메모리 중 높은 값(기본), CPU, 메모리 |
| 최고 속도 | 초당 8타, 12타(기본), 16타 |
| 크기와 방향 | 50~200% 사이에서 25% 단위로 조절, 좌우 반전 |
| 실행 | 펫 표시, 위치 초기화, 로그인 시 자동 실행(기본 꺼짐), 재실행, 종료 |

캐릭터와 반응 설정, 크기, 방향은 재실행 후에도 유지됩니다. 정상 종료하거나 재실행할 때 마지막 위치를 저장합니다.

## 로컬 실행과 테스트

Node.js 22.18 이상, Rust stable, [Tauri 2 개발 환경](https://v2.tauri.app/start/prerequisites/)이 필요합니다.

```sh
npm ci
npm run tauri dev
```

실제 PC에 부하를 주지 않고 동작을 확인하려면 대신 `npm run dev`로 브라우저 미리보기를 실행하세요. CPU와 메모리 슬라이더로 **75% 전후의 모드 전환**을 확인할 수 있습니다. 브라우저에서는 모의 값을 직접 적용하며 데스크톱 앱의 설정은 바뀌지 않습니다.

```sh
npm test
cargo test --locked --manifest-path src-tauri/Cargo.toml
npm run build
```

## 애니메이션 제작과 검증

[원본 시안](./artwork/frames/concepts.png)에서 분리한 캐릭터를 부위별로 움직여 4종 × 2개 모드의 투명 배경 영상을 만듭니다. 각 영상은 2초, 24fps입니다. [생성 스크립트](./scripts/film.mjs)는 무손실 MKV를 다시 디코딩해 색상과 투명도가 원본과 일치하는지 검사한 뒤, 160×140 크기의 프레임 48개를 8열 6행 PNG로 묶습니다.

- FFmpeg(FFV1, libx264)를 설치하고 `npm run film`으로 시트와 미리보기를 다시 생성합니다. FFmpeg가 없으면 `npm test`에서 원본 렌더링 검사는 건너뜁니다.
- [프레임 미리보기](./artwork/WildPet-frames.html)와 [초기 도트 미리보기](./artwork/WildPet-preview.html)는 저장소를 내려받아 브라우저에서 열 수 있습니다. [비교 영상](./artwork/WildPet-frames.mp4)도 제공합니다.

## Windows 빌드 · macOS 서명 및 공증 · 웹 배포

**Windows** — [GitHub Actions](./.github/workflows/windows.yml)에서 버전 태그 푸시 또는 수동 실행으로 MSVC 타깃 3종을 빌드합니다. 실행 파일의 PE 헤더에서 대상 아키텍처를 확인한 뒤 NSIS 설치 파일을 아티팩트로 저장합니다.

**macOS** — Apple Silicon 개발 머신에서 두 아키텍처를 빌드합니다. 투명 창에 `macOSPrivateApi`를 사용하므로 Mac App Store 제출용이 아닌 직접 배포용 빌드입니다.

```sh
npm run tauri build -- --bundles app
rustup target add x86_64-apple-darwin
npm run tauri build -- --target x86_64-apple-darwin --bundles app
```

[로컬 패키징](./scripts/package-mac.sh)은 테스트용 임시 서명만 적용합니다. 직접 배포할 때는 Python 3과 Xcode CLI, Xcode에 로그인한 Apple 개발자 계정, Apple Development 인증서, 팀의 클라우드 Developer ID 서명 권한이 필요합니다. 인증서가 여러 개라면 `APPLE_DEVELOPMENT_IDENTITY`로 지정합니다.

```sh
./scripts/notarize-mac.sh submit arm64
./scripts/notarize-mac.sh submit x86_64
# Apple 처리 완료 후 실행합니다. 처리 중이면 해당 export만 나중에 재시도합니다.
./scripts/notarize-mac.sh export arm64
./scripts/notarize-mac.sh export x86_64
```

[공증 스크립트](./scripts/notarize-mac.sh)는 DMG에 담을 앱의 서명, 공증 티켓, Gatekeeper 승인과 아키텍처를 검증합니다. 결과는 `dist-release/notary/<arch>/`에 저장합니다. 다음 버전 제출 전 이전 작업 디렉터리를 별도로 보관하세요.

**소개 페이지** — [웹 미리보기](./web/)는 앱과 캐릭터 시트 및 타이핑 로직을 공유합니다. `npm run web:dev`로 개발하고 `npm run web:build`와 `npm run web:preview`로 배포본을 확인합니다. 설치 파일과 체크섬을 GitHub Releases에 게시하고 링크를 검증한 뒤 [Nginx](./deploy/wildpet.conf)에 `web/dist/`의 내용만 배포합니다. [Galmuri 글꼴](./web/public/LICENSE.txt)은 SIL OFL 1.1로 제공됩니다.
