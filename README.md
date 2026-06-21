# Flute Scale Fingering Correction

웹캠으로 양손 검지, 중지, 약지의 운지 상태를 인식하고 표준 플루트 운지와 비교해 한국어 교정 피드백을 제공하는 클라이언트 사이드 웹앱입니다.

## 실행

```powershell
cd flute-fingering-coach
npm start
```

브라우저에서 `http://localhost:4173`을 엽니다. 카메라 권한이 필요하므로 `localhost` 또는 HTTPS 환경에서 실행해야 합니다.

## 배포

Production URL: https://flute-fingering-coach.vercel.app

Vercel 프로젝트는 GitHub 저장소의 `main` 브랜치에 연결되어 있으며, `flute-fingering-coach/`를 Root Directory로 사용합니다. `main`에 push하면 production 배포가 자동으로 생성됩니다.

## 포함된 자료

- `flute-fingering-coach/`: 실제 웹앱
- `01 Source/`: 운지표 원본, 검증 페이지, 참고 이미지
- `플룻_운지교정_웹앱_바이브코딩_프롬프트.md`: 설계 프롬프트

## 검증

```powershell
cd flute-fingering-coach
npm run check
```
