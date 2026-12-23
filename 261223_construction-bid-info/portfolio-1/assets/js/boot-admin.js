window.addEventListener('hashchange', A.render);
window.addEventListener('storage', function (e) { if (e.key && e.key.indexOf('gongsaon:') === 0) GS.invalidate(); });
A.render();
