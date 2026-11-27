// Static data for step 1 (matches design/Main.dc.html).
// Will be replaced by Jira (step 2), DB + agent events (steps 3–5) and git (step 6).

import type { Issue, OpenedPr, ReviewItem, Task, TaskPlan, WorkspaceInfo } from "./types";

export const workspace: WorkspaceInfo = {
  userInitials: "EK",
};

export const issues: Issue[] = [
  { key: "MOT-142", source: "jira", type: "Story", priority: "Orta", summary: "Offcanvas bileşeni oluştur", running: true },
  { key: "MOT-138", source: "jira", type: "Bug", priority: "Yüksek", summary: "Modal overlay scroll kilidi çalışmıyor" },
  { key: "MOT-135", source: "jira", type: "Task", priority: "Orta", summary: "Drawer snapshot testlerini güncelle" },
  { key: "MOT-131", source: "jira", type: "Story", priority: "Orta", summary: "Tooltip erişilebilirlik iyileştirmeleri" },
  { key: "MOT-127", source: "jira", type: "Task", priority: "Düşük", summary: "Button'a loading state ekle" },
];

export const seedPlans: Record<string, TaskPlan> = {
  "MOT-142": {
    issueKey: "MOT-142",
    approvedAt: "2026-11-27T10:02:00.000Z",
    branch: { base: "main", name: "feature/offcanvas_component_creation" },
    prompt:
      "Drawer'ı temel alarak erişilebilir bir Offcanvas bileşeni yaz. useModalOverlay hook'unu kullan, mevcut types.ts yapısına uy.",
    steps: [
      "Bileşen iskeleti ve props tipleri",
      "useModalOverlay entegrasyonu",
      "Placement varyantları",
      "Focus trap + ESC ile kapanma",
      "Snapshot ve birim testleri",
    ],
  },
};

export const activeTask: Task = {
  issueKey: "MOT-142",
  title: "Offcanvas bileşeni oluştur",
  branch: { base: "main", name: "feature/offcanvas_component_creation" },
  rootPrompt: {
    id: "P1",
    text: "Drawer'ı temel alarak erişilebilir bir Offcanvas bileşeni yaz…",
    createdAt: "10:02",
  },
  promptCount: 3,
  commitCount: 5,
  steps: [
    {
      index: 1,
      title: "Bileşen iskeleti ve tipler",
      status: "done",
      chain: [
        { kind: "prompt", promptId: "P1" },
        { kind: "commit", sha: "c3f1a2", label: "Offcanvas.tsx +84" },
        { kind: "commit", sha: "8d20e9", label: "types.ts +22" },
      ],
    },
    {
      index: 2,
      title: "useModalOverlay entegrasyonu",
      status: "done",
      chain: [
        { kind: "prompt", promptId: "P1" },
        { kind: "prompt", promptId: "P2", label: "body scroll'u kilitle" },
        { kind: "commit", sha: "a91b7c", label: "useModalOverlay.ts +31 −6" },
      ],
    },
    {
      index: 3,
      title: "Placement varyantları",
      status: "running",
      chain: [
        { kind: "prompt", promptId: "P3", label: "top/bottom da olsun" },
        { kind: "commit", sha: "f02c11", label: "start/end" },
        { kind: "running", label: "Çalışıyor… Offcanvas.module.css" },
      ],
    },
    {
      index: 4,
      title: "Focus trap + ESC",
      status: "decision",
      chain: [],
      decision: {
        id: "K2",
        question:
          "Focus trap için mevcut useFocusTrap hook'u mu kullanılsın, yoksa focus-trap-react eklensin mi?",
        options: ["useFocusTrap kullan", "focus-trap-react ekle"],
      },
    },
    { index: 5, title: "Snapshot ve birim testleri", status: "waiting", chain: [] },
  ],
  decisions: [
    {
      id: "K1",
      status: "answered",
      text: "Animasyon CSS transition ile yapılacak, framer-motion eklenmeyecek.",
      promptId: "P2",
      step: 2,
    },
    { id: "K2", status: "pending", text: "Focus trap kaynağı.", step: 4 },
  ],
};

export const reviewItems: ReviewItem[] = [
  {
    issueKey: "MOT-136",
    title: "Drawer kapanış animasyonu",
    stepsDone: 4,
    stepsTotal: 4,
    additions: 142,
    deletions: 38,
    promptCount: 2,
    files: [
      { status: "M", path: "Drawer.tsx" },
      { status: "M", path: "Drawer.module.css" },
      { status: "M", path: "useModalOverlay.ts" },
      { status: "M", path: "Drawer.test.tsx" },
      { status: "A", path: "drawerAnimation.ts" },
      { status: "M", path: "index.ts" },
    ],
    branch: "feature/drawer-close-anim",
    base: "main",
  },
];

export const openedPrs: OpenedPr[] = [
  { issueKey: "MOT-129", title: "Theme token güncellemesi", number: 212, state: "Review'da", url: "#" },
  { issueKey: "MOT-124", title: "Accordion klavye navigasyonu", number: 208, state: "Merge edildi", url: "#" },
];
