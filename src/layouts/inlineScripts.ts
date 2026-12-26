/**
 * The only scripts written inside the HTML. The first two have to run before the first
 * paint; the last one is data for the browser. The CSP in vercel.json allows them by hash,
 * and src/test/languages.test.ts tells the new hash when one changes.
 */
export const inlineScripts = {
  /** Sets the stored theme, so the page never flashes in the other one. */
  theme:
    "try{var t=localStorage.getItem('sc-theme')==='light'?'light':'dark',r=document.documentElement;r.classList.add(t);r.setAttribute('data-theme',t)}catch(e){document.documentElement.classList.add('dark')}",
  /**
   * Home pages only: someone who picked a language and comes back from outside gets it again.
   * Going back in the history or moving inside the site never redirects.
   */
  language:
    "try{var s=localStorage.getItem('sc-lang'),n=performance.getEntriesByType('navigation')[0];if((s==='es'||s==='en')&&s!==document.documentElement.lang&&(!n||n.type==='navigate')&&document.referrer.indexOf(location.origin)!==0)location.replace((s==='en'?'/en':'/')+location.hash)}catch(e){}",
  /** Speculation rules: a page starts downloading when the pointer rests on its link. */
  prefetch: '{"prefetch":[{"where":{"href_matches":"/*"},"eagerness":"moderate"}]}',
};
