export const portfolioLabels = { projects: 'Lab', demos: 'Sparks' } as const;

export type MiniDemo = {
    title: string;
    description: string;
    en: { title: string; description: string };
    href: `/${string}` | `https://${string}`;
    icon?: 'tree' | 'notes' | 'console' | 'computer' | 'movie' | 'folder';
};

// Hand-ordered. A demo already has a destination and needs no extra project detail page.
export const miniDemos: MiniDemo[] = [
    {
        title: 'Tsuki 的圣诞树',
        description: '转一转圣诞树，点树梢换个视角。',
        en: { title: 'Tsuki’s Christmas Tree', description: 'Spin the tree and tap the star.' },
        href: '/christmas/',
        icon: 'tree'
    },
    {
        title: '便利贴墙',
        description: '写一张便签，拖到喜欢的位置。',
        en: { title: 'Sticky Wall', description: 'Write a note and drag it into place.' },
        href: '/wall/',
        icon: 'notes'
    },
    {
        title: '终端导览',
        description: '滚动页面，跟着命令逛一圈。',
        en: { title: 'Terminal Tour', description: 'Scroll through six scenes in a terminal.' },
        href: '/story/',
        icon: 'console'
    }
];
