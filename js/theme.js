/* runs before anything is drawn, so the page never flashes in the wrong theme */
try{document.documentElement.dataset.theme=localStorage.getItem('mc-theme')||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')}catch(e){document.documentElement.dataset.theme='light'}
