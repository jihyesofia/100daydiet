# 100-day Self Transformation PWA

## 배포 방법 (Vercel - 가장 쉬움)

### 1. GitHub에 올리기
1. https://github.com 에서 새 repository 생성
2. 이 폴더의 파일들을 업로드

### 2. Vercel에 배포
1. https://vercel.com 가입 (GitHub 계정으로 로그인)
2. "New Project" 클릭
3. GitHub repo 선택
4. Framework: Create React App 선택
5. "Deploy" 클릭
6. 완료! URL이 자동 생성됩니다 (예: your-app.vercel.app)

### 3. 아이폰에 앱 설치
1. 사파리에서 배포된 URL 접속
2. 하단 공유 버튼 (□↑) 탭
3. "홈 화면에 추가" 선택
4. 이름 확인 후 "추가"
5. 홈 화면에 앱 아이콘이 생겨요!

## 데이터 저장
- localStorage 사용 (브라우저 내부 저장소)
- 사파리 캐시를 지우지 않으면 데이터 유지
- "홈 화면에 추가"로 설치하면 사파리와 별도 저장 → 더 안전

## 파일 구조
```
├── public/
│   ├── index.html          # HTML 진입점
│   ├── manifest.json       # PWA 설정
│   ├── sw.js              # 오프라인 지원
│   ├── icon-192.png       # 앱 아이콘 (192px)
│   └── icon-512.png       # 앱 아이콘 (512px)
├── src/
│   ├── index.js           # React 진입점
│   └── App.js             # 메인 앱 컴포넌트
└── package.json
```
