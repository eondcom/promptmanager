const express = require('express');
const cors = require('cors');
const fs = require('fs-extra');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.'));

// CLAUDE.md 파일 경로
const CLAUDE_MD_PATH = path.join(__dirname, 'CLAUDE.md');
const SECTIONS_PATH = path.join(__dirname, 'promptmanager', 'sections');

// CLAUDE.md 섹션 업데이트 함수 (안전한 구분자 기반)
async function updateCLAUDESection(sectionName, newContent) {
    try {
        // 1. 기존 CLAUDE.md 읽기 (없으면 기본 템플릿 생성)
        let claudeContent = '';
        if (await fs.pathExists(CLAUDE_MD_PATH)) {
            claudeContent = await fs.readFile(CLAUDE_MD_PATH, 'utf8');
        } else {
            claudeContent = `# CLAUDE.md

<!-- PROMPTMANAGER:START:개발규칙 -->
# 개발 규칙

<!-- PROMPTMANAGER:END:개발규칙 -->

<!-- PROMPTMANAGER:START:프로젝트개요 -->
# 프로젝트 개요

<!-- PROMPTMANAGER:END:프로젝트개요 -->

<!-- PROMPTMANAGER:START:프로젝트스펙 -->
# 프로젝트 스펙

<!-- PROMPTMANAGER:END:프로젝트스펙 -->

<!-- PROMPTMANAGER:START:환경설정 -->
# 환경설정

<!-- PROMPTMANAGER:END:환경설정 -->

<!-- PROMPTMANAGER:START:파일구조 -->
# 파일구조

<!-- PROMPTMANAGER:END:파일구조 -->

<!-- PROMPTMANAGER:START:작업관리 -->
# 작업관리

<!-- PROMPTMANAGER:END:작업관리 -->

`;
        }

        // 2. 섹션명을 안전한 키로 변환 (한글 → 영문 키)
        const sectionKeyMap = {
            '개발 규칙': '개발규칙',
            '프로젝트 개요': '프로젝트개요',
            '프로젝트 스펙': '프로젝트스펙',
            '환경설정': '환경설정',
            '파일구조': '파일구조',
            '작업관리': '작업관리'
        };

        const sectionKey = sectionKeyMap[sectionName] || sectionName.replace(/\s+/g, '');

        // 3. 안전한 구분자 정의
        const startMarker = `<!-- PROMPTMANAGER:START:${sectionKey} -->`;
        const endMarker = `<!-- PROMPTMANAGER:END:${sectionKey} -->`;

        // 4. 입력 데이터(newContent)에 # 타이틀이 있는지 체크
        const hasTitleInInput = /^# .+$/m.test(newContent);
        const sectionRegex = new RegExp(`${startMarker}[\\s\\S]*?${endMarker}`, 'g');

        // 입력 데이터에 타이틀이 있으면 그대로 사용, 없으면 기본 타이틀 추가
        const newSection = hasTitleInInput
            ? `${startMarker}\n${newContent}\n${endMarker}`
            : `${startMarker}\n# ${sectionName}\n${newContent}\n${endMarker}`;

        if (claudeContent.includes(startMarker)) {
            // 기존 섹션이 있으면 교체
            claudeContent = claudeContent.replace(sectionRegex, newSection);
        } else {
            // 기존 섹션이 없으면 끝에 추가
            claudeContent += `\n${newSection}\n`;
        }

        // 4. 루트 CLAUDE.md에 저장
        await fs.writeFile(CLAUDE_MD_PATH, claudeContent, 'utf8');

        console.log(`✅ CLAUDE.md의 "${sectionName}" 섹션이 안전하게 업데이트되었습니다.`);
        return true;
    } catch (error) {
        console.error(`❌ CLAUDE.md 섹션 업데이트 실패:`, error);
        return false;
    }
}

// 규칙 섹션을 추출하는 함수
function extractRulesFromClaude(content) {
    const rulesRegex = /(# 개발 규칙|## 개발 규칙|## Development Rules|# Development Rules)[\s\S]*?(?=\n## |\n# |$)/i;
    const match = content.match(rulesRegex);

    if (match) {
        const rulesSection = match[0];
        const lines = rulesSection.split('\n');
        const rules = [];

        for (let line of lines) {
            line = line.trim();
            // - 또는 숫자. 형태의 규칙 추출
            if (line.match(/^[-*]\s+/) || line.match(/^\d+\.\s+/)) {
                const rule = line.replace(/^[-*]\s+/, '').replace(/^\d+\.\s+/, '');
                if (rule) rules.push(rule);
            }
        }

        return rules.map((rule, index) => `${index + 1}. ${rule}`).join('\n');
    }

    return '';
}

// 규칙 섹션을 업데이트하는 함수
function updateRulesInClaude(content, newRules) {
    // 입력 데이터(newRules)에 # 타이틀이 있는지 체크
    const startMarker = '<!-- PROMPTMANAGER:START:개발규칙 -->';
    const endMarker = '<!-- PROMPTMANAGER:END:개발규칙 -->';
    const hasTitleInInput = /^# .+$/m.test(newRules);

    // 규칙 내용 포맷팅 - 원본 그대로 유지
    const rulesContent = newRules;

    // 입력 데이터에 타이틀이 있으면 그대로 사용, 없으면 기본 타이틀 추가
    const newRulesSection = hasTitleInInput
        ? `${startMarker}\n${rulesContent}\n${endMarker}`
        : `${startMarker}\n# 개발 규칙\n${rulesContent}\n${endMarker}`;

    // PROMPTMANAGER 섹션 찾아서 교체
    const sectionRegex = new RegExp(`${startMarker}[\\s\\S]*?${endMarker}`, 'g');

    if (content.includes(startMarker)) {
        // 기존 섹션이 있으면 교체
        return content.replace(sectionRegex, newRulesSection);
    } else {
        // 섹션이 없으면 CLAUDE.md 제목 다음에 추가
        const titleRegex = /^(# CLAUDE\.md\s*\n)/im;
        if (content.match(titleRegex)) {
            return content.replace(titleRegex, `$1\n${newRulesSection}\n\n`);
        } else {
            // 제목도 없으면 맨 앞에 추가
            return `${newRulesSection}\n\n${content}`;
        }
    }
}

// API: 개발 규칙 읽기 (MD 파일 기반)
app.get('/api/rules', async (req, res) => {
    try {
        const RULES_PATH = path.join(SECTIONS_PATH, 'rules.md');
        await fs.ensureDir(SECTIONS_PATH);

        if (await fs.pathExists(RULES_PATH)) {
            const content = await fs.readFile(RULES_PATH, 'utf8');
            res.json({ success: true, rules: content });
        } else {
            // 기본 개발 규칙
            const defaultRules = `- 프롬프트 후 작업을 시작하기 전에 작업리스트를 알려주고 시작하면 되는지 사용자의 확인 과정 거치기
- 코드는 버그없이 완벽해야한다.
- Error가 발생하면 즉시 개발자와 서로 의논해서 같이 협업하기
- 코드는 간단하고 짧게 만든다.
- 코드는 최대한 간소화한다.`;

            await fs.writeFile(RULES_PATH, defaultRules, 'utf8');
            res.json({ success: true, rules: defaultRules });
        }
    } catch (error) {
        console.error('규칙 읽기 오류:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// API: 개발 규칙 저장 (MD 파일 기반)
app.post('/api/rules', async (req, res) => {
    try {
        const { rules } = req.body;
        const RULES_PATH = path.join(SECTIONS_PATH, 'rules.md');

        await fs.ensureDir(SECTIONS_PATH);

        // 1. MD 파일에 저장
        await fs.writeFile(RULES_PATH, rules, 'utf8');

        // 2. CLAUDE.md 섹션 업데이트
        const claudeContent = await fs.readFile(CLAUDE_MD_PATH, 'utf8');
        const updatedContent = updateRulesInClaude(claudeContent, rules);
        await fs.writeFile(CLAUDE_MD_PATH, updatedContent, 'utf8');

        res.json({ success: true, message: '개발 규칙이 저장되고 CLAUDE.md가 업데이트되었습니다.' });
    } catch (error) {
        console.error('규칙 저장 오류:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// API: 파일구조 읽기/저장 (localStorage 대신 JSON 파일 사용)
const FILE_STRUCTURE_PATH = path.join(__dirname, 'project-structure.json');

app.get('/api/file-structure', async (req, res) => {
    try {
        if (await fs.pathExists(FILE_STRUCTURE_PATH)) {
            const data = await fs.readJson(FILE_STRUCTURE_PATH);
            res.json({ success: true, fileStructure: data.fileStructure || '' });
        } else {
            res.json({ success: true, fileStructure: 'promptmanager/\n├── modules/\n├── themes/\n└── data/' });
        }
    } catch (error) {
        console.error('파일구조 읽기 오류:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/file-structure', async (req, res) => {
    try {
        const { fileStructure } = req.body;
        const FILE_STRUCTURE_MD_PATH = path.join(SECTIONS_PATH, 'file-structure.md');

        await fs.ensureDir(SECTIONS_PATH);

        // 1. MD 파일에 저장
        await fs.writeFile(FILE_STRUCTURE_MD_PATH, fileStructure, 'utf8');

        // 2. CLAUDE.md 섹션 업데이트
        await updateCLAUDESection('파일구조', fileStructure);

        // 3. 기존 JSON 파일도 유지 (호환성)
        await fs.writeJson(FILE_STRUCTURE_PATH, {
            fileStructure,
            updatedAt: new Date().toISOString()
        });

        res.json({ success: true, message: '파일구조가 저장되고 CLAUDE.md가 업데이트되었습니다.' });
    } catch (error) {
        console.error('파일구조 저장 오류:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// API: 프로젝트 개요 읽기/저장 (MD 파일 기반)
const PROJECT_OVERVIEW_PATH = path.join(SECTIONS_PATH, 'overview.md');

app.get('/api/project-overview', async (req, res) => {
    try {
        await fs.ensureDir(SECTIONS_PATH);

        if (await fs.pathExists(PROJECT_OVERVIEW_PATH)) {
            const content = await fs.readFile(PROJECT_OVERVIEW_PATH, 'utf8');
            res.json({ success: true, overview: content });
        } else {
            // 기본 프로젝트 개요
            const defaultOverview = `# 프롬프트 매니저 (Prompt Manager)

이 프로젝트는 Claude Code를 위한 프롬프트 매니저 및 프로젝트 매니저입니다.

## 주요 기능
- 프롬프트-Git 통합 관리
- 실시간 개발 상태 추적  
- 다중 프로젝트 지원
- 파일 기반 데이터베이스`;

            await fs.writeFile(PROJECT_OVERVIEW_PATH, defaultOverview, 'utf8');
            res.json({ success: true, overview: defaultOverview });
        }
    } catch (error) {
        console.error('프로젝트 개요 읽기 오류:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/project-overview', async (req, res) => {
    try {
        const { overview } = req.body;
        await fs.ensureDir(SECTIONS_PATH);

        // 1. MD 파일에 저장
        await fs.writeFile(PROJECT_OVERVIEW_PATH, overview, 'utf8');

        // 2. CLAUDE.md 섹션 업데이트
        await updateCLAUDESection('프로젝트 개요', overview);

        res.json({ success: true, message: '프로젝트 개요가 저장되고 CLAUDE.md가 업데이트되었습니다.' });
    } catch (error) {
        console.error('프로젝트 개요 저장 오류:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// API: 프로젝트 스펙 읽기/저장 (MD 파일 기반)
const PROJECT_SPECS_PATH = path.join(SECTIONS_PATH, 'specs.md');

app.get('/api/project-specs', async (req, res) => {
    try {
        await fs.ensureDir(SECTIONS_PATH);

        if (await fs.pathExists(PROJECT_SPECS_PATH)) {
            const content = await fs.readFile(PROJECT_SPECS_PATH, 'utf8');
            res.json({ success: true, specs: content });
        } else {
            // 기본 프로젝트 스펙
            const defaultSpecs = `# 프로젝트 기술 스펙

## 기술 스택
- **Frontend**: HTML5, CSS3, Alpine.js, Tailwind CSS v4
- **Backend**: Node.js, Express.js
- **Database**: File-based (JSON, Markdown)
- **Version Control**: Git

## 아키텍처
- modules/ : 기능단 (비즈니스 로직)
- themes/ : 화면단 (UI 테마)
- data/ : 데이터 저장소`;

            await fs.writeFile(PROJECT_SPECS_PATH, defaultSpecs, 'utf8');
            res.json({ success: true, specs: defaultSpecs });
        }
    } catch (error) {
        console.error('프로젝트 스펙 읽기 오류:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/project-specs', async (req, res) => {
    try {

        const { specs } = req.body;
        await fs.ensureDir(SECTIONS_PATH);

        // 1. MD 파일에 저장
        await fs.writeFile(PROJECT_SPECS_PATH, specs, 'utf8');

        // 2. CLAUDE.md 섹션 업데이트
        await updateCLAUDESection('프로젝트 스펙', specs);

        res.json({ success: true, message: '프로젝트 스펙이 저장되고 CLAUDE.md가 업데이트되었습니다.' });
    } catch (error) {
        console.error('프로젝트 스펙 저장 오류:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// API: 환경 설정 읽기/저장 (MD 파일 기반)
const ENV_CONFIG_PATH = path.join(SECTIONS_PATH, 'env.md');

app.get('/api/env', async (req, res) => {
    try {
        await fs.ensureDir(SECTIONS_PATH);

        if (await fs.pathExists(ENV_CONFIG_PATH)) {
            const content = await fs.readFile(ENV_CONFIG_PATH, 'utf8');
            res.json({ success: true, env: content });
        } else {
            // 기본 환경 설정
            const defaultEnv = `# 환경설정

## 개발 환경
PORT=3000
NODE_ENV=development

## 프로젝트 설정
PROJECT_NAME=promptmanager
DATA_PATH=./promptmanager/data

## Git 설정
AUTO_COMMIT=true
AUTO_PUSH=false`;

            await fs.writeFile(ENV_CONFIG_PATH, defaultEnv, 'utf8');
            res.json({ success: true, env: defaultEnv });
        }
    } catch (error) {
        console.error('환경 설정 읽기 오류:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/env', async (req, res) => {
    try {
        const { env } = req.body;
        await fs.ensureDir(SECTIONS_PATH);

        // 1. MD 파일에 저장
        await fs.writeFile(ENV_CONFIG_PATH, env, 'utf8');

        // 2. CLAUDE.md 섹션 업데이트
        await updateCLAUDESection('환경설정', env);

        res.json({ success: true, message: '환경설정이 저장되고 CLAUDE.md가 업데이트되었습니다.' });
    } catch (error) {
        console.error('환경설정 저장 오류:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// API: 작업 관리 시스템
const TASKS_PATH = path.join(__dirname, 'promptmanager', 'data', 'tasks.json');
const TASKS_MD_PATH = path.join(SECTIONS_PATH, 'tasks.md');

// MD를 JSON 배열로 파싱하는 함수
function parseMDToTasks(mdContent) {
    const tasks = [];
    const lines = mdContent.split('\n');

    for (const line of lines) {
        const trimmed = line.trim();

        // 체크리스트 항목 찾기: - [x] 또는 - [ ]
        const checkboxMatch = trimmed.match(/^-\s*\[([x\s])\]\s*(.+)$/);
        if (checkboxMatch) {
            const [, checked, content] = checkboxMatch;
            const isCompleted = checked.toLowerCase() === 'x';

            // 제목과 설명 분리 (- 로 구분)
            const parts = content.split(' - ');
            const title = parts[0].trim();
            const description = parts.slice(1).join(' - ').trim() || '';

            // 제목 기반 고유 ID 생성 (제목을 해시로 변환)
            const titleHash = title.replace(/[^a-zA-Z0-9가-힣]/g, '').substring(0, 20);
            const id = `task-${titleHash}-${title.length}`;

            tasks.push({
                id,
                title,
                description,
                status: isCompleted ? 'completed' : 'pending',
                priority: 'medium',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                projectId: 'promptmanager'
            });
        }
    }

    return tasks;
}

// 작업 목록 조회
app.get('/api/tasks', async (req, res) => {
    try {
        await fs.ensureDir(SECTIONS_PATH);

        if (await fs.pathExists(TASKS_MD_PATH)) {
            const content = await fs.readFile(TASKS_MD_PATH, 'utf8');
            const tasks = parseMDToTasks(content);
            res.json({ success: true, tasks });
        } else {
            // 기본 작업 목록 생성
            const defaultTasks = `## 완료된 작업
- [x] UI 목업 완성 - Tailwind CSS v4를 사용한 다크 테마 UI 완성
- [x] 프롬프트매니저 기본 구조 설계

## 진행 중인 작업
- [ ] Git 통합 기능 구현 - 자동 커밋/푸시 및 프롬프트-커밋 매핑
- [ ] 백엔드 API 완성

## 계획된 작업
- [ ] 실제 CRUD 기능 구현
- [ ] 파일 기반 데이터 저장 로직 완성
- [ ] 다중 프로젝트 지원 기능`;

            await fs.writeFile(TASKS_MD_PATH, defaultTasks, 'utf8');
            const tasks = parseMDToTasks(defaultTasks);
            res.json({ success: true, tasks });
        }
    } catch (error) {
        console.error('작업 목록 조회 오류:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// JSON 배열을 MD로 변환하는 함수
function parseTasksToMD(tasks) {
    if (!Array.isArray(tasks)) return '';

    const completed = tasks.filter(task => task.status === 'completed');
    const inProgress = tasks.filter(task => task.status === 'in_progress');
    const pending = tasks.filter(task => task.status === 'pending');

    let mdContent = '';

    if (completed.length > 0) {
        mdContent += '## 완료된 작업\n';
        completed.forEach(task => {
            const desc = task.description ? ` - ${task.description}` : '';
            mdContent += `- [x] ${task.title}${desc}\n`;
        });
        mdContent += '\n';
    }

    if (inProgress.length > 0) {
        mdContent += '## 진행 중인 작업\n';
        inProgress.forEach(task => {
            const desc = task.description ? ` - ${task.description}` : '';
            mdContent += `- [ ] ${task.title}${desc}\n`;
        });
        mdContent += '\n';
    }

    if (pending.length > 0) {
        mdContent += '## 계획된 작업\n';
        pending.forEach(task => {
            const desc = task.description ? ` - ${task.description}` : '';
            mdContent += `- [ ] ${task.title}${desc}\n`;
        });
    }

    return mdContent.trim();
}

// 작업 관리 저장
app.post('/api/tasks', async (req, res) => {
    try {
        const { title, description, priority = 'medium', projectId = 'promptmanager' } = req.body;

        if (!title) {
            return res.status(400).json({ success: false, error: '작업 제목이 필요합니다.' });
        }

        await fs.ensureDir(SECTIONS_PATH);

        // 1. 기존 작업 목록 읽기
        let existingTasks = [];
        if (await fs.pathExists(TASKS_MD_PATH)) {
            const content = await fs.readFile(TASKS_MD_PATH, 'utf8');
            existingTasks = parseMDToTasks(content);
        }

        // 2. 새 작업 추가
        const newTask = {
            id: `task-${Date.now()}`,
            title,
            description: description || '',
            status: 'pending',
            priority,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            projectId
        };

        existingTasks.push(newTask);

        // 3. JSON을 MD로 변환
        const mdContent = parseTasksToMD(existingTasks);

        // 4. MD 파일에 저장
        await fs.writeFile(TASKS_MD_PATH, mdContent, 'utf8');

        // 5. CLAUDE.md 섹션 업데이트
        await updateCLAUDESection('작업관리', mdContent);

        res.json({ success: true, task: newTask, message: '작업이 생성되고 CLAUDE.md가 업데이트되었습니다.' });
    } catch (error) {
        console.error('작업 생성 오류:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// 작업 상태 업데이트
app.put('/api/tasks/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description, status, priority } = req.body;

        await fs.ensureDir(SECTIONS_PATH);

        // 1. 기존 작업 목록 읽기
        if (!await fs.pathExists(TASKS_MD_PATH)) {
            return res.status(404).json({ success: false, error: '작업 데이터를 찾을 수 없습니다.' });
        }

        const content = await fs.readFile(TASKS_MD_PATH, 'utf8');
        const tasks = parseMDToTasks(content);

        // 2. 해당 작업 찾기
        const taskIndex = tasks.findIndex(task => task.id === id);
        if (taskIndex === -1) {
            return res.status(404).json({ success: false, error: '작업을 찾을 수 없습니다.' });
        }

        // 3. 작업 업데이트
        if (title !== undefined) tasks[taskIndex].title = title;
        if (description !== undefined) tasks[taskIndex].description = description;
        if (status !== undefined) tasks[taskIndex].status = status;
        if (priority !== undefined) tasks[taskIndex].priority = priority;
        tasks[taskIndex].updatedAt = new Date().toISOString();

        // 4. JSON을 MD로 변환
        const mdContent = parseTasksToMD(tasks);

        // 5. MD 파일에 저장
        await fs.writeFile(TASKS_MD_PATH, mdContent, 'utf8');

        // 6. CLAUDE.md 섹션 업데이트
        await updateCLAUDESection('작업관리', mdContent);

        res.json({ success: true, task: tasks[taskIndex], message: '작업이 업데이트되고 CLAUDE.md가 반영되었습니다.' });
    } catch (error) {
        console.error('작업 업데이트 오류:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// 작업 삭제
app.delete('/api/tasks/:id', async (req, res) => {
    try {
        const { id } = req.params;

        await fs.ensureDir(SECTIONS_PATH);

        // 1. 기존 작업 목록 읽기
        if (!await fs.pathExists(TASKS_MD_PATH)) {
            return res.status(404).json({ success: false, error: '작업 데이터를 찾을 수 없습니다.' });
        }

        const content = await fs.readFile(TASKS_MD_PATH, 'utf8');
        const tasks = parseMDToTasks(content);

        // 2. 해당 작업 찾기
        const taskIndex = tasks.findIndex(task => task.id === id);
        if (taskIndex === -1) {
            return res.status(404).json({ success: false, error: '작업을 찾을 수 없습니다.' });
        }

        // 3. 작업 삭제
        tasks.splice(taskIndex, 1);

        // 4. JSON을 MD로 변환
        const mdContent = parseTasksToMD(tasks);

        // 5. MD 파일에 저장
        await fs.writeFile(TASKS_MD_PATH, mdContent, 'utf8');

        // 6. CLAUDE.md 섹션 업데이트
        await updateCLAUDESection('작업관리', mdContent);

        res.json({ success: true, message: '작업이 삭제되고 CLAUDE.md가 업데이트되었습니다.' });
    } catch (error) {
        console.error('작업 삭제 오류:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// 작업 상태 빠른 변경 (PATCH)
app.patch('/api/tasks/:id/status', async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!['pending', 'in_progress', 'completed'].includes(status)) {
            return res.status(400).json({ success: false, error: '유효하지 않은 상태입니다.' });
        }

        await fs.ensureDir(SECTIONS_PATH);

        // 1. 기존 작업 목록 읽기
        if (!await fs.pathExists(TASKS_MD_PATH)) {
            return res.status(404).json({ success: false, error: '작업 데이터를 찾을 수 없습니다.' });
        }

        const content = await fs.readFile(TASKS_MD_PATH, 'utf8');
        const tasks = parseMDToTasks(content);

        // 2. 해당 작업 찾기
        const taskIndex = tasks.findIndex(task => task.id === id);
        if (taskIndex === -1) {
            return res.status(404).json({ success: false, error: '작업을 찾을 수 없습니다.' });
        }

        // 3. 상태만 업데이트
        tasks[taskIndex].status = status;
        tasks[taskIndex].updatedAt = new Date().toISOString();

        // 4. JSON을 MD로 변환
        const mdContent = parseTasksToMD(tasks);

        // 5. MD 파일에 저장
        await fs.writeFile(TASKS_MD_PATH, mdContent, 'utf8');

        // 6. CLAUDE.md 섹션 업데이트
        await updateCLAUDESection('작업관리', mdContent);

        res.json({ success: true, task: tasks[taskIndex], message: '작업 상태가 변경되고 CLAUDE.md가 업데이트되었습니다.' });
    } catch (error) {
        console.error('작업 상태 변경 오류:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// CLAUDE.md 변경 상태 체크 API
app.get('/api/claude-status', async (req, res) => {
    try {
        if (await fs.pathExists(CLAUDE_MD_PATH)) {
            const stats = await fs.stat(CLAUDE_MD_PATH);

            // 파일 수정 시간과 크기 반환
            res.json({
                success: true,
                lastModified: stats.mtime.toISOString(),
                size: stats.size,
                exists: true
            });
        } else {
            res.json({
                success: true,
                lastModified: null,
                size: 0,
                exists: false
            });
        }
    } catch (error) {
        console.error('CLAUDE.md 상태 체크 오류:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// CLAUDE.md에서 PROMPTMANAGER 외부 변경사항 감지
app.get('/api/claude-changes', async (req, res) => {
    try {
        if (!await fs.pathExists(CLAUDE_MD_PATH)) {
            return res.json({ success: true, hasChanges: false, message: 'CLAUDE.md 파일이 없습니다.' });
        }

        const claudeContent = await fs.readFile(CLAUDE_MD_PATH, 'utf8');

        // PROMPTMANAGER 섹션 외부의 내용 추출
        const promptManagerSections = [
            '<!-- PROMPTMANAGER:START:개발규칙 -->',
            '<!-- PROMPTMANAGER:START:프로젝트개요 -->',
            '<!-- PROMPTMANAGER:START:프로젝트스펙 -->',
            '<!-- PROMPTMANAGER:START:환경설정 -->',
            '<!-- PROMPTMANAGER:START:파일구조 -->',
            '<!-- PROMPTMANAGER:START:작업관리 -->'
        ];

        // 각 섹션을 빈 내용으로 치환하여 외부 변경사항만 추출
        let externalContent = claudeContent;
        for (const startMarker of promptManagerSections) {
            const endMarker = startMarker.replace('START', 'END');
            const sectionRegex = new RegExp(`${startMarker}[\\s\\S]*?${endMarker}`, 'g');
            externalContent = externalContent.replace(sectionRegex, `${startMarker}\n${endMarker}`);
        }

        // 외부 변경사항이 있는지 확인 (기본 템플릿과 비교)
        const hasSignificantChanges = externalContent.trim().length > 500; // 기본 구조보다 많은 내용이 있으면

        res.json({
            success: true,
            hasChanges: hasSignificantChanges,
            externalContent: externalContent.trim(),
            message: hasSignificantChanges ? 'Claude Code가 CLAUDE.md를 수정했습니다.' : '외부 변경사항이 없습니다.'
        });
    } catch (error) {
        console.error('CLAUDE.md 변경사항 감지 오류:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Git 통합 기능 API
const { exec } = require('child_process');
const util = require('util');
const execAsync = util.promisify(exec);

// Git 커밋 API
app.post('/api/git/commit', async (req, res) => {
    try {
        const { message } = req.body;

        if (!message || !message.trim()) {
            return res.status(400).json({
                success: false,
                error: '커밋 메시지가 필요합니다.'
            });
        }

        // Git add all
        await execAsync('git add .');
        console.log('✅ Git add 완료');

        // Git commit
        const commitMessage = message.trim();
        const { stdout: commitResult } = await execAsync(`git commit -m "${commitMessage}"`);
        console.log('✅ Git commit 완료:', commitResult);

        res.json({
            success: true,
            message: '커밋이 성공적으로 완료되었습니다.',
            commitResult: commitResult.trim()
        });
    } catch (error) {
        console.error('❌ Git commit 실패:', error);

        // 커밋할 변경사항이 없는 경우
        if (error.message.includes('nothing to commit')) {
            return res.json({
                success: true,
                message: '커밋할 변경사항이 없습니다.',
                commitResult: 'No changes to commit'
            });
        }

        res.status(500).json({
            success: false,
            error: `Git 커밋 실패: ${error.message}`
        });
    }
});

// Git 푸시 API
app.post('/api/git/push', async (req, res) => {
    try {
        const { branch = 'main' } = req.body;

        // Git push
        const { stdout: pushResult } = await execAsync(`git push origin ${branch}`);
        console.log('✅ Git push 완료:', pushResult);

        res.json({
            success: true,
            message: `${branch} 브랜치로 푸시가 완료되었습니다.`,
            pushResult: pushResult.trim()
        });
    } catch (error) {
        console.error('❌ Git push 실패:', error);

        // 업스트림이 설정되지 않은 경우
        if (error.message.includes('no upstream branch')) {
            try {
                const { branch = 'main' } = req.body;
                const { stdout: upstreamResult } = await execAsync(`git push --set-upstream origin ${branch}`);
                console.log('✅ Git push with upstream 완료:', upstreamResult);

                return res.json({
                    success: true,
                    message: `${branch} 브랜치 업스트림 설정 및 푸시 완료`,
                    pushResult: upstreamResult.trim()
                });
            } catch (upstreamError) {
                return res.status(500).json({
                    success: false,
                    error: `Git 업스트림 설정 실패: ${upstreamError.message}`
                });
            }
        }

        res.status(500).json({
            success: false,
            error: `Git 푸시 실패: ${error.message}`
        });
    }
});

// Git 커밋 + 푸시 통합 API
app.post('/api/git/commit-and-push', async (req, res) => {
    try {
        const { message, branch = 'main' } = req.body;

        if (!message || !message.trim()) {
            return res.status(400).json({
                success: false,
                error: '커밋 메시지가 필요합니다.'
            });
        }

        const results = [];

        // 1. Git add all
        await execAsync('git add .');
        results.push('✅ Git add 완료');

        // 2. Git commit
        const commitMessage = message.trim();
        try {
            const { stdout: commitResult } = await execAsync(`git commit -m "${commitMessage}"`);
            results.push(`✅ Git commit 완료: ${commitResult.trim()}`);
        } catch (commitError) {
            if (commitError.message.includes('nothing to commit')) {
                results.push('ℹ️ 커밋할 변경사항이 없습니다.');
            } else {
                throw commitError;
            }
        }

        // 3. Git push (원격 저장소가 있는 경우에만)
        try {
            // 먼저 원격 저장소가 설정되어 있는지 확인
            await execAsync('git remote get-url origin');
            
            // 원격 저장소가 있으면 푸시 시도
            try {
                const { stdout: pushResult } = await execAsync(`git push origin ${branch}`);
                results.push(`✅ Git push 완료: ${pushResult.trim()}`);
            } catch (pushError) {
                if (pushError.message.includes('no upstream branch')) {
                    const { stdout: upstreamResult } = await execAsync(`git push --set-upstream origin ${branch}`);
                    results.push(`✅ 업스트림 설정 및 푸시 완료: ${upstreamResult.trim()}`);
                } else {
                    throw pushError;
                }
            }
        } catch (remoteError) {
            // 원격 저장소가 설정되지 않은 경우
            if (remoteError.message.includes('No such remote') || 
                remoteError.message.includes('does not appear to be a git repository')) {
                results.push('⚠️ 원격 저장소(origin)가 설정되지 않음 - 로컬 커밋만 완료');
            } else {
                results.push(`⚠️ Git push 실패: ${remoteError.message}`);
            }
        }

        res.json({
            success: true,
            message: '커밋 및 푸시가 성공적으로 완료되었습니다.',
            results: results
        });
    } catch (error) {
        console.error('❌ Git 커밋+푸시 실패:', error);
        res.status(500).json({
            success: false,
            error: `Git 커밋+푸시 실패: ${error.message}`
        });
    }
});

// Git 상태 조회 API
app.get('/api/git/status', async (req, res) => {
    try {
        const { stdout: statusResult } = await execAsync('git status --porcelain');
        const { stdout: branchResult } = await execAsync('git branch --show-current');

        const hasChanges = statusResult.trim().length > 0;
        const currentBranch = branchResult.trim();

        res.json({
            success: true,
            hasChanges,
            currentBranch,
            statusOutput: statusResult.trim(),
            message: hasChanges ? '변경사항이 있습니다.' : '변경사항이 없습니다.'
        });
    } catch (error) {
        console.error('❌ Git 상태 조회 실패:', error);
        res.status(500).json({
            success: false,
            error: `Git 상태 조회 실패: ${error.message}`
        });
    }
});

// .gitignore 관리 API
app.get('/api/git/gitignore', async (req, res) => {
    try {
        const gitignorePath = path.join(__dirname, '.gitignore');

        if (await fs.pathExists(gitignorePath)) {
            const content = await fs.readFile(gitignorePath, 'utf8');
            res.json({
                success: true,
                content: content,
                message: '.gitignore 파일을 성공적으로 읽었습니다.'
            });
        } else {
            // 기본 .gitignore 내용
            const defaultContent = `# 기본 무시할 폴더/파일들
node_modules/
.env
.DS_Store
*.log
dist/
build/
.idea/
.vscode/
*.tmp
*.temp`;

            res.json({
                success: true,
                content: defaultContent,
                message: '.gitignore 파일이 없어서 기본 내용을 제공합니다.'
            });
        }
    } catch (error) {
        console.error('❌ .gitignore 읽기 실패:', error);
        res.status(500).json({
            success: false,
            error: `.gitignore 읽기 실패: ${error.message}`
        });
    }
});

app.post('/api/git/gitignore', async (req, res) => {
    try {
        const { content } = req.body;

        if (typeof content !== 'string') {
            return res.status(400).json({
                success: false,
                error: '.gitignore 내용이 올바르지 않습니다.'
            });
        }

        const gitignorePath = path.join(__dirname, '.gitignore');
        
        // 1. 기존 .gitignore 내용 읽기 (새로 추가된 항목 찾기 위해)
        let oldContent = '';
        if (await fs.pathExists(gitignorePath)) {
            oldContent = await fs.readFile(gitignorePath, 'utf8');
        }

        // 2. .gitignore 파일 저장
        await fs.writeFile(gitignorePath, content, 'utf8');
        console.log('✅ .gitignore 파일 업데이트 완료');

        // 3. 새로 추가된 항목들을 파싱하여 Git에서 추적 중지
        const results = ['✅ .gitignore 파일 저장 완료'];
        
        // 기존 내용과 새 내용을 라인별로 비교
        const oldLines = oldContent.split('\n').map(line => line.trim()).filter(line => line && !line.startsWith('#'));
        const newLines = content.split('\n').map(line => line.trim()).filter(line => line && !line.startsWith('#'));
        
        // 새로 추가된 패턴들 찾기
        const addedPatterns = newLines.filter(line => !oldLines.includes(line));
        
        if (addedPatterns.length > 0) {
            console.log('🔍 새로 추가된 .gitignore 패턴들:', addedPatterns);
            
            for (const pattern of addedPatterns) {
                try {
                    // Git에서 추적 중인 파일 중 해당 패턴과 일치하는 것들 찾기
                    const { stdout: trackedFiles } = await execAsync(`git ls-files ${pattern}`);
                    
                    if (trackedFiles.trim()) {
                        // 추적 중인 파일들이 있으면 Git에서 제거
                        await execAsync(`git rm --cached ${pattern} -r`);
                        results.push(`🗑️ Git에서 '${pattern}' 추적 중지 완료`);
                        console.log(`✅ Git에서 '${pattern}' 추적 중지`);
                    } else {
                        results.push(`ℹ️ '${pattern}' - 추적 중인 파일 없음`);
                    }
                } catch (gitError) {
                    // 해당 패턴과 일치하는 파일이 없거나 이미 제거된 경우
                    if (gitError.message.includes('did not match any files') || 
                        gitError.message.includes('pathspec')) {
                        results.push(`ℹ️ '${pattern}' - 해당하는 파일이 없음`);
                    } else {
                        console.warn(`⚠️ '${pattern}' Git 제거 중 오류:`, gitError.message);
                        results.push(`⚠️ '${pattern}' - Git 제거 실패: ${gitError.message}`);
                    }
                }
            }
        } else {
            results.push('ℹ️ 새로 추가된 패턴이 없습니다');
        }

        res.json({
            success: true,
            message: '.gitignore 파일이 저장되고 Git 추적이 자동으로 처리되었습니다.',
            results: results
        });
    } catch (error) {
        console.error('❌ .gitignore 저장 실패:', error);
        res.status(500).json({
            success: false,
            error: `.gitignore 저장 실패: ${error.message}`
        });
    }
});

// 프롬프트 히스토리 관리 API
const PROMPTS_DATA_PATH = path.join(__dirname, 'promptmanager', 'data', 'prompts');

// 프롬프트 메타데이터를 파싱하는 함수 (YAML frontmatter)
function parsePromptFile(content) {
    const frontmatterRegex = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/;
    const match = content.match(frontmatterRegex);
    
    if (!match) {
        return {
            metadata: {},
            content: content
        };
    }
    
    const [, frontmatter, promptContent] = match;
    const metadata = {};
    
    // 간단한 YAML 파싱
    frontmatter.split('\n').forEach(line => {
        const [key, ...valueParts] = line.split(':');
        if (key && valueParts.length > 0) {
            const value = valueParts.join(':').trim().replace(/^["']|["']$/g, '');
            metadata[key.trim()] = value;
        }
    });
    
    return {
        metadata,
        content: promptContent.trim()
    };
}

// 프롬프트를 Markdown 파일로 저장하는 함수
function createPromptFile(promptData) {
    const { title, content, status = 'pending', gitCommit = null } = promptData;
    const timestamp = new Date().toISOString();
    const filename = `${new Date().toISOString().split('T')[0]}_${Date.now()}.md`;
    
    const frontmatter = [
        '---',
        `timestamp: ${timestamp}`,
        `title: "${title}"`,
        `status: ${status}`,
        gitCommit ? `git_commit: ${gitCommit}` : '',
        '---',
        '',
        content
    ].filter(line => line !== '').join('\n');
    
    return { filename, content: frontmatter };
}

// 프롬프트 저장 API
app.post('/api/prompts', async (req, res) => {
    try {
        const { title, content, autoCommit = false } = req.body;
        
        if (!title || !content) {
            return res.status(400).json({
                success: false,
                error: '제목과 내용이 필요합니다.'
            });
        }
        
        await fs.ensureDir(PROMPTS_DATA_PATH);
        
        let gitCommit = null;
        
        // autoCommit이 true면 현재 변경사항을 커밋
        if (autoCommit) {
            try {
                // Git add all
                await execAsync('git add .');
                
                // Git commit
                const commitMessage = `Prompt: ${title}`;
                const { stdout: commitResult } = await execAsync(`git commit -m "${commitMessage}"`);
                
                // 커밋 해시 추출
                const hashMatch = commitResult.match(/\[.+\s([a-f0-9]+)\]/);
                if (hashMatch) {
                    gitCommit = hashMatch[1];
                }
                
                console.log('✅ 프롬프트 자동 커밋 완료:', gitCommit);
            } catch (commitError) {
                if (!commitError.message.includes('nothing to commit')) {
                    console.warn('⚠️ 자동 커밋 실패:', commitError.message);
                }
            }
        }
        
        // 프롬프트 파일 생성
        const promptData = { title, content, status: 'pending', gitCommit };
        const { filename, content: fileContent } = createPromptFile(promptData);
        const filePath = path.join(PROMPTS_DATA_PATH, filename);
        
        await fs.writeFile(filePath, fileContent, 'utf8');
        
        // 프롬프트 목록을 CLAUDE.md에도 업데이트 (선택적)
        // await updateCLAUDESection('프롬프트히스토리', `최근 프롬프트: ${title}`);
        
        res.json({
            success: true,
            message: '프롬프트가 성공적으로 저장되었습니다.',
            prompt: {
                filename,
                title,
                timestamp: new Date().toISOString(),
                gitCommit,
                autoCommit
            }
        });
    } catch (error) {
        console.error('❌ 프롬프트 저장 실패:', error);
        res.status(500).json({
            success: false,
            error: `프롬프트 저장 실패: ${error.message}`
        });
    }
});

// 프롬프트 목록 조회 API
app.get('/api/prompts', async (req, res) => {
    try {
        await fs.ensureDir(PROMPTS_DATA_PATH);
        
        const files = await fs.readdir(PROMPTS_DATA_PATH);
        const prompts = [];
        
        for (const file of files) {
            if (file.endsWith('.md')) {
                const filePath = path.join(PROMPTS_DATA_PATH, file);
                const content = await fs.readFile(filePath, 'utf8');
                const { metadata, content: promptContent } = parsePromptFile(content);
                
                prompts.push({
                    id: file.replace('.md', ''),
                    filename: file,
                    title: metadata.title || 'Untitled',
                    timestamp: metadata.timestamp,
                    status: metadata.status || 'pending',
                    gitCommit: metadata.git_commit,
                    preview: promptContent.substring(0, 200) + (promptContent.length > 200 ? '...' : ''),
                    content: promptContent
                });
            }
        }
        
        // 타임스탬프 기준 내림차순 정렬 (최신 순)
        prompts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        
        res.json({
            success: true,
            prompts,
            count: prompts.length
        });
    } catch (error) {
        console.error('❌ 프롬프트 목록 조회 실패:', error);
        res.status(500).json({
            success: false,
            error: `프롬프트 목록 조회 실패: ${error.message}`
        });
    }
});

// 특정 프롬프트 조회 API
app.get('/api/prompts/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const filePath = path.join(PROMPTS_DATA_PATH, `${id}.md`);
        
        if (!await fs.pathExists(filePath)) {
            return res.status(404).json({
                success: false,
                error: '프롬프트를 찾을 수 없습니다.'
            });
        }
        
        const content = await fs.readFile(filePath, 'utf8');
        const { metadata, content: promptContent } = parsePromptFile(content);
        
        res.json({
            success: true,
            prompt: {
                id,
                title: metadata.title || 'Untitled',
                timestamp: metadata.timestamp,
                status: metadata.status || 'pending',
                gitCommit: metadata.git_commit,
                content: promptContent
            }
        });
    } catch (error) {
        console.error('❌ 프롬프트 조회 실패:', error);
        res.status(500).json({
            success: false,
            error: `프롬프트 조회 실패: ${error.message}`
        });
    }
});

// 프롬프트 상태 업데이트 API
app.patch('/api/prompts/:id/status', async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        
        if (!['pending', 'in_progress', 'completed'].includes(status)) {
            return res.status(400).json({
                success: false,
                error: '유효하지 않은 상태입니다.'
            });
        }
        
        const filePath = path.join(PROMPTS_DATA_PATH, `${id}.md`);
        
        if (!await fs.pathExists(filePath)) {
            return res.status(404).json({
                success: false,
                error: '프롬프트를 찾을 수 없습니다.'
            });
        }
        
        const content = await fs.readFile(filePath, 'utf8');
        const { metadata, content: promptContent } = parsePromptFile(content);
        
        // 상태 업데이트
        metadata.status = status;
        
        // 파일 다시 작성
        const frontmatter = [
            '---',
            `timestamp: ${metadata.timestamp}`,
            `title: "${metadata.title}"`,
            `status: ${status}`,
            metadata.git_commit ? `git_commit: ${metadata.git_commit}` : '',
            '---',
            '',
            promptContent
        ].filter(line => line !== '').join('\n');
        
        await fs.writeFile(filePath, frontmatter, 'utf8');
        
        res.json({
            success: true,
            message: '프롬프트 상태가 업데이트되었습니다.',
            prompt: {
                id,
                status,
                ...metadata
            }
        });
    } catch (error) {
        console.error('❌ 프롬프트 상태 업데이트 실패:', error);
        res.status(500).json({
            success: false,
            error: `프롬프트 상태 업데이트 실패: ${error.message}`
        });
    }
});

// 서버 시작
app.listen(PORT, () => {
    console.log(`🤖 프롬프트 매니저 서버가 실행되었습니다!`);
    console.log(`📂 http://localhost:${PORT}/ui-mockup-simple.html`);
    console.log(`📋 CLAUDE.md 파일 자동 관리 시작`);
    console.log(`🔄 Git 통합 기능 활성화`);
});
