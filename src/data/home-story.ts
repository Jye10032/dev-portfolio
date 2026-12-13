export const HOME_SCENE_IDS = ['open', 'focus', 'now', 'reading', 'proof', 'enter'] as const;

export type HomeSceneId = (typeof HOME_SCENE_IDS)[number];

export type HomeStoryScene = {
    id: HomeSceneId;
    eyebrow: string;
    title: string;
    command: string;
    response: string;
    summary: readonly { label: string; value: string }[];
};

export const HOME_TERMINAL_TITLE = 'misaka / 工程手记';

export const HOME_STORY_SCENES: readonly HomeStoryScene[] = [
    {
        id: 'open',
        eyebrow: '启园',
        title: '前端工程 × AI',
        command: '吾有一园，记工程实践与未竟之思。启之。',
        response: '技术档案已展开。',
        summary: [
            { label: '身份', value: '前端工程师' },
            { label: '关注', value: 'AI 工作流 · 复杂状态 · 工程实践' },
            { label: '记录', value: '以作品为线索，记录问题与思考。' }
        ]
    },
    {
        id: 'focus',
        eyebrow: '方向',
        title: '三个持续投入的方向',
        command: '不列泛泛所好，以作品为证。',
        response: '三条实践脉络已列。',
        summary: [
            { label: '智能', value: 'Agent · 检索 · 长期记忆' },
            { label: '工程', value: '状态模型 · 缓存 · 界面一致性' },
            { label: '基础', value: '算法 · JavaScript · 工程复盘' }
        ]
    },
    {
        id: 'now',
        eyebrow: '近况',
        title: '此刻在做什么',
        command: '列当前项目、研究主题与近期整理。',
        response: '近况已录。',
        summary: [
            { label: '项目', value: 'FEMentor / 模拟面试 Agent' },
            { label: '研究', value: '上下文压缩与知识结构治理' },
            { label: '整理', value: 'VideoGaga / 状态与缓存' }
        ]
    },
    {
        id: 'reading',
        eyebrow: '荐读',
        title: '三篇代表作',
        command: '各择一篇，见智能、工程与判断。',
        response: '代表作已置。',
        summary: [
            { label: '智能', value: 'FEMentor / 上下文与记忆' },
            { label: '工程', value: 'VideoGaga / 主题与一致性' },
            { label: '判断', value: 'Lianjia-crawler / 性能实验复盘' }
        ]
    },
    {
        id: 'proof',
        eyebrow: '积累',
        title: '时间留下的证据',
        command: '计其年月、文章、专题与题解。',
        response: '积累已有据可查。',
        summary: [
            { label: '写作', value: '将实践整理为可回看的记录' },
            { label: '专题', value: '围绕同一问题，持续深入' },
            { label: '题解', value: '保留推导过程与解题思路' }
        ]
    },
    {
        id: 'enter',
        eyebrow: '入园',
        title: '园门既开',
        command: '园门既开，请君自游。',
        response: '请君自游。',
        summary: [
            { label: '写作', value: '从一篇完整的工程记录开始' },
            { label: '主题', value: '沿感兴趣的线索继续阅读' },
            { label: '留言', value: '在便利贴墙留下一点想法' }
        ]
    }
] as const;

export type HomeFocusDefinition = {
    title: string;
    description: string;
    tag: string;
    href: string;
};

export const HOME_FOCUS_AREAS: readonly HomeFocusDefinition[] = [
    {
        title: 'AI Agent 与知识系统',
        description: '动态追问、上下文压缩、长期记忆、RAG 与知识图谱。',
        tag: 'FEMentor',
        href: '/tags/fementor/'
    },
    {
        title: '前端系统与状态边界',
        description: '复杂流程状态、跨页面缓存、Service Worker 与 Hydration 一致性。',
        tag: 'VideoGaga',
        href: '/tags/videogaga/'
    },
    {
        title: '基础能力与工程复盘',
        description: '算法、数据结构、JavaScript 边界，以及对实验结论的重新审视。',
        tag: '题解',
        href: '/tags/题解/'
    }
] as const;

export const HOME_RECOMMENDATION_IDS = [
    'fementor-2-context-and-memory',
    'videogaga-3-theme-hydration-consistency',
    'lianjia-crawler-performance-experiment-review'
] as const;

export const seasons = ['spring', 'summer', 'autumn', 'winter'] as const;

const zh = {
    profile: {
        role: '前端工程师',
        intro: '我做 AI 面试和创作工具，也在这里分享开发过程中的技术选择和踩过的坑。',
        about: '关于 misaka',
        read: '阅读文章',
        projects: '查看项目',
        collapse: '收起名片',
        expand: '展开名片',
        chime: '轻敲风铃，播放铃音',
        chooseSeason: '切换四季背景',
        spring: { label: '春', scene: '落樱小街' },
        summer: { label: '夏', scene: '海岛和室' },
        autumn: { label: '秋', scene: '枫林神社' },
        winter: { label: '冬', scene: '雪夜车站' },
        loadError: '加载失败，请重试',
        scroll: '向下阅读最新文章',
        pause: '暂停动效',
        play: '播放动效',
        view: '只看风景',
        keyHint: '← → 切换四季',
        swipeHint: '左右滑动切换四季',
        back: '返回首页'
    },
    journal: {
        title: '工程手记',
        latest: '最新写作',
        allPosts: '全部文章',
        edition: { 'zh-CN': '中文', en: '英文' },
        projects: '项目',
        allProjects: '全部项目',
        picks: '推荐阅读',
        tags: '热门主题',
        tour: '终端导览',
        about: '关于我'
    },
    visitors: {
        title: '访客',
        intro: '这里记录本站被阅读的次数。',
        today: '今日浏览',
        total: '累计浏览',
        visitors: '独立访客',
        loading: '正在读取访问记录…',
        ready: '数据来自 Umami，约每 5 分钟更新。',
        error: '访问记录暂时不可用。'
    }
};

const en: typeof zh = {
    profile: {
        role: 'Frontend Engineer',
        intro: 'I build AI tools for mock interviews and storytelling. Here I write about what worked and what went wrong.',
        about: 'About misaka',
        read: 'Writing',
        projects: 'Projects',
        collapse: 'Collapse profile',
        expand: 'Expand profile',
        chime: 'Ring the wind chime',
        chooseSeason: 'Change the season',
        spring: { label: 'Spring', scene: 'Cherry blossom lane' },
        summer: { label: 'Summer', scene: 'A tatami room by the sea' },
        autumn: { label: 'Autumn', scene: 'A shrine among the maples' },
        winter: { label: 'Winter', scene: 'A snowy night at the station' },
        loadError: 'Couldn’t load the scene. Please try again.',
        scroll: 'Scroll to the latest posts',
        pause: 'Pause animations',
        play: 'Play animations',
        view: 'Show scenery only',
        keyHint: '← → Change season',
        swipeHint: 'Swipe to change season',
        back: 'Back to home'
    },
    journal: {
        title: 'Engineering journal',
        latest: 'Latest posts',
        allPosts: 'All posts',
        edition: { 'zh-CN': 'In Chinese', en: 'In English' },
        projects: 'Projects',
        allProjects: 'All projects',
        picks: 'Selected posts',
        tags: 'Popular topics',
        tour: 'Terminal tour',
        about: 'About me'
    },
    visitors: {
        title: 'Visitors',
        intro: 'How often people read this site.',
        today: 'Views today',
        total: 'Total views',
        visitors: 'Unique visitors',
        loading: 'Loading visitor stats…',
        ready: 'Umami updates these counts about every 5 minutes.',
        error: 'Visitor stats are temporarily unavailable.'
    }
};

export const homeCopy = { 'zh-CN': zh, en };

// English previews for posts without a full translation. The article keeps its original URL.
export const englishPostPreviews: Record<string, { title: string; excerpt?: string }> = {
    'fementor-4-knowledge-structure-governance': {
        title: 'FEMentor (IV) · Connecting Isolated Nodes in a Knowledge Graph',
        excerpt:
            'Many of the 266 nodes in my first graph had no connections. I tried a synonym list, a fixed hierarchy and finally a structure based on the interviews themselves.'
    },
    'fementor-3-retrieval-and-knowledge-graph': {
        title: 'FEMentor (III) · Retrieving Interview Questions with a Knowledge Graph',
        excerpt:
            'I turned interview reports into a searchable question bank. Here’s why I kept it for follow-ups and took general retrieval out of the live interview.'
    },
    'videogaga-2-cross-page-state-and-cache': {
        title: 'VideoGaga (II) · Sharing State and Caching Across Pages',
        excerpt:
            'Shared state kept the app in sync while it ran. Restoring a session, loading media and coping without localStorage each needed a different caching strategy.'
    },
    'fementor-1-dynamic-follow-up': {
        title: 'FEMentor (I) · From a Fixed Question List to Dynamic Follow-Ups',
        excerpt: 'How I made each follow-up traceable to the answer that prompted it, the source of the question and the conversation so far.'
    },
    'javascript-callbacks-and-this': {
        title: 'How Many Times Will map Call My Function?',
        excerpt: 'I appended a number inside a callback. My old implementation doubled one more number than the built-in map did.'
    },
    'tree-traversal-order': {
        title: 'One Tree, Two Traversal Orders',
        excerpt: 'The third item on a menu has key 1. The third smallest key in the very same tree is 3. A pair of generators explains why.'
    }
};

export const englishProjectTitles: Record<string, string> = {
    fementor: 'FEMentor · Frontend Interview Practice',
    videogaga: 'VideoGaga · AI Motion Comics'
};

export const englishTagNames: Record<string, string> = {
    题解: 'Solutions',
    面试: 'Interviews',
    前端: 'Frontend',
    算法: 'Algorithms'
};
