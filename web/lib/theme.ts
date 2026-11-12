export type Theme = "system" | "light" | "dark";
export const themeKey = "iasi-air-theme";

// Run before paint. Storage may be blocked (private browsing/policies); the
// system preference remains usable without throwing or hiding the page.
export const themeScript = `(function(){var p='system';try{var s=localStorage.getItem('${themeKey}');if(s==='light'||s==='dark')p=s}catch(e){}document.documentElement.dataset.theme=p==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):p})();`;
