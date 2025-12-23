// ui helpers: theme toggle and small nav behaviors
(function(){
  function setTheme(t){
    document.body.dataset.theme = t;
    try{ localStorage.setItem('site-theme', t); }catch(e){}
    // update toggle if present
    const btn = document.getElementById('themeToggle');
    if (btn) btn.textContent = t === 'light' ? '☾' : '☼';
  }

  function toggleTheme(){
    const cur = document.body.dataset.theme === 'light' ? 'light' : 'dark';
    const next = cur === 'light' ? 'dark' : 'light';
    setTheme(next);
  }

  window.initUI = function(){
    // Theme toggle removed — keep default appearance, but preserve stored preference silently
    const saved = (localStorage.getItem('site-theme')) || null;
    if (saved) document.body.dataset.theme = saved;

    // small nav open behavior for small screens
    const navToggle = document.getElementById('navToggle');
    const navLinks = document.querySelector('.nav-links');
    if(navToggle && navLinks){ navToggle.onclick = ()=>{ navLinks.style.display = navLinks.style.display === 'flex' ? 'none' : 'flex'; } }

    // Only on the public home page: redirect nav clicks to login (keep dashboard pages normal)
    const navAnchors = Array.from(document.querySelectorAll('.nav-links a'));
    const path = window.location.pathname || '';
    const currentFile = path.split('/').pop();
    const isHome = (currentFile === '' || currentFile === 'index.html');
    navAnchors.forEach(a => {
      a.style.cursor = 'pointer';
      a.addEventListener('click', (e) => {
        const href = a.getAttribute('href') || '';
        // If not on home page, allow normal navigation
        if (!isHome) return;
        // Allow the Home link to behave normally
        if (href.includes('index.html') || href === '' || href === '#') return;
        e.preventDefault();
        window.location.href = 'login.html';
      });
    });
  };

  // auto init on DOMContentLoaded
  document.addEventListener('DOMContentLoaded', ()=>{ if(window.initUI) window.initUI(); });
})();
