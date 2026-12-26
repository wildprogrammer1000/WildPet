# <img src="src-tauri/icons/128x128.png" width="36" alt=""> WildPet

CPU와 메모리 사용률에 따라 애니메이션이 전환되는 **Windows·macOS용 데스크톱 펫**입니다. 작업 중에는 펫의 움직임으로 부하를 귀엽게 가늠할 수 있습니다.

**[설치 없이 체험](https://wildpet.seungjuh.com/)** · [다운로드](https://wildpet.seungjuh.com/#download) · [8초 시연 영상](artwork/WildPet-frames.mp4) · [사용 가이드](GUIDE.md)

![Tauri 2](https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-171717?logo=rust&logoColor=white)
![sysinfo](https://img.shields.io/badge/sysinfo-0.40-475569)
![React 19](https://img.shields.io/badge/React-19-20232A?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Canvas 2D](https://img.shields.io/badge/Canvas-2D-147765)

<img src="artwork/WildPet-frames.gif" width="432" alt="부하가 높아지면 새싹이, 코디, 치즈, 모카의 타이핑이 빨라지고 등 뒤에 불꽃이 피어오릅니다.">

**직접 확인하기** · [체험 페이지](https://wildpet.seungjuh.com/)에서 화살표로 캐릭터를 고르고 **열혈 모드**를 켜 보세요. 웹에서는 모의 부하로 두 동작을 비교합니다. 설치한 앱은 실제 사용률을 읽어 선택한 펫 한 마리를 움직입니다.

[기술 스택](#기술-스택) · [핵심 기능](#핵심-기능) · [아키텍처](#아키텍처) · [설계 결정](#설계-결정) · [로컬 실행](#로컬-실행)

## 기술 스택

| 영역 | 기술 | 역할 |
| --- | --- | --- |
| 데스크톱 | Tauri 2, Rust | 투명 창, 시스템 트레이, 자동 실행, 모니터별 위치 복원 |
| 시스템 측정 | sysinfo | CPU 사용률 조회, 물리 메모리 사용량과 총량으로 사용률 계산 |
| 화면 | React 19, TypeScript, Canvas 2D | 네이티브 설정 반영, 타이핑 속도 계산, 프레임 렌더링 |
| 애니메이션 제작 | Node.js, FFmpeg | 캐릭터별 무손실 영상 생성, 투명도 검증, PNG 시트 추출 |
| 빌드·배포 | GitHub Actions, Xcode, Vite, Nginx | Windows 설치 파일 빌드, Mac 앱 서명·공증, 정적 소개 페이지 배포 |

## 핵심 기능

- **부하에 따른 반응** — 기본적으로 CPU와 메모리 중 높은 값을 따릅니다. CPU나 메모리만 선택할 수도 있고, 최고 속도는 초당 8·12·16타 중에서 정합니다.
- **캐릭터 설정** — 4종의 캐릭터 중 원하는 캐릭터로 설정할 수 있습니다. 크기를 50%~200%로 조정하거나 좌우 반전을 적용할 수 있습니다.

## 아키텍처

```mermaid
flowchart LR
    OS[운영체제] -->|CPU · RAM| Rust[Rust · sysinfo]
    Menu[트레이 메뉴] -->|반응 기준 · 최고 속도| Rust
    Rust -->|Tauri IPC · sample| UI[React]
    UI -->|측정값| Stats[사용률 표시]
    UI -->|선택한 사용률| Motion[보정 · 타수 계산]
    Motion --> Canvas[Canvas 2D]
    Sheets[PNG 시트] --> Canvas
```

[React에서 약 1초마다 요청](src/main.tsx)하면 [Rust의 sample 명령](src-tauri/src/monitor.rs)이 측정값과 설정을 함께 반환합니다. 사용률은 외부 서버로 전송하지 않습니다. 화면을 그릴 때마다 운영체제에 다시 요청하지 않고, 마지막으로 계산한 타수와 경과 시간으로 다음 프레임을 결정합니다.

## 설계 결정

| 문제 | 구현 방식 | 검증 근거 |
| --- | --- | --- |
| CPU가 순간적으로 20%에서 80%로 뛰면? | 숫자는 80%로 표시하되 펫은 50%에 해당하는 속도로 반응합니다. [이전 보정값과의 차이](src/motion.ts)를 상승 시 절반, 하락 시 4분의 1씩 반영합니다. | [상승·하락 보정 테스트](tests/motion.test.mjs) |
| 보정된 사용률이 75%에 도달해 열혈 모드로 바뀌면? | 두 모션 모두 48프레임이지만 양발을 번갈아 치는 횟수는 2회와 6회입니다. 첫 장으로 돌아가지 않고 [현재 박자에 맞는 프레임](src/film.ts)을 찾아 같은 발을 연속으로 치지 않게 합니다. | [양발 순서와 반복 경계 테스트](tests/film.test.mjs) |
| 보조 모니터 구석에서 펫을 확대하면? | [가까운 화면 가장자리](src-tauri/src/size.rs)를 기준으로 창을 키우고, 음수 좌표를 포함한 작업 영역 안으로 위치를 조정합니다. | [모서리·보조 모니터 좌표 테스트](src-tauri/src/size.rs#L127) |
| 저장된 캐릭터가 더 이상 목록에 없다면? | Rust 메뉴와 웹이 [캐릭터 목록](src/characters.json)을 공유합니다. 저장된 ID가 유효하지 않으면 기본 캐릭터인 새싹이로 돌아갑니다. | [설정 복원 테스트](src-tauri/src/character.rs#L79) |

## 프로젝트 구조

| 경로 | 내용 |
| --- | --- |
| [src-tauri/src](src-tauri/src/) | 시스템 측정, 트레이 메뉴, 설정 저장, 창 제어 |
| [src](src/) · [tests](tests/) | React 화면, 모션 계산, 프레임 재생 및 테스트 |
| [artwork](artwork/) · [scripts](scripts/) | 캐릭터 시안, 프레임 시트, 제작·공증 스크립트 |
| [web](web/) · [deploy](deploy/) | 앱과 프레임 재생 코드를 공유하는 소개 페이지 및 Nginx 설정 |

## 로컬 실행

Node.js 22.18 이상, Rust stable과 [Tauri 2 개발 환경](https://v2.tauri.app/start/prerequisites/)이 필요합니다.

```sh
npm ci
npm run tauri dev
```

실제 PC에 부하를 주지 않고 확인하려면 두 번째 명령 대신 `npm run dev`로 [브라우저 미리보기](http://127.0.0.1:1420/)를 실행합니다. 반응 기준을 CPU로 바꾸고 슬라이더를 74%에서 75%로 올리면 열혈 모드로 전환됩니다.

<details>
<summary>테스트와 빌드</summary>

- `npm test` — 반응 곡선, 프레임 순서, 시트 크기와 픽셀 검증. FFmpeg가 없으면 원본 렌더링 검사는 건너뜁니다.
- `cargo test --locked --manifest-path src-tauri/Cargo.toml` — 실제 시스템 측정, 설정 복원, 창 크기와 좌표 검증
- `npm run build` — TypeScript 검사와 Vite 빌드

</details>
