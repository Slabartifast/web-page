// Original, reusable vector silhouettes. No downloaded piece artwork.
const shapes={
 p:'<circle cx="40" cy="21" r="10"/><path d="M34 31h12l-2 15 8 12H28l8-12z"/>',
 r:'<path d="M23 14h9v9h5v-9h7v9h5v-9h9v20H23zM28 34h24l-4 22H32z"/><path d="M27 33h26" fill="none"/>',
 b:'<path d="M40 10c-18 14-21 24-7 31l-4 15h22l-4-15c14-7 11-17-7-31z"/><path d="m46 20-10 13M31 43h18" fill="none"/>',
 n:'<path d="m26 57 3-12 14-13-13 7-10-6 10-15 5-8 7 7c21 0 22 23 12 40z"/><path d="m30 18 7 2M42 29l-4 9" fill="none"/><circle cx="37" cy="24" r="2" fill="currentColor" stroke="none"/>',
 q:'<path d="m23 23 10 12 7-19 7 19 10-12-7 32H30z"/><circle cx="22" cy="20" r="4"/><circle cx="40" cy="12" r="4"/><circle cx="58" cy="20" r="4"/><path d="M29 46h22" fill="none"/>',
 k:'<path d="M40 8v16M33 15h14" fill="none" stroke-width="5"/><path d="M40 28c-17-15-27-1-17 12l9 15h16l9-15c10-13 0-27-17-12z"/><path d="M29 45h22" fill="none"/>'
};
export function pieceSVG(type,color){return `<svg viewBox="0 0 80 80" aria-hidden="true" focusable="false" fill="${color==='w'?'#fbf8ef':'#303437'}" stroke="${color==='w'?'#353936':'#111815'}" color="${color==='w'?'#353936':'#e1e4dc'}" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round">${shapes[type]||''}<path d="M29 56h22l5 8H24z"/><path d="M22 64h36v6H22z"/><path d="M28 60h24" fill="none" opacity=".35"/></svg>`;}
