# CLAUDE.md

<!-- PROMPTMANAGER:START:개발규칙 -->
# 개발 규칙
1. 프롬프트 후 작업을 시작하기 전에 작업리스트를 알려주고 시작하면 되는지 사용자의 확인 과정 거치기
2. 코드는 버그없이 완벽해야한다.
3. Error가 발생하면 즉시 개발자와 서로 의논해서 같이 협업하기
4. 코드는 간단하고 짧게 만든다.
5. 코드는 최대한 간소화한다.
<!-- PROMPTMANAGER:END:개발규칙 -->
## Core Philosophy

"프롬프트 매니저 (Prompt Manager)"는 AI 기반 개발에서 발생하는 핵심 문제를 해결합니다:
- **스파게티 코드 방지**: 코드가 복잡해질수록 AI조차 어디를 어떻게 수정할지 파악하기 어려워짐
- **개발 맥락 유지**: 어떤 프롬프트가 어떤 코드 변경을 만들어냈는지 추적
- **롤백 가능한 개발**: 언제든 이전 상태로 되돌아갈 수 있는 안전장치


# 화면구성
다음 항목들이 탭으로 구성되어있음.
- 프롬프트 : 내가 클로드코드에 명령한 프롬프트를 관리할 수 있고 해당 시점 이전으로 코드를 롤백할 수 있다. 프롬프트를 내릴 때마다 깃 커밋, 푸시한다.
- 규칙 : 프로젝트의 기본 작성 규칙을 정의해놓는다.
- 깃 상태 : 현재 깃 상태를 추적할 수 있고 해당 버전으로 선택하면 롤백이 가능하다.
- 주요기능(PRD)
- 프로젝트 상태
  - 작업목록을 리스트화할 수 있고 체크 하면 작업 완료이고, 편집도 가능하다.
  - 상단에 인풋 추가 항목을 주어서 쉽게 추가 수정 가능하다.
- 파일구조 : textarea로 구성해서 쉽게 편집 수정이 가능하다.

# 목표
1차 목표 : 화면 UI를 구성한다.
2차 목표 : 개발을 한다.

## Key Features

### 1. 프롬프트-Git 통합 관리
- 프롬프트 입력 시 자동으로 Git 커밋/푸시 실행
- 각 개발 단계별 프롬프트와 코드 변경사항을 매핑
- 특정 시점으로 코드와 프롬프트 히스토리를 함께 롤백

### 2. 실시간 개발 상태 추적
- 현재 프로젝트의 파일 구조, Git 상태, 작업 목록을 통합 관리
- Claude Code와의 대화 내역을 체계적으로 저장하고 검색
- 개발 진행 상황을 시각적으로 대시보드에 표시

### 3. 다중 프로젝트 지원
- 여러 프로젝트를 하나의 인터페이스에서 관리
- 각 프로젝트별 독립적인 프롬프트 히스토리와 설정
- 프로젝트간 설정과 규칙을 복사하여 재사용 가능

## Architecture Guidelines
```
promptmanager/
├── modules/               # 기능단 (비즈니스 로직)
│   ├── prompt-manager/    # 프롬프트 관리 모듈
│   ├── project-manager/   # 프로젝트 관리 모듈  
│   ├── task-manager/      # 작업 관리 모듈
│   └── git-integration/   # Git 통합 모듈
├── themes/                # 화면단 (UI 테마)
│   ├── prompt-manager/    # 프롬프트 관리 UI
│   ├── project-manager/   # 프로젝트 관리 UI
│   └── shared/           # 공통 UI 컴포넌트
├── data/                  # 실제 데이터 저장소
│   ├── prompts/          # 프롬프트 히스토리 (.md)
│   ├── projects/         # 프로젝트 설정 (.json)
│   ├── tasks/            # 작업 데이터 (.json)
│   └── git-history/      # Git 상태 (.json)
└── ui-mockup.html        # UI 목업 (개발 중)
```

# ui-mockup.html Design System

## Color Palette (Tailwind CSS v4)
- **Background**: `oklch(12% .01 240)` - 다크 베이스
- **Foreground**: `oklch(98% .01 240)` - 메인 텍스트
- **Primary**: `#d97757` (rgb(217, 119, 87)) - 액센트 컬러 (버튼, 강조)
- **Card**: `oklch(14% .01 240)` - 카드 배경
- **Muted**: `oklch(68% .01 240)` - 보조 텍스트
- **Border**: `oklch(16% .01 240)` - 경계선
- **Success**: `oklch(72% .2 142)` - 성공 상태

## Component Standards
- **버튼**: Primary 컬러 배경, 8px 둥근 모서리, 호버 효과
- **아웃라인 버튼**: Primary 컬러 라인, 8px 둥근 모서리, 호버 효과
- **인풋**: Card 배경, Border 컬러 테두리, 포커스 시 Primary 컬러
- **카드**: Card 배경, Border 테두리, 그림자 효과
- **네비게이션**: 사이드바 형태, 활성 상태 Primary/10 배경

## Current UI Status

### ✅ Completed Features (UI Mockup)
1. **대시보드 📊** - 개발 현황 통계, 최근 활동 타임라인
2. **파일 관리 📁** - 프로젝트 파일 트리, 파일 클릭 편집기 연동
3. **프롬프트 히스토리 💬** - 프롬프트-응답 페어 저장, 검색
4. **Git 연동 🔀** - Git 상태 표시, 커밋-프롬프트 매핑
5. **파일 편집기 ✏️** - 파일 내용 편집, 저장/되돌리기
6. **Claude 소통 🗣️** - 실시간 채팅 인터페이스
7. **프로젝트 관리 🚀** - 프로젝트 정보, 생성/복사/설정

### 🚧 Next Implementation Steps
1. **백엔드 API 개발** - Express.js RESTful API
2. **파일 기반 데이터 저장** - Markdown/JSON 저장 로직
3. **Git 통합 기능** - 자동 커밋/푸시, 롤백
4. **실제 CRUD 기능** - 프롬프트/작업/프로젝트 관리

## File Storage Strategy

### Data Format
- **Prompts**: Markdown files with YAML frontmatter
- **Projects**: JSON configuration files  
- **Tasks**: JSON with status and metadata
- **Git History**: JSON with commit-prompt mapping

### Benefits of File-Based Approach
- Version control friendly (모든 데이터가 Git으로 관리됨)
- Claude Code가 직접 읽고 수정 가능
- 외부 데이터베이스 dependency 없음
- 쉬운 백업 및 프로젝트 이동

## Important Instructions for Claude Code

1. **작업 전 확인**: 프롬프트 후 작업을 시작하기 전에 작업리스트를 알려주고 사용자의 확인을 받기
2. **코드 간소화**: 최대한 간단하고 짧게 작성
3. **UI 기준**: ui-mockup.html의 완성된 Tailwind CSS v4 디자인 시스템 활용
4. **구조 분리**: modules/(기능단)과 themes/(화면단) 명확히 구분
5. **파일 기반**: Markdown + JSON 조합으로 데이터 저장
6. **Git 연동**: 모든 주요 작업은 Git 커밋과 연동

현재 완성된 UI 목업을 바탕으로 실제 기능을 구현할 준비가 되어있습니다.

<!-- PROMPTMANAGER:START:프로젝트개요 -->
# 프롬프트 매니저 (Prompt Manager)

이 프로젝트는 Claude Code를 위한 프롬프트 매니저 및 프로젝트 매니저입니다.

## 주요 기능
- 프롬프트-Git 통합 관리
- 실시간 개발 상태 추적  
- 다중 프로젝트 지원
- 파일 기반 데이터베이스


이 프로젝트의 목표는 다른 프로젝트에서도 이 프롬프트 매니저를 통해서 개발진행상황을 쉽게 파악하고
클로드와 개발주체인 유저가 서로 소통을 할 수 있게 도와주는 도구입니다.
<!-- PROMPTMANAGER:END:프로젝트개요 -->

<!-- PROMPTMANAGER:START:프로젝트스펙 -->
# 프로젝트 기술 스펙

## 기술 스택
- **Frontend**: HTML5, CSS3, Alpine.js, Tailwind CSS v4
- **Backend**: Node.js, Express.js
- **Database**: File-based (JSON, Markdown)
- **Version Control**: Git

## 아키텍처
- modules/ : 기능단 (비즈니스 로직)
- themes/ : 화면단 (UI 테마)
- data/ : 데이터 저장소
<!-- PROMPTMANAGER:END:프로젝트스펙 -->

<!-- PROMPTMANAGER:START:환경설정 -->
# 환경설정

## 개발 환경
PORT=3000
NODE_ENV=development

## 프로젝트 설정
PROJECT_NAME=promptmanager
DATA_PATH=./promptmanager/data

## Git 설정
AUTO_COMMIT=true
AUTO_PUSH=false
<!-- PROMPTMANAGER:END:환경설정 -->

<!-- PROMPTMANAGER:START:파일구조 -->
# 파일구조
promptmanager/
└── data/
<!-- PROMPTMANAGER:END:파일구조 -->

<!-- PROMPTMANAGER:START:작업관리 -->
# 작업관리
## 완료된 작업
- [x] 실제 CRUD 기능 구현
- [x] UI 목업 완성 - Tailwind CSS v4를 사용한 다크 테마 UI 완성
- [x] 프롬프트매니저 기본 구조 설계
- [x] 파일 기반 데이터 저장 로직 완성

## 계획된 작업
- [ ] Git 통합 기능 구현 - 자동 커밋/푸시 및 프롬프트-커밋 매핑
- [ ] 백엔드 API 완성
- [ ] 다중 프로젝트 지원 기능
<!-- PROMPTMANAGER:END:작업관리 -->
