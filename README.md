# 프롬프트 매니저 (Prompt Manager)

Claude Code를 위한 프롬프트 매니저 및 프로젝트 매니저입니다.
AI 기반 개발에서 어떤 프롬프트가 어떤 코드 변경을 만들었는지 추적하고, 언제든 이전 시점으로 롤백할 수 있도록 돕는 도구입니다.

## 주요 기능

- **프롬프트-Git 통합 관리** — 프롬프트 입력 시 자동 Git 커밋, 프롬프트와 커밋을 매핑하여 특정 시점으로 롤백
- **실시간 개발 상태 추적** — 파일 구조, Git 상태, 작업 목록을 하나의 대시보드에서 관리
- **파일 기반 데이터베이스** — Markdown + JSON으로 저장하여 외부 DB 없이 Git으로 모든 데이터 버전 관리
- **다중 프로젝트 지원** — 프로젝트별 독립적인 프롬프트 히스토리와 설정

## 기술 스택

- Frontend: HTML5, CSS3, Alpine.js (Tailwind CSS v4 다크 테마)
- Backend: Node.js, Express.js
- Database: 파일 기반 (JSON, Markdown)

## 실행 방법

```bash
cd promptmanager
npm install
node server.js
```

브라우저에서 `http://localhost:9999` 로 접속합니다.

## 데이터 저장 구조

```
promptmanager/data/
├── prompts/   # 프롬프트 히스토리 (.md, YAML frontmatter)
├── *.json     # 프로젝트 설정, 작업 목록, 환경 설정
```
