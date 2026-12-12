import type {ReactNode} from 'react';
const art:ReactNode[]=[
 <><path fill="#e76e7e" d="M16 12C7 4 3 15 8 24c3 5 6 4 8 3 3 2 6 1 9-4 4-8 0-17-9-11Z"/><path d="M16 13c-1-5 0-7 2-9" stroke="#f9d9a0"/><path fill="#80af94" d="M17 8c2-5 5-5 9-4-1 4-5 6-9 4Z"/></>,
 <path fill="#ffd38a" d="m16 3 4 8 9 2-6 6 1 9-8-4-8 4 1-9-6-6 9-2Z"/>,
 <><path fill="#f0b66b" d="M6 23c6-5 1-15 10-15s4 10 10 15z"/><circle cx="16" cy="24" r="3" fill="#ffe0a0"/><path stroke="#e77787" strokeWidth="3" d="m11 8 10 2"/></>,
 <path fill="none" stroke="#bde5ff" strokeWidth="2" d="M16 3v26M5 10l22 12M5 22l22-12M12 6l4 4 4-4m-8 20 4-4 4 4M5 15l5-2-1-5m18 7-5-2 1-5M5 17l5 2-1 5m18-7-5 2 1 5"/>,
 <path fill="#f093a5" d="M15 11C4 2 2 10 5 16c2 4 5 2 9 0l-4 9 5-2 2-5 3 7 4-1-5-8c7 4 10 1 9-5-1-6-5-4-12 0Z"/>,
 <><rect x="6" y="11" width="20" height="16" rx="2" fill="#dc7f95"/><path stroke="#ffe0a1" strokeWidth="3" d="M16 11v16M6 16h20"/><path fill="none" stroke="#ffe0a1" strokeWidth="2" d="M16 11C2 12 11 1 16 11c5-10 14 1 0 0Z"/></>,
 <><path fill="#e76e7e" d="M21 8v16c0 7-16 7-16 1 0-3 3-4 8-5V8Z"/><rect x="11" y="5" width="12" height="7" rx="2" fill="#fff0dc"/></>,
 <><path fill="#e5ae87" d="M6 16 7 5l8 5h3l7-5 2 12c1 8-7 11-11 11S4 24 6 16Z"/><path stroke="#634859" strokeWidth="1.7" d="M10 18h2m8 0h2m-7 4h2"/></>,
 <><rect x="4" y="8" width="24" height="17" rx="3" fill="#f6dfb6"/><path stroke="#cf967e" fill="none" d="m5 10 11 9 11-9"/><circle cx="16" cy="19" r="3" fill="#e77787"/></>,
 <path fill="#f18ca3" d="M16 26C-5 13 7 1 16 10 25 1 37 13 16 26Z"/>,
 <><circle cx="16" cy="21" r="8" fill="#e4f4ff"/><circle cx="16" cy="11" r="6" fill="#f0f8ff"/><path stroke="#df7388" strokeWidth="3" d="m10 15 11 2-2 6"/><path stroke="#54465f" strokeWidth="1.5" d="M13 10h1m4 0h1"/></>,
 <><circle cx="16" cy="18" r="10" fill="#bb88c2"/><path fill="#ffe0aa" d="M13 5h6v5h-6z"/><path stroke="#f8ddff" strokeWidth="2" fill="none" d="M8 16q8 8 16 0"/></>,
 <path fill="#ffe1a4" d="M22 4C8 0 1 18 11 26c7 6 16-1 17-7-9 7-19-6-6-15Z"/>,
 <><path fill="#cb8b65" d="M12 12c-5-9 13-12 9 0l6 3c3 4-2 5-6 2l1 9c-2 5-5 1-6-4-2 5-5 9-7 4l2-9c-7 5-10 1-6-2Z"/><path stroke="#fff0d9" strokeWidth="1.5" d="M13 8h1m4 0h1m-5 3q2 2 4 0m-3 5h2m-2 3h2"/></>,
 <><path fill="#ffc0c5" d="M9 12 3 7v15l6-3m14-7 6-5v15l-6-3"/><circle cx="16" cy="16" r="8" fill="#e77890"/><path stroke="#ffdbc9" strokeWidth="2" fill="none" d="M15 16c4 4 7-4 1-4-6 0-5 8 1 8"/></>,
 <><circle cx="8" cy="8" r="5" fill="#d79d77"/><circle cx="24" cy="8" r="5" fill="#d79d77"/><ellipse cx="16" cy="17" rx="12" ry="11" fill="#d79d77"/><ellipse cx="16" cy="20" rx="6" ry="5" fill="#f4cfaa"/><path stroke="#684b56" strokeWidth="2" d="M10 15h2m8 0h2m-7 5h2"/></>
];
export function Ornament({kind}:{kind:number}){return <svg viewBox="0 0 32 32" aria-hidden="true">{art[kind]}</svg>}
