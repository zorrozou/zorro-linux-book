const fallback = () => {
  const stage = document.getElementById('stage');
  stage.classList.remove('interactive');
  stage.removeAttribute('tabindex');
  stage.removeAttribute('aria-describedby');
  document.getElementById('loading').hidden = true;
  const message = document.getElementById('error');
  message.textContent = '互动展台暂不可用';
  message.hidden = false;
  const tools = document.querySelector('.pan-tools');
  if (tools) tools.hidden = true;
};
window.addEventListener('art-unavailable', fallback);
document.getElementById('loading').hidden = false;
import('./viewer.js?v=scroll1').catch(fallback);
